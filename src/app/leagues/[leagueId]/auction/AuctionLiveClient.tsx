"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

type Wallet = {
  id: string;
  team_name: string;
  team_logo?: string | null;
  remaining_points: number;
  spent_points: number;
  players_won_count: number;
  slot_limit: number;
};

type Player = {
  id: string;
  display_name: string;
  role_label?: string | null;
  playing_position?: string | null;
  batting_style?: string | null;
  bowling_style?: string | null;
  profile_picture_url?: string | null;
  status: "available" | "nominated" | "sold" | "unsold" | "withdrawn";
  sold_to_team_name?: string | null;
  sold_for: number;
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
  amount: number;
  created_at: string;
};

type Nomination = {
  id: string;
  nomination_order: number;
  opening_bid: number;
  current_bid: number;
  current_team_name?: string | null;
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

const playerTags = (player?: Player | null) =>
  Array.from(
    new Set(
      [
        player?.role_label,
        player?.playing_position,
        player?.batting_style,
        player?.bowling_style,
      ].filter(Boolean) as string[]
    )
  );

const statsSourceLabel = (statistics?: PlayerStatistics | null) => {
  if (!statistics) return null;
  if (statistics.source === "league") return "League stats";
  if (statistics.source === "overall") return "Overall stats";
  return "Profile stats";
};

const playerStatCards = (statistics?: PlayerStatistics | null) => {
  if (!statistics) return [];

  const cards = [
    { label: "Matches", value: formatStatNumber(statistics.matches_played) },
    { label: "Bat Innings", value: formatStatNumber(statistics.batting.innings) },
    { label: "Runs", value: formatStatNumber(statistics.batting_runs) },
    { label: "Average", value: formatStatNumber(statistics.batting.average, 2) },
    { label: "Strike Rate", value: formatStatNumber(statistics.batting.strike_rate, 2) },
    { label: "Highest", value: formatStatNumber(statistics.batting.highest_score) },
    { label: "50s", value: formatStatNumber(statistics.batting.fifties) },
    { label: "100s", value: formatStatNumber(statistics.batting.hundreds) },
    { label: "4s", value: formatStatNumber(statistics.batting.fours) },
    { label: "6s", value: formatStatNumber(statistics.batting.sixes) },
    { label: "Wickets", value: formatStatNumber(statistics.bowling_wickets) },
    { label: "Bowl Innings", value: formatStatNumber(statistics.bowling.innings) },
    { label: "Economy", value: formatStatNumber(statistics.bowling.economy, 2) },
    { label: "Bowl Avg", value: formatStatNumber(statistics.bowling.average, 2) },
    { label: "Best Bowling", value: statistics.bowling.best_bowling || "N/A" },
    { label: "Maidens", value: formatStatNumber(statistics.bowling.maidens) },
    { label: "Dots", value: formatStatNumber(statistics.bowling.dots) },
    { label: "Catches", value: formatStatNumber(statistics.fielding.catches) },
    { label: "Run Outs", value: formatStatNumber(statistics.fielding.run_outs) },
    { label: "Stumpings", value: formatStatNumber(statistics.fielding.stumpings) },
    { label: "MOM", value: formatStatNumber(statistics.man_of_match_awards) },
  ];

  return cards;
};

const panelClass =
  "rounded-[28px] border border-white/10 bg-white/5 p-5 shadow-[0_24px_80px_rgba(0,0,0,0.28)] backdrop-blur-xl sm:p-6";

const statCardClass =
  "rounded-[24px] border border-white/8 bg-[#0d1628]/90 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]";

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

  const soldPlayers = useMemo(
    () =>
      snapshot.players
        .filter((player) => player.status === "sold")
        .sort((a, b) => (b.sold_for || 0) - (a.sold_for || 0)),
    [snapshot.players]
  );

  const commentary = useMemo(
    () =>
      snapshot.commentary
        .filter((entry) => !entry.is_retracted)
        .slice(-8)
        .reverse(),
    [snapshot.commentary]
  );

  const orderedWallets = useMemo(() => {
    const leaderName = snapshot.current_nomination?.current_team_name;
    return [...snapshot.team_wallets]
      .sort((a, b) => b.remaining_points - a.remaining_points)
      .map((wallet, index) => ({
        ...wallet,
        rank: index + 1,
        isCurrentLeader: !!leaderName && wallet.team_name === leaderName,
      }));
  }, [snapshot.current_nomination?.current_team_name, snapshot.team_wallets]);

  const nomination = snapshot.current_nomination;
  const nominationTags = playerTags(nomination?.player);
  const nominationStatCards = playerStatCards(nomination?.player.player_statistics);
  const bidLeader = nomination?.current_team_name || "No bids yet";
  const topBid = nomination?.current_bid || nomination?.opening_bid || 0;
  const recentBid = nomination?.bids[nomination.bids.length - 1];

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

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(49,94,251,0.2),_transparent_24%),radial-gradient(circle_at_bottom_right,_rgba(7,201,142,0.12),_transparent_28%),linear-gradient(180deg,#050b14_0%,#09111f_48%,#060c16_100%)] text-white">
      <div className="mx-auto flex max-w-[1680px] flex-col gap-5 px-4 py-5 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/6 px-4 py-2 text-sm font-bold text-slate-200 transition hover:border-[#315efb]/40 hover:bg-[#315efb]/12 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
          <Link
            href="/#live-events"
            className="text-xs font-bold uppercase tracking-[0.22em] text-slate-400 transition hover:text-[#8cabff]"
          >
            Live auctions
          </Link>
        </div>

        <section className="overflow-hidden rounded-[30px] border border-white/10 bg-[linear-gradient(135deg,rgba(11,19,35,0.96),rgba(7,13,24,0.88))] p-5 shadow-[0_32px_90px_rgba(0,0,0,0.45)] sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-[#76a0ff]">
                Sportynix Live Auction
              </p>
              <h1 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-[2.6rem] lg:text-[3.2rem]">
                {snapshot.league_name}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300 sm:text-base">
                Follow the current player, highest bid, remaining team purses, and official
                host commentary in real time.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <div
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[11px] font-bold uppercase tracking-[0.28em] ${statusTheme}`}
              >
                <span className="h-2.5 w-2.5 rounded-full bg-current" />
                {snapshot.status}
              </div>
              <div
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[11px] font-bold uppercase tracking-[0.28em] ${connectionTheme}`}
              >
                <span className="h-2.5 w-2.5 rounded-full bg-current" />
                {connectionLabel}
              </div>
            </div>
          </div>
        </section>

        <div className="grid gap-6 xl:grid-cols-[1fr_1.28fr] 2xl:grid-cols-[0.96fr_1.34fr]">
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
                      className="h-64 w-52 rounded-[28px] object-contain drop-shadow-[0_20px_40px_rgba(0,0,0,0.45)]"
                    />
                  ) : (
                    <div className="flex h-56 w-52 items-center justify-center rounded-[30px] border border-white/10 bg-[linear-gradient(180deg,rgba(49,94,251,0.22),rgba(49,94,251,0.08))] text-6xl font-black text-[#8cabff]">
                      {nomination.player.display_name.charAt(0).toUpperCase()}
                    </div>
                  )}

                  <h2 className="mt-6 text-3xl font-black uppercase tracking-tight text-white sm:text-4xl">
                    {nomination.player.display_name}
                  </h2>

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

                {nomination.player.player_statistics && nominationStatCards.length > 0 ? (
                  <div className="mt-7">
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-slate-300">
                        Player Profile Stats
                      </p>
                      <span className="rounded-lg border border-white/10 bg-white/6 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-300">
                        Live Snapshot
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                      {nominationStatCards.map((card) => (
                        <div key={card.label} className={statCardClass}>
                          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-slate-400">
                            {card.label}
                          </p>
                          <p className="mt-3 text-2xl font-black text-white sm:text-3xl">
                            {card.value}
                          </p>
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
                  The host has not opened the next nomination yet. This board updates
                  automatically the moment a new player is called.
                </p>
              </div>
            )}
          </section>

          <div className="space-y-6">
            <section className={panelClass}>
              <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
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
                      Last call by <span className="font-semibold text-white">{recentBid.team_name}</span>{" "}
                      at {formatTime(recentBid.created_at)}.
                    </p>
                  ) : (
                    <p className="mt-4 text-sm text-slate-300">
                      No bid recorded yet for this nomination.
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-4 rounded-[24px] border border-white/10 bg-[#0d1628]/90 px-5 py-5">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#315efb] text-white shadow-[0_10px_30px_rgba(49,94,251,0.32)]">
                    <svg viewBox="0 0 24 24" className="h-6 w-6 fill-none stroke-current stroke-2">
                      <path d="M12 3l7 4v5c0 4.5-3 7.7-7 9-4-1.3-7-4.5-7-9V7l7-4z" />
                      <path d="M9.5 12.5l1.8 1.8 3.2-4.3" />
                    </svg>
                  </div>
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
              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-slate-300">
                    Franchise Purses
                  </p>
                  <p className="mt-1 text-sm text-slate-400">
                    Remaining points for each league team
                  </p>
                </div>
                <span className="rounded-lg border border-white/10 bg-white/6 px-2 py-1 text-xs font-bold text-slate-200">
                  {orderedWallets.length}
                </span>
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
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#16284d] text-sm font-black text-[#9eb6ff]">
                        {wallet.team_name.charAt(0).toUpperCase()}
                      </div>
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
                          {formatPoints(wallet.remaining_points)}
                        </p>
                        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500">
                          remaining
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <div className="grid gap-6 xl:grid-cols-2">
              <section className={panelClass}>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h2 className="text-lg font-black text-white">Sold Players</h2>
                  <span className="rounded-lg border border-white/10 bg-white/6 px-2 py-1 text-xs font-bold text-slate-200">
                    {soldPlayers.length}
                  </span>
                </div>
                <div className="space-y-3">
                  {soldPlayers.length === 0 ? (
                    <p className="rounded-[18px] border border-dashed border-white/12 bg-white/4 px-4 py-8 text-center text-sm text-slate-400">
                      No completed player sales yet.
                    </p>
                  ) : (
                    soldPlayers.slice(0, 6).map((player) => (
                      <div
                        key={player.id}
                        className="rounded-[20px] border border-white/8 bg-white/4 px-4 py-4"
                      >
                        <p className="text-base font-black text-white">{player.display_name}</p>
                        <p className="mt-1 text-sm text-slate-400">
                          {player.sold_to_team_name} | {formatPoints(player.sold_for)} pts
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </section>

              <section className={panelClass}>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h2 className="text-lg font-black text-white">Host Commentary</h2>
                  <span className="rounded-lg border border-white/10 bg-white/6 px-2 py-1 text-xs font-bold text-slate-200">
                    Live Log
                  </span>
                </div>
                <div className="space-y-3">
                  {commentary.length === 0 ? (
                    <p className="rounded-[18px] border border-dashed border-white/12 bg-white/4 px-4 py-8 text-center text-sm text-slate-400">
                      No commentary entries yet.
                    </p>
                  ) : (
                    commentary.map((entry) => (
                      <div
                        key={entry.id}
                        className="rounded-[20px] border border-white/8 bg-white/4 p-4"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <p className="text-sm leading-6 text-slate-200">{entry.message}</p>
                          <span className="shrink-0 rounded-full border border-white/10 bg-white/6 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                            {entry.kind.replace("_", " ")}
                          </span>
                        </div>
                        <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500">
                          {formatTime(entry.created_at)}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
