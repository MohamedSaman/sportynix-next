"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BarChart3, PanelRightOpen, Users, X } from "lucide-react";

type Wallet = {
  id: string;
  team_id?: string | null;
  team_name: string;
  team_logo?: string | null;
  remaining_points: number;
  spent_points: number;
  players_won_count: number;
  slot_limit: number;
};

type Player = {
  id: string;
  username?: string | null;
  display_name: string;
  role_label?: string | null;
  playing_position?: string | null;
  batting_style?: string | null;
  bowling_style?: string | null;
  profile_picture_url?: string | null;
  status: "available" | "nominated" | "sold" | "unsold" | "withdrawn";
  sold_to_wallet_id?: string | null;
  sold_to_team_name?: string | null;
  sold_to_team_logo?: string | null;
  sold_for: number;
  sold_at?: string | null;
  player_statistics?: PlayerStatistics | null;
};

type PlayerStatistics = {
  source: "league" | "overall" | "profile";
  variant?: string | null;
  matches_played: number;
  innings_batted: number;
  innings_bowled: number;
  batting_runs: number;
  bowling_wickets: number;
  man_of_match_awards: number;
  titles_won: number;
  batting: {
    matches: number;
    innings: number;
    runs: number;
    average: number;
    strike_rate: number;
    highest_score: number;
    balls_faced: number;
    fours: number;
    sixes: number;
    fifties: number;
    hundreds: number;
    not_outs: number;
  };
  bowling: {
    matches: number;
    innings: number;
    wickets: number;
    economy: number;
    average: number;
    strike_rate: number;
    overs: number;
    runs_conceded: number;
    maidens: number;
    dots: number;
    best_bowling: string;
    four_wickets: number;
    five_wickets: number;
  };
  fielding: {
    catches: number;
    stumpings: number;
    run_outs: number;
  };
  highlights: {
    fifties: number;
    hundreds: number;
    player_of_match: number;
  };
};

type Bid = {
  id: string;
  team_name: string;
  team_logo?: string | null;
  amount: number;
  created_at: string;
};

type Nomination = {
  id: string;
  nomination_order: number;
  opening_bid: number;
  current_bid: number;
  current_team_name?: string | null;
  current_team_logo?: string | null;
  player: Player;
  bids: Bid[];
};

type Commentary = {
  id: string;
  kind: "system" | "host_note" | "undo";
  message: string;
  created_at: string;
  is_retracted: boolean;
};

type Snapshot = {
  id: string;
  league_name: string;
  status: "draft" | "live" | "paused" | "completed";
  current_nomination?: Nomination | null;
  team_wallets: Wallet[];
  players: Player[];
  commentary: Commentary[];
};

type SortMode = "latest" | "highest" | "lowest";
type DrawerTab = "sold" | "unsold" | "available";
type StatItem = {
  label: string;
  value: string;
};
type StatSection = {
  title: string;
  items: StatItem[];
};

const wsFromApi = (apiBase: string) => {
  if (apiBase.startsWith("https://")) return apiBase.replace("https://", "wss://");
  if (apiBase.startsWith("http://")) return apiBase.replace("http://", "ws://");
  return apiBase;
};

const normalizeMediaUrl = (apiBase: string, raw?: string | null) => {
  if (!raw) return undefined;
  if (raw.startsWith("http")) return raw;
  return `${apiBase}${raw}`;
};

const formatPoints = (value?: number | null) => Number(value || 0).toLocaleString();
const formatStatNumber = (value?: number | null, digits = 0) =>
  Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

const formatTime = (value?: string | null) => {
  if (!value) return "";
  return new Date(value).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const normalizeTag = (value?: string | null) =>
  (value || "").trim().replace(/\s+/g, " ");

const playerTags = (player?: Player | null) => {
  const seen = new Set<string>();
  const tags: string[] = [];

  [
    player?.role_label,
    player?.playing_position,
    player?.batting_style,
    player?.bowling_style,
  ].forEach((value) => {
    const normalized = normalizeTag(value);
    if (!normalized) return;
    const key = normalized.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    tags.push(normalized);
  });

  return tags;
};

const statsSourceLabel = (statistics?: PlayerStatistics | null) => {
  if (!statistics) return null;
  if (statistics.source === "league") return "League stats";
  if (statistics.source === "overall") return "Overall stats";
  return "Profile stats";
};

const buildQuickStatSections = (statistics?: PlayerStatistics | null): StatSection[] => {
  if (!statistics) return [];

  return [
    {
      title: "Batting snapshot",
      items: [
        { label: "Played", value: formatStatNumber(statistics.matches_played) },
        { label: "Runs", value: formatStatNumber(statistics.batting_runs) },
        { label: "Strike Rate", value: formatStatNumber(statistics.batting.strike_rate, 2) },
        { label: "Average", value: formatStatNumber(statistics.batting.average, 2) },
      ],
    },
    {
      title: "Bowling snapshot",
      items: [
        { label: "Played", value: formatStatNumber(statistics.matches_played) },
        { label: "Wickets", value: formatStatNumber(statistics.bowling_wickets) },
        { label: "Economy", value: formatStatNumber(statistics.bowling.economy, 2) },
        { label: "Average", value: formatStatNumber(statistics.bowling.average, 2) },
      ],
    },
  ];
};

const buildFullStatSections = (statistics?: PlayerStatistics | null): StatSection[] => {
  if (!statistics) return [];

  return [
    {
      title: "Batting",
      items: [
        { label: "Matches", value: formatStatNumber(statistics.matches_played) },
        { label: "Innings", value: formatStatNumber(statistics.batting.innings) },
        { label: "Runs", value: formatStatNumber(statistics.batting_runs) },
        { label: "Average", value: formatStatNumber(statistics.batting.average, 2) },
        { label: "Strike Rate", value: formatStatNumber(statistics.batting.strike_rate, 2) },
        { label: "Highest", value: formatStatNumber(statistics.batting.highest_score) },
        { label: "50s", value: formatStatNumber(statistics.batting.fifties) },
        { label: "100s", value: formatStatNumber(statistics.batting.hundreds) },
        { label: "Not Outs", value: formatStatNumber(statistics.batting.not_outs) },
        { label: "4s", value: formatStatNumber(statistics.batting.fours) },
        { label: "6s", value: formatStatNumber(statistics.batting.sixes) },
        { label: "Balls Faced", value: formatStatNumber(statistics.batting.balls_faced) },
      ],
    },
    {
      title: "Bowling",
      items: [
        { label: "Matches", value: formatStatNumber(statistics.matches_played) },
        { label: "Innings", value: formatStatNumber(statistics.bowling.innings) },
        { label: "Wickets", value: formatStatNumber(statistics.bowling_wickets) },
        { label: "Economy", value: formatStatNumber(statistics.bowling.economy, 2) },
        { label: "Average", value: formatStatNumber(statistics.bowling.average, 2) },
        { label: "Strike Rate", value: formatStatNumber(statistics.bowling.strike_rate, 2) },
        { label: "Overs", value: formatStatNumber(statistics.bowling.overs, 1) },
        { label: "Runs Conceded", value: formatStatNumber(statistics.bowling.runs_conceded) },
        { label: "Best", value: statistics.bowling.best_bowling || "N/A" },
        { label: "Maidens", value: formatStatNumber(statistics.bowling.maidens) },
        { label: "Dots", value: formatStatNumber(statistics.bowling.dots) },
        { label: "5-Wicket Hauls", value: formatStatNumber(statistics.bowling.five_wickets) },
      ],
    },
    {
      title: "Fielding and awards",
      items: [
        { label: "Catches", value: formatStatNumber(statistics.fielding.catches) },
        { label: "Run Outs", value: formatStatNumber(statistics.fielding.run_outs) },
        { label: "Stumpings", value: formatStatNumber(statistics.fielding.stumpings) },
        { label: "MOM", value: formatStatNumber(statistics.man_of_match_awards) },
        { label: "Titles", value: formatStatNumber(statistics.titles_won) },
      ],
    },
  ];
};

const panelClass =
  "w-full min-w-0 rounded-[28px] border border-white/10 bg-white/5 p-5 shadow-[0_24px_80px_rgba(0,0,0,0.28)] backdrop-blur-xl sm:p-6";

const statCardClass =
  "min-w-0 rounded-[24px] border border-white/8 bg-[#0d1628]/90 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]";

export default function AuctionLiveClient({
  initialSnapshot,
  apiBase,
}: {
  initialSnapshot: Snapshot;
  apiBase: string;
}) {
  const router = useRouter();
  const [snapshot, setSnapshot] = useState<Snapshot>(initialSnapshot);
  const [connectionState, setConnectionState] = useState<"connecting" | "connected" | "offline">(
    "connecting"
  );
  const [isResultsDrawerOpen, setResultsDrawerOpen] = useState(false);
  const [resultsTab, setResultsTab] = useState<DrawerTab>("sold");
  const [resultsSort, setResultsSort] = useState<SortMode>("latest");
  const [isStatsModalOpen, setStatsModalOpen] = useState(false);
  const [isTeamsModalOpen, setTeamsModalOpen] = useState(false);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const intentionalCloseRef = useRef(false);

  useEffect(() => {
    if (!initialSnapshot?.id) return;

    intentionalCloseRef.current = false;
    let socket: WebSocket | null = null;

    const clearReconnect = () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
    };

    const connect = () => {
      setConnectionState("connecting");
      socket = new WebSocket(
        `${wsFromApi(apiBase)}/ws/auction/session/${initialSnapshot.id}/live/`
      );

      socket.onopen = () => {
        reconnectAttemptsRef.current = 0;
        setConnectionState("connected");
      };

      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data) as { snapshot?: Snapshot };
          if (payload.snapshot) {
            setSnapshot(payload.snapshot);
            setConnectionState("connected");
          }
        } catch {
          setConnectionState("offline");
        }
      };

      socket.onerror = () => {
        setConnectionState("offline");
      };

      socket.onclose = () => {
        setConnectionState("offline");
        socket = null;
        if (intentionalCloseRef.current) return;

        reconnectAttemptsRef.current += 1;
        const delay = Math.min(1000 * 2 ** reconnectAttemptsRef.current, 15000);
        clearReconnect();
        reconnectTimeoutRef.current = setTimeout(connect, delay);
      };
    };

    connect();

    return () => {
      intentionalCloseRef.current = true;
      clearReconnect();
      if (socket) socket.close();
    };
  }, [apiBase, initialSnapshot.id]);

  const playerOrder = useMemo(
    () => new Map(snapshot.players.map((player, index) => [player.id, index])),
    [snapshot.players]
  );

  const soldPlayers = useMemo(
    () => snapshot.players.filter((player) => player.status === "sold"),
    [snapshot.players]
  );

  const unsoldPlayers = useMemo(
    () => snapshot.players.filter((player) => player.status === "unsold"),
    [snapshot.players]
  );

  const availablePlayers = useMemo(
    () => snapshot.players.filter((player) => player.status === "available"),
    [snapshot.players]
  );

  const soldPlayersByWallet = useMemo(() => {
    const grouped = new Map<string, Player[]>();

    snapshot.team_wallets.forEach((wallet) => {
      const wins = soldPlayers.filter(
        (player) =>
          player.sold_to_wallet_id === wallet.id ||
          player.sold_to_team_name?.trim().toLowerCase() === wallet.team_name.trim().toLowerCase()
      );
      grouped.set(wallet.id, wins);
    });

    return grouped;
  }, [snapshot.team_wallets, soldPlayers]);

  const orderedWallets = useMemo(() => {
    const leaderName = snapshot.current_nomination?.current_team_name?.trim().toLowerCase();

    return [...snapshot.team_wallets]
      .sort((a, b) => {
        const aIsLeader = !!leaderName && a.team_name.trim().toLowerCase() === leaderName;
        const bIsLeader = !!leaderName && b.team_name.trim().toLowerCase() === leaderName;
        if (aIsLeader !== bIsLeader) return aIsLeader ? -1 : 1;
        if (b.spent_points !== a.spent_points) return b.spent_points - a.spent_points;
        if (b.players_won_count !== a.players_won_count) {
          return b.players_won_count - a.players_won_count;
        }
        return a.team_name.localeCompare(b.team_name);
      })
      .map((wallet, index) => ({
        ...wallet,
        rank: index + 1,
        isCurrentLeader:
          !!leaderName && wallet.team_name.trim().toLowerCase() === leaderName,
      }));
  }, [snapshot.current_nomination?.current_team_name, snapshot.team_wallets]);

  const nomination = snapshot.current_nomination;
  const nominationTags = useMemo(() => playerTags(nomination?.player), [nomination?.player]);
  const quickStatSections = useMemo(
    () => buildQuickStatSections(nomination?.player.player_statistics),
    [nomination?.player.player_statistics]
  );
  const fullStatSections = useMemo(
    () => buildFullStatSections(nomination?.player.player_statistics),
    [nomination?.player.player_statistics]
  );
  const bidLeader = nomination?.current_team_name || "No bids yet";
  const topBid = nomination?.current_bid || nomination?.opening_bid || 0;
  const recentBid = nomination?.bids[nomination.bids.length - 1];

  const compareLatest = (a: Player, b: Player) =>
    (playerOrder.get(b.id) ?? 0) - (playerOrder.get(a.id) ?? 0);

  const drawerPlayers = useMemo(() => {
    const base =
      resultsTab === "sold"
        ? [...soldPlayers]
        : resultsTab === "unsold"
        ? [...unsoldPlayers]
        : [...availablePlayers];

    if (resultsTab === "available") {
      return base.sort(compareLatest);
    }

    if (resultsSort === "highest") {
      return base.sort((a, b) => {
        if ((b.sold_for || 0) !== (a.sold_for || 0)) return (b.sold_for || 0) - (a.sold_for || 0);
        return compareLatest(a, b);
      });
    }

    if (resultsSort === "lowest") {
      return base.sort((a, b) => {
        if ((a.sold_for || 0) !== (b.sold_for || 0)) return (a.sold_for || 0) - (b.sold_for || 0);
        return compareLatest(a, b);
      });
    }

    return base.sort(compareLatest);
  }, [availablePlayers, compareLatest, resultsSort, resultsTab, soldPlayers, unsoldPlayers]);

  const statusTheme =
    snapshot.status === "live"
      ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
      : snapshot.status === "paused"
      ? "border-amber-400/20 bg-amber-400/10 text-amber-300"
      : snapshot.status === "completed"
      ? "border-blue-400/20 bg-blue-400/10 text-blue-300"
      : "border-white/10 bg-white/8 text-slate-300";

  const connectionTheme =
    connectionState === "connected"
      ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
      : connectionState === "offline"
      ? "border-rose-400/20 bg-rose-400/10 text-rose-300"
      : "border-sky-400/20 bg-sky-400/10 text-sky-300";

  const connectionLabel =
    connectionState === "connected"
      ? "Connected"
      : connectionState === "offline"
      ? "Offline"
      : "Syncing";

  const renderTeamBadge = (
    team: { team_name: string; team_logo?: string | null },
    size = 44
  ) => {
    const imageSrc = normalizeMediaUrl(apiBase, team.team_logo);

    if (imageSrc) {
      return (
        <img
          src={imageSrc}
          alt={team.team_name}
          className="shrink-0 rounded-full border border-white/10 object-cover"
          style={{ width: size, height: size }}
        />
      );
    }

    return (
      <div
        className="flex shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#16284d] font-black text-[#9eb6ff]"
        style={{ width: size, height: size }}
      >
        {team.team_name.charAt(0).toUpperCase()}
      </div>
    );
  };

  const renderPlayerAvatar = (player: Player, size = 56) => {
    const imageSrc = normalizeMediaUrl(apiBase, player.profile_picture_url);

    if (imageSrc) {
      return (
        <img
          src={imageSrc}
          alt={player.display_name}
          className="shrink-0 rounded-full border border-white/10 object-cover"
          style={{ width: size, height: size }}
        />
      );
    }

    return (
      <div
        className="flex shrink-0 items-center justify-center rounded-full border border-white/10 bg-[linear-gradient(180deg,rgba(49,94,251,0.22),rgba(49,94,251,0.08))] font-black text-[#8cabff]"
        style={{ width: size, height: size }}
      >
        {player.display_name.charAt(0).toUpperCase()}
      </div>
    );
  };

  return (
    <>
      <div className="min-h-screen overflow-x-hidden bg-[radial-gradient(circle_at_top,_rgba(49,94,251,0.2),_transparent_24%),radial-gradient(circle_at_bottom_right,_rgba(7,201,142,0.12),_transparent_28%),linear-gradient(180deg,#050b14_0%,#09111f_48%,#060c16_100%)] text-white">
        <div className="mx-auto w-full max-w-[1680px] overflow-x-hidden px-4 pb-24 pt-0 sm:px-6 sm:pt-5 lg:px-8">
          <div className="pointer-events-none relative z-30 -mx-4 mb-3 sm:mx-0 sm:mb-4">
            <div className="pointer-events-auto border-0 bg-transparent px-4 pb-2 pt-3 shadow-none backdrop-blur-0 sm:rounded-[22px] sm:border sm:border-white/10 sm:bg-[linear-gradient(135deg,rgba(11,19,35,0.94),rgba(7,13,24,0.9))] sm:px-4 sm:py-3 sm:shadow-[0_14px_36px_rgba(0,0,0,0.22)] sm:backdrop-blur-xl">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => router.back()}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/6 text-slate-200 transition hover:border-[#315efb]/40 hover:bg-[#315efb]/12 hover:text-white sm:h-11 sm:w-11"
                    aria-label="Go back"
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-2 sm:h-5 sm:w-5">
                      <path d="M15 6l-6 6 6 6" />
                    </svg>
                  </button>
                  <div className="min-w-0">
                    <p className="hidden text-[10px] font-bold uppercase tracking-[0.28em] text-[#76a0ff] sm:block">
                      Live Auction
                    </p>
                    <h1 className="truncate text-lg font-black tracking-tight text-white sm:text-3xl">
                      {snapshot.league_name}
                    </h1>
                  </div>
                </div>

                <div className="hidden shrink-0 flex-wrap items-center gap-2 sm:flex sm:justify-end">
                  <div
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-[0.2em] ${statusTheme} sm:gap-2 sm:px-3 sm:py-2 sm:text-[10px] sm:tracking-[0.24em]`}
                  >
                    <span className="h-2 w-2 rounded-full bg-current sm:h-2.5 sm:w-2.5" />
                    {snapshot.status}
                  </div>
                  <div
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-[0.2em] ${connectionTheme} sm:gap-2 sm:px-3 sm:py-2 sm:text-[10px] sm:tracking-[0.24em]`}
                  >
                    <span className="h-2 w-2 rounded-full bg-current sm:h-2.5 sm:w-2.5" />
                    {connectionLabel}
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2 sm:hidden">
                <div
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-[0.2em] ${statusTheme}`}
                >
                  <span className="h-2 w-2 rounded-full bg-current" />
                  {snapshot.status}
                </div>
                <div
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-[0.2em] ${connectionTheme}`}
                >
                  <span className="h-2 w-2 rounded-full bg-current" />
                  {connectionLabel}
                </div>
              </div>
            </div>
          </div>

          <div className="grid min-w-0 gap-6 xl:grid-cols-[1fr_1.28fr] 2xl:grid-cols-[0.96fr_1.34fr]">
            <section className={panelClass}>
              {nomination ? (
                <>
                  <div className="flex items-center justify-between gap-3">
                    <span className="rounded-xl border border-[#315efb]/30 bg-[#315efb]/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-[#95b0ff]">
                      Lot #{nomination.nomination_order}
                    </span>
                    <span className="rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-300">
                      {snapshot.status === "live" ? "On The Block" : "Awaiting Host"}
                    </span>
                  </div>

                  <div className="mt-7 flex flex-col items-center text-center">
                    {nomination.player.profile_picture_url ? (
                      <img
                        src={normalizeMediaUrl(apiBase, nomination.player.profile_picture_url)}
                        alt={nomination.player.display_name}
                        className="h-52 w-44 rounded-[28px] object-contain drop-shadow-[0_20px_40px_rgba(0,0,0,0.45)] sm:h-64 sm:w-52"
                      />
                    ) : (
                      <div className="flex h-48 w-40 items-center justify-center rounded-[30px] border border-white/10 bg-[linear-gradient(180deg,rgba(49,94,251,0.22),rgba(49,94,251,0.08))] text-5xl font-black text-[#8cabff] sm:h-56 sm:w-52 sm:text-6xl">
                        {nomination.player.display_name.charAt(0).toUpperCase()}
                      </div>
                    )}

                    <h2 className="mt-6 text-3xl font-black uppercase tracking-tight text-white sm:text-4xl">
                      {nomination.player.display_name}
                    </h2>

                    {nomination.player.username ? (
                      <p className="mt-2 text-sm font-semibold text-slate-400">
                        @{nomination.player.username}
                      </p>
                    ) : null}

                    <div className="mt-4 flex flex-wrap justify-center gap-3">
                      {nominationTags.length > 0 ? (
                        nominationTags.slice(0, 3).map((tag, index) => (
                          <span
                            key={`${tag}-${index}`}
                            className="rounded-full border border-white/10 bg-white/6 px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] text-slate-200"
                          >
                            {tag}
                          </span>
                        ))
                      ) : (
                        <span className="rounded-full border border-white/10 bg-white/6 px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] text-slate-300">
                          Player profile pending
                        </span>
                      )}
                    </div>

                    {nomination.player.player_statistics ? (
                      <p className="mt-4 text-xs font-bold uppercase tracking-[0.24em] text-[#8cabff]">
                        {statsSourceLabel(nomination.player.player_statistics)}
                      </p>
                    ) : null}
                  </div>

                  <div className="mt-7 grid grid-cols-2 gap-4">
                    <div className={statCardClass}>
                      <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-slate-400">
                        Opening Bid
                      </p>
                      <p className="mt-3 text-3xl font-black text-white">
                        {formatPoints(nomination.opening_bid)}
                      </p>
                      <p className="mt-1 text-xs uppercase tracking-[0.2em] text-slate-500">
                        points
                      </p>
                    </div>
                    <div className={statCardClass}>
                      <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-slate-400">
                        Current Bid
                      </p>
                      <p className="mt-3 text-3xl font-black text-white">{formatPoints(topBid)}</p>
                      <p className="mt-1 text-xs uppercase tracking-[0.2em] text-slate-500">
                        points
                      </p>
                    </div>
                    <div className={statCardClass}>
                      <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-slate-400">
                        Bid Calls
                      </p>
                      <p className="mt-3 text-3xl font-black text-white">{nomination.bids.length}</p>
                      <p className="mt-1 text-xs uppercase tracking-[0.2em] text-slate-500">
                        recorded
                      </p>
                    </div>
                    <div className={statCardClass}>
                      <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-slate-400">
                        Bid Leader
                      </p>
                      <p className="mt-3 text-lg font-black text-white">{bidLeader}</p>
                      <p className="mt-1 text-xs uppercase tracking-[0.2em] text-slate-500">
                        active leader
                      </p>
                    </div>
                  </div>

                  {quickStatSections.length > 0 ? (
                    <div className="mt-7">
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-slate-300">
                            Player Snapshot
                          </p>
                          <p className="mt-1 text-sm text-slate-400">
                            Important batting and bowling numbers only. Full detail opens separately.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setStatsModalOpen(true)}
                          className="inline-flex items-center gap-2 rounded-full border border-[#315efb]/25 bg-[#315efb]/12 px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-[#9db6ff] transition hover:border-[#315efb]/45 hover:bg-[#315efb]/18 hover:text-white"
                        >
                          <BarChart3 className="h-4 w-4" />
                          View Full Stats
                        </button>
                      </div>

                      <div className="grid gap-4 xl:grid-cols-2">
                        {quickStatSections.map((section) => (
                          <div key={section.title} className={statCardClass}>
                            <div className="flex items-center justify-between gap-3">
                              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-slate-300">
                                {section.title}
                              </p>
                              <span className="rounded-full border border-white/10 bg-white/6 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                                4 metrics
                              </span>
                            </div>
                            <div className="mt-4 grid grid-cols-2 gap-3">
                              {section.items.map((item) => (
                                <div
                                  key={`${section.title}-${item.label}`}
                                  className="rounded-[18px] border border-white/8 bg-white/4 px-4 py-3"
                                >
                                  <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate-500">
                                    {item.label}
                                  </p>
                                  <p className="mt-2 text-2xl font-black text-white">{item.value}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="mt-7 rounded-[20px] border border-dashed border-white/12 bg-white/4 px-4 py-4 text-sm leading-6 text-slate-400">
                      No recorded cricket stats are available for this nominated player yet.
                    </p>
                  )}
                </>
              ) : (
                <div className="flex min-h-[540px] flex-col items-center justify-center rounded-[26px] border border-dashed border-white/12 bg-white/4 px-6 text-center">
                  <div className="rounded-2xl border border-[#315efb]/25 bg-[#315efb]/12 px-4 py-2 text-[11px] font-bold uppercase tracking-[0.25em] text-[#95b0ff]">
                    Waiting
                  </div>
                  <h2 className="mt-5 text-3xl font-black text-white">
                    No Active Player On The Block
                  </h2>
                  <p className="mt-3 max-w-md text-sm leading-7 text-slate-300">
                    The host has not opened the next nomination yet. This board updates automatically the moment a new player is called.
                  </p>
                </div>
              )}
            </section>

            <div className="min-w-0 space-y-6">
              <section className={panelClass}>
                <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
                  <div className="rounded-[24px] border border-[#315efb]/25 bg-[linear-gradient(135deg,rgba(49,94,251,0.16),rgba(49,94,251,0.04))] px-6 py-5">
                    <p className="text-[11px] font-bold uppercase tracking-[0.32em] text-[#8cabff]">
                      Current Highest Bid
                    </p>
                    <div className="mt-4 flex items-end gap-3">
                      <span className="text-5xl font-black tracking-tight text-white sm:text-6xl">
                        {formatPoints(topBid)}
                      </span>
                      <span className="pb-2 text-sm font-bold uppercase tracking-[0.18em] text-slate-400">
                        points
                      </span>
                    </div>
                    {recentBid ? (
                      <p className="mt-4 text-sm text-slate-300">
                        Last call by <span className="font-semibold text-white">{recentBid.team_name}</span> at{" "}
                        {formatTime(recentBid.created_at)}.
                      </p>
                    ) : (
                      <p className="mt-4 text-sm text-slate-300">
                        No bid recorded yet for this nomination.
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-4 rounded-[24px] border border-white/10 bg-[#0d1628]/90 px-5 py-5">
                    {nomination?.current_team_name ? (
                      renderTeamBadge(
                        {
                          team_name: nomination.current_team_name,
                          team_logo: nomination.current_team_logo || null,
                        },
                        56
                      )
                    ) : (
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#315efb] text-white shadow-[0_10px_30px_rgba(49,94,251,0.32)]">
                        <svg viewBox="0 0 24 24" className="h-6 w-6 fill-none stroke-current stroke-2">
                          <path d="M12 3l7 4v5c0 4.5-3 7.7-7 9-4-1.3-7-4.5-7-9V7l7-4z" />
                          <path d="M9.5 12.5l1.8 1.8 3.2-4.3" />
                        </svg>
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-slate-400">
                        Bid Leader
                      </p>
                      <p className="mt-1 truncate text-2xl font-black text-white">{bidLeader}</p>
                    </div>
                  </div>
                </div>
              </section>

              <section className={panelClass}>
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-slate-300">
                      Team Spend
                    </p>
                    <p className="mt-1 text-sm text-slate-400">
                      Live team spend with squad wins. Remaining purse is intentionally hidden.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg border border-white/10 bg-white/6 px-2 py-1 text-xs font-bold text-slate-200">
                      {orderedWallets.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => setTeamsModalOpen(true)}
                      className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/6 px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-slate-200 transition hover:border-[#315efb]/40 hover:bg-[#315efb]/12 hover:text-white"
                    >
                      <Users className="h-4 w-4" />
                      View Teams
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  {orderedWallets.map((wallet) => (
                    <div
                      key={wallet.id}
                      className={`rounded-[22px] border px-5 py-4 transition ${
                        wallet.isCurrentLeader
                          ? "border-[#315efb]/35 bg-[linear-gradient(135deg,rgba(49,94,251,0.18),rgba(49,94,251,0.06))] shadow-[0_14px_36px_rgba(49,94,251,0.14)]"
                          : "border-white/8 bg-white/4"
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-7 text-sm font-bold text-slate-500">{wallet.rank}</div>
                        {renderTeamBadge(wallet, 44)}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-lg font-black text-white">{wallet.team_name}</p>
                          <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
                            {wallet.isCurrentLeader
                              ? "Current bidder"
                              : `Won ${wallet.players_won_count}/${wallet.slot_limit}`}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-3xl font-black text-white">
                            {formatPoints(wallet.spent_points)}
                          </p>
                          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500">
                            spent
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setResultsDrawerOpen(true)}
        className="fixed bottom-4 left-4 right-4 z-40 inline-flex items-center justify-center gap-2 rounded-full border border-[#315efb]/30 bg-[#0d1628]/95 px-4 py-3 text-xs font-bold uppercase tracking-[0.16em] text-white shadow-[0_18px_48px_rgba(0,0,0,0.35)] transition hover:border-[#315efb]/50 hover:bg-[#132143] sm:left-auto sm:right-4 sm:w-auto sm:justify-start xl:bottom-auto xl:top-1/2 xl:-translate-y-1/2"
      >
        <PanelRightOpen className="h-4 w-4" />
        Results
      </button>

      {isResultsDrawerOpen ? (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            aria-label="Close results drawer"
            className="absolute inset-0 bg-[#020612]/80 backdrop-blur-sm"
            onClick={() => setResultsDrawerOpen(false)}
          />
          <aside className="absolute inset-x-0 bottom-0 flex max-h-[82vh] w-full flex-col rounded-t-[32px] border-t border-white/10 bg-[linear-gradient(180deg,#08111f_0%,#0a1324_100%)] p-5 shadow-[0_-24px_90px_rgba(0,0,0,0.35)] sm:right-0 sm:inset-y-0 sm:inset-x-auto sm:max-h-none sm:max-w-[460px] sm:rounded-none sm:border-l sm:border-t-0 sm:p-6 sm:shadow-[-24px_0_90px_rgba(0,0,0,0.35)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-[#8cabff]">
                  Auction pool
                </p>
                <h2 className="mt-2 text-2xl font-black text-white">Sold, Unsold, Available</h2>
                <p className="mt-2 text-sm leading-6 text-slate-400">
                  Review completed and pending player outcomes without leaving the live board.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setResultsDrawerOpen(false)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/6 text-slate-300 transition hover:border-white/20 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-2 rounded-[22px] border border-white/10 bg-white/4 p-2">
              {[
                { value: "sold", label: "Sold", count: soldPlayers.length },
                { value: "unsold", label: "Unsold", count: unsoldPlayers.length },
                { value: "available", label: "Available", count: availablePlayers.length },
              ].map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setResultsTab(tab.value as DrawerTab)}
                  className={`rounded-2xl px-3 py-3 text-xs font-bold uppercase tracking-[0.16em] transition ${
                    resultsTab === tab.value
                      ? "bg-[#315efb] text-white shadow-[0_12px_28px_rgba(49,94,251,0.34)]"
                      : "text-slate-400 hover:bg-white/6 hover:text-white"
                  }`}
                >
                  <span className="block">{tab.label}</span>
                  <span className="mt-1 block text-[10px] tracking-[0.12em] opacity-75">
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            {resultsTab !== "available" ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {[
                  { value: "latest", label: "Latest" },
                  { value: "highest", label: "Highest" },
                  { value: "lowest", label: "Lowest" },
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setResultsSort(option.value as SortMode)}
                    className={`rounded-full border px-4 py-2 text-[11px] font-bold uppercase tracking-[0.16em] transition ${
                      resultsSort === option.value
                        ? "border-[#315efb]/40 bg-[#315efb]/14 text-[#a7beff]"
                        : "border-white/10 bg-white/4 text-slate-400 hover:border-white/20 hover:text-white"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            ) : null}

            <div className="mt-5 flex-1 overflow-y-auto pr-1">
              {drawerPlayers.length === 0 ? (
                <div className="rounded-[24px] border border-dashed border-white/12 bg-white/4 px-5 py-10 text-center text-sm leading-7 text-slate-400">
                  {resultsTab === "sold"
                    ? "No completed player sales yet."
                    : resultsTab === "unsold"
                    ? "No unsold players have been recorded yet."
                    : "No available players are waiting in the public pool right now."}
                </div>
              ) : (
                <div className="space-y-3">
                  {drawerPlayers.map((player) => {
                    const tags = playerTags(player).slice(0, 2);
                    return (
                      <div
                        key={player.id}
                        className="rounded-[24px] border border-white/8 bg-white/4 p-4"
                      >
                        <div className="flex items-start gap-3">
                          {renderPlayerAvatar(player, 50)}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="truncate text-lg font-black text-white">
                                  {player.display_name}
                                </p>
                                {player.username ? (
                                  <p className="mt-1 text-sm text-slate-400">@{player.username}</p>
                                ) : null}
                              </div>
                              <div className="text-right">
                                {resultsTab === "sold" ? (
                                  <>
                                    <p className="text-xl font-black text-white">
                                      {formatPoints(player.sold_for)}
                                    </p>
                                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
                                      sold
                                    </p>
                                  </>
                                ) : (
                                  <span
                                    className={`inline-flex rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] ${
                                      resultsTab === "unsold"
                                        ? "border-rose-400/20 bg-rose-400/10 text-rose-300"
                                        : "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
                                    }`}
                                  >
                                    {resultsTab}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="mt-3 flex flex-wrap gap-2">
                              {tags.map((tag, index) => (
                                <span
                                  key={`${player.id}-${tag}-${index}`}
                                  className="rounded-full border border-white/10 bg-white/6 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-300"
                                >
                                  {tag}
                                </span>
                              ))}
                              {resultsTab === "sold" && player.sold_to_team_name ? (
                                <span className="rounded-full border border-[#315efb]/20 bg-[#315efb]/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#9eb6ff]">
                                  {player.sold_to_team_name}
                                </span>
                              ) : null}
                              {player.sold_at ? (
                                <span className="rounded-full border border-white/10 bg-white/4 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                                  {formatTime(player.sold_at)}
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>
        </div>
      ) : null}

      {isStatsModalOpen && nomination?.player.player_statistics ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center px-4 py-4 sm:items-center sm:py-6">
          <button
            type="button"
            aria-label="Close player stats modal"
            className="absolute inset-0 bg-[#020612]/80 backdrop-blur-sm"
            onClick={() => setStatsModalOpen(false)}
          />
          <div className="relative w-full max-w-5xl rounded-[28px] border border-white/10 bg-[linear-gradient(180deg,#091221_0%,#0b1424_100%)] p-5 shadow-[0_24px_90px_rgba(0,0,0,0.45)] sm:rounded-[30px] sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-[#8cabff]">
                  Full Player Stats
                </p>
                <h2 className="mt-2 text-3xl font-black text-white">
                  {nomination.player.display_name}
                </h2>
                <p className="mt-2 text-sm text-slate-400">
                  Complete cricket profile for the current nominee.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStatsModalOpen(false)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/6 text-slate-300 transition hover:border-white/20 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6 max-h-[72vh] overflow-y-auto pr-1">
              <div className="space-y-4">
                {fullStatSections.map((section) => (
                  <div key={section.title} className={panelClass}>
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <h3 className="text-lg font-black text-white">{section.title}</h3>
                      <span className="rounded-full border border-white/10 bg-white/6 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                        {section.items.length} stats
                      </span>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                      {section.items.map((item) => (
                        <div
                          key={`${section.title}-${item.label}`}
                          className="rounded-[20px] border border-white/8 bg-[#0d1628]/90 p-4"
                        >
                          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
                            {item.label}
                          </p>
                          <p className="mt-3 text-2xl font-black text-white">{item.value}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {isTeamsModalOpen ? (
          <div className="fixed inset-0 z-50 flex items-end justify-center px-3 py-3 sm:px-4 sm:py-4">
            <button
              type="button"
              aria-label="Close teams modal"
              className="absolute inset-0 bg-[#020612]/80 backdrop-blur-sm"
              onClick={() => setTeamsModalOpen(false)}
            />
          <div className="relative h-[92vh] w-full max-w-[min(96vw,1700px)] rounded-[28px] border border-white/10 bg-[linear-gradient(180deg,#091221_0%,#0b1424_100%)] p-4 shadow-[0_24px_90px_rgba(0,0,0,0.45)] sm:h-[90vh] sm:rounded-[30px] sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 pr-3">
                <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-[#8cabff]">
                  Team Wins
                </p>
                <h2 className="mt-2 text-2xl font-black text-white sm:text-3xl">All Teams and Won Players</h2>
                <p className="mt-2 max-w-3xl text-sm text-slate-400">
                  Team spend stays visible here too. Remaining and starting points are hidden.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTeamsModalOpen(false)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/6 text-slate-300 transition hover:border-white/20 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 h-[calc(100%-96px)] overflow-y-auto pr-1 sm:mt-6 sm:h-[calc(100%-112px)]">
              <div className="overflow-x-auto pb-2">
                <div className="grid auto-cols-[minmax(250px,1fr)] grid-flow-col gap-3 sm:auto-cols-[minmax(280px,1fr)] lg:auto-cols-[minmax(320px,1fr)] 2xl:auto-cols-[minmax(360px,1fr)]">
                {orderedWallets.map((wallet) => {
                  const teamWins = soldPlayersByWallet.get(wallet.id) || [];

                  return (
                    <div
                      key={wallet.id}
                      className="flex min-h-[460px] flex-col rounded-[22px] border border-white/10 bg-white/4 p-3.5 shadow-[0_18px_48px_rgba(0,0,0,0.18)] sm:min-h-[540px] sm:p-4 lg:min-h-[560px] lg:p-4.5"
                    >
                      <div className="border-b border-white/10 pb-4">
                        <div className="flex items-start gap-3">
                          {renderTeamBadge(wallet, 44)}
                          <div className="min-w-0 flex-1">
                            <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#8cabff]">
                              Team
                            </p>
                            <h3 className="mt-1 truncate text-lg font-black text-white sm:text-xl">
                              {wallet.team_name}
                            </h3>
                            <p className="mt-1.5 text-xs text-slate-400 sm:text-sm">
                              Won {wallet.players_won_count}/{wallet.slot_limit} players
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-3 lg:gap-4">
                          <div className="rounded-[16px] border border-white/10 bg-white/4 px-3 py-2.5">
                            <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-500">
                              Won
                            </p>
                            <p className="mt-1.5 text-xl font-black text-white sm:text-2xl">
                              {wallet.players_won_count}
                            </p>
                          </div>
                          <div className="rounded-[16px] border border-white/10 bg-white/4 px-3 py-2.5">
                            <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-500">
                              Spent
                            </p>
                            <p className="mt-1.5 text-xl font-black text-white sm:text-2xl">
                              {formatPoints(wallet.spent_points)}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 flex min-h-0 flex-1 flex-col">
                        <div className="mb-3 flex items-center justify-between gap-3">
                          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                            Won Players
                          </p>
                          <span className="rounded-full border border-white/10 bg-white/6 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">
                            {teamWins.length}
                          </span>
                        </div>
                        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
                        {teamWins.length === 0 ? (
                          <div className="rounded-[20px] border border-dashed border-white/12 bg-white/4 px-4 py-5 text-sm text-slate-400">
                            No auction wins recorded yet for this team.
                          </div>
                        ) : (
                          teamWins.map((player) => (
                              <div
                                  key={player.id}
                                  className="flex items-center justify-between gap-3 rounded-[18px] border border-white/8 bg-white/4 p-3.5 lg:p-4"
                                >
                                  <div className="flex min-w-0 items-center gap-3">
                                {renderPlayerAvatar(player, 38)}
                                    <div className="min-w-0">
                                  <p className="truncate text-sm font-black text-white sm:text-base">
                                    {player.display_name}
                                  </p>
                                  <p className="mt-1 text-xs text-slate-400 sm:text-sm">
                                    {playerTags(player).slice(0, 2).join(" | ") || "Auction player"}
                                  </p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="text-lg font-black text-white sm:text-xl">
                                  {formatPoints(player.sold_for)}
                                </p>
                                <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-500">
                                  sold
                                </p>
                              </div>
                            </div>
                          ))
                        )}
                        </div>
                      </div>
                    </div>
                  );
                })}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
