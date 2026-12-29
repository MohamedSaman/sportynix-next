/**
 * One shape for both scoring engines:
 *  - quick / booking matches  -> /api/cricket-scoring/v2/matches/
 *  - tournament matches       -> /api/cricket-scoring/<tournament match id>/
 * The server owns every rule (strike, overs, all out); this file only translates.
 */
import { api, ApiError, Json, uuid } from "./client";

export interface Player { id: string; name: string; xi: boolean; guest: boolean }
export interface Side { id: string; name: string; players: Player[] }
export interface BatRow { id: string; name: string; runs: number; balls: number; fours: number; sixes: number; sr: number; out: boolean; how: string }
export interface BowlRow { id: string; name: string; overs: string; maidens: number; runs: number; wickets: number; economy: number }
export interface Innings {
  number: number; battingId: string; bowlingId: string; runs: number; wickets: number; overs: string; balls: number;
  extras: number; wides: number; noBalls: number; byes: number; legByes: number; target: number | null; done: boolean;
  batting: BatRow[]; bowling: BowlRow[];
}
export interface Ball { id: string; over: number; label: string; text: string; wicket: boolean; legal: boolean; bowlerId: string; innings: number }
export type Status = "setup" | "live" | "break" | "finished" | "done" | "abandoned";
export interface Game {
  id: string; status: Status; venue: string; sides: Side[]; innings: Innings[]; balls: Ball[];
  overs: number; perOver: number; need: number; result: string; toss: string; canScore: boolean; isPublic: boolean;
  striker: string; nonStriker: string; bowler: string; freeHit: boolean; mom: string;
}
export type BallType = "legal" | "wide" | "no_ball" | "bye" | "leg_bye";
export interface BallInput {
  type: BallType;
  /** Runs off the bat for legal and no-ball; runs run for wide, bye and leg-bye. */
  runs: number;
  wicket?: { type: string; outId: string; fielderId?: string };
  shot?: { angle: number; distance: number };
}
export interface Engine {
  kind: "match" | "tournament";
  load(): Promise<Game>;
  saveXI(game: Game, picks: Record<string, string[]>): Promise<unknown>;
  start(game: Game, tossWinner: string, decision: "bat" | "field"): Promise<unknown>;
  startSecond(game: Game): Promise<unknown>;
  batters(striker: string, nonStriker: string): Promise<unknown>;
  setBowler(id: string): Promise<unknown>;
  ball(input: BallInput): Promise<unknown>;
  penalty(): Promise<unknown>;
  undo(): Promise<unknown>;
  endInnings(): Promise<unknown>;
  finish?(game: Game): Promise<unknown>;
  mom(id: string): Promise<unknown>;
}

const num = (value: unknown) => Number(value) || 0;

function ballLabel(type: string, bat: number, extra: number, wicket: boolean): string {
  const base =
    type === "wide" ? `${extra > 1 ? extra : ""}wd`
    : type === "no_ball" ? `${bat + extra > 1 ? bat + extra : ""}nb`
    : type === "bye" ? `${extra}b`
    : type === "leg_bye" ? `${extra}lb`
    : type === "penalty" ? `P${extra}`
    : String(bat);
  if (!wicket) return base;
  return base === "0" ? "W" : `W${base}`;
}

/* ---------------- Quick / booking matches ---------------- */

export function mapMatch(m: Json, balls: Json[] = []): Game {
  const sides: Side[] = (m.sides || []).map((s: Json) => ({
    id: s.id,
    name: s.display_name,
    players: (s.players || []).filter((p: Json) => p.is_active).map((p: Json) => ({
      id: p.id, name: p.display_name, xi: p.is_playing_xi, guest: p.is_guest,
    })),
  }));
  const raw = (id: string): Json[] => (m.sides || []).find((s: Json) => s.id === id)?.players || [];
  const live = m.live_state || {};
  const crease = [live.striker_id, live.non_striker_id];
  const innings: Innings[] = (m.innings || []).map((i: Json) => ({
    number: i.inning_number, battingId: i.batting_side_id, bowlingId: i.bowling_side_id,
    runs: i.total_runs, wickets: i.wickets_fallen, overs: i.overs, balls: i.legal_balls,
    extras: i.extras_total, wides: i.wides, noBalls: i.no_balls, byes: i.byes, legByes: i.leg_byes,
    target: i.target, done: i.is_completed,
    batting: raw(i.batting_side_id)
      .filter((p) => {
        const b = p.statistics?.batting;
        return (b && (b.balls || b.runs || b.dismissal_type)) || (!i.is_completed && crease.includes(p.id));
      })
      .map((p) => {
        const b = p.statistics?.batting || {};
        return {
          id: p.id, name: p.display_name, runs: num(b.runs), balls: num(b.balls), fours: num(b.fours),
          sixes: num(b.sixes), sr: num(b.strike_rate), out: !!b.is_out,
          how: b.dismissal_text || (b.dismissal_type ? String(b.dismissal_type).replace(/_/g, " ") : "not out"),
        };
      }),
    bowling: raw(i.bowling_side_id)
      .filter((p) => {
        const b = p.statistics?.bowling;
        return b && (b.legal_balls || b.runs_conceded || b.wides || b.no_balls);
      })
      .map((p) => {
        const b = p.statistics.bowling;
        return {
          id: p.id, name: p.display_name, overs: String(b.overs || "0.0"), maidens: num(b.maidens),
          runs: num(b.runs_conceded), wickets: num(b.wickets), economy: num(b.economy),
        };
      }),
  }));
  innings.sort((a, b) => a.number - b.number);
  const side = (id: string) => sides.find((s) => s.id === id)?.name || "";
  const status: Status =
    m.status === "live" ? "live"
    : m.status === "innings_break" ? "break"
    : m.status === "completed" ? "done"
    : m.status === "abandoned" || m.status === "cancelled" ? "abandoned"
    : "setup";
  const players: Json[] = (m.sides || []).reduce((all: Json[], s: Json) => all.concat(s.players || []), []);
  return {
    id: m.id, status, venue: m.venue_name_snapshot || "", sides, innings,
    overs: m.overs, perOver: m.balls_per_over, need: m.playing_players_count,
    result: status !== "done" ? "" : m.winner_id ? `${side(m.winner_id)} won by ${m.margin}` : "Match tied",
    toss: m.toss_winner_id ? `${side(m.toss_winner_id)} won the toss and chose to ${m.toss_decision === "bat" ? "bat" : "field"}` : "",
    canScore: !!m.permissions?.can_score, isPublic: !!m.is_public,
    striker: live.striker_id || "", nonStriker: live.non_striker_id || "", bowler: live.current_bowler_id || "",
    freeHit: !!live.is_free_hit && m.cricket_variant === "hardball",
    mom: players.find((p) => p.statistics?.is_player_of_match)?.display_name || "",
    balls: balls.map((b) => ({
      id: b.id, over: b.over_number, legal: b.is_legal, bowlerId: b.bowler_id, wicket: b.is_wicket && b.wicket_type !== "retired_hurt",
      innings: innings.find((i) => (m.innings || []).some((x: Json) => x.id === b.innings_id && x.inning_number === i.number))?.number || 1,
      label: b.wicket_type === "retired_hurt" ? "RH" : ballLabel(b.ball_type, b.runs_batter, b.runs_extras, b.is_wicket),
      text: `${b.bowler_name} to ${b.striker_name}${b.is_wicket ? ` — ${String(b.wicket_type).replace(/_/g, " ")}: ${b.dismissed_player_name || b.striker_name}` : ""}`,
    })),
  };
}

export function matchEngine(id: string): Engine {
  const base = `cricket-scoring/v2/matches/${id}/`;
  const post = (path: string, body: Json = {}) => api(`${base}${path}/`, "POST", body);
  // event_id makes a ball safe to send again: the server records it once
  const sendBall = async (body: Json) => {
    const event = { ...body, event_id: uuid() };
    try {
      return await post("record-ball", event);
    } catch (error) {
      if (error instanceof ApiError && error.offline) return post("record-ball", event);
      throw error;
    }
  };
  return {
    kind: "match",
    async load() {
      const match = await api(base);
      const started = match.innings?.length > 0;
      const balls = started ? (await api(`${base}ball-by-ball/?page_size=30`)).balls : [];
      return mapMatch(match, balls);
    },
    saveXI: (_game, picks) => api(`${base}playing-xi/`, "PUT", { selections: picks }),
    start: (_game, toss_winner_id, toss_decision) => post("start", { toss_winner_id, toss_decision }),
    startSecond: (game) => {
      const first = game.innings[0];
      return post("start-innings", { batting_side_id: first.bowlingId, bowling_side_id: first.battingId });
    },
    batters: (striker_id, non_striker_id) => post("set-batsmen", { striker_id, non_striker_id }),
    setBowler: (bowler_id) => post("set-bowler", { bowler_id }),
    ball: ({ type, runs, wicket, shot }) => {
      const offBat = type === "legal" || type === "no_ball";
      return sendBall({
        ball_type: type,
        runs_batter: offBat ? runs : 0,
        runs_extras: type === "wide" ? 1 + runs : type === "no_ball" ? 1 : type === "legal" ? 0 : runs,
        ...(wicket && {
          is_wicket: true, wicket_type: wicket.type, dismissed_player_id: wicket.outId,
          ...(wicket.fielderId && { fielder_id: wicket.fielderId }),
        }),
        ...(shot && { shot_angle: shot.angle, shot_distance: shot.distance }),
      });
    },
    penalty: () => sendBall({ ball_type: "penalty", runs_extras: 5 }),
    undo: () => post("undo-last-ball"),
    endInnings: () => post("end-innings", { reason: "manual" }),
    mom: (player_id) => post("finalize-mom", { player_id }),
  };
}

/* ---------------- Tournament matches ---------------- */

export function tournamentEngine(id: string, userId: number, isHost: boolean, overs: number): Engine {
  const base = `cricket-scoring/${id}/`;
  const post = (path: string, body: Json = {}) => api(`${base}${path}/`, "POST", body);
  return {
    kind: "tournament",
    async load() {
      const card = await api(`${base}scorecard/`);
      const m = card.match;
      const live: Json = m.status === "live" ? await api(`${base}live-state/`) : {};
      const balls: Json[] = card.innings?.length ? (await api(`${base}ball-by-ball/`)).balls || [] : [];
      const xi: string[] = [];
      for (const key of ["team1", "team2"]) {
        for (const p of card.playing_xi?.[key]?.playing_xi || []) xi.push(String(p.user.id));
      }
      const side = (team: Json, squad: Json[]): Side => ({
        id: team.id,
        name: team.display_name || team.team_name || team.team?.name || "Team",
        players: (squad || []).map((p) => ({
          id: String(p.user.id), name: p.user.full_name || p.user.username, xi: xi.includes(String(p.user.id)), guest: false,
        })),
      });
      const sides = [side(m.team1, card.team1_squad), side(m.team2, card.team2_squad)];
      const innings: Innings[] = (card.innings || []).map((i: Json) => ({
        number: i.inning_number, battingId: i.batting_team.id, bowlingId: i.bowling_team.id,
        runs: num(i.total_runs), wickets: num(i.wickets_fallen), overs: String(i.overs_bowled), balls: num(i.balls_bowled),
        extras: num(i.extras_total), wides: num(i.wides), noBalls: num(i.no_balls), byes: num(i.byes), legByes: num(i.leg_byes),
        target: i.target, done: !!i.is_completed,
        batting: (i.batting_card || []).map((b: Json) => ({
          id: String(b.player_id), name: b.player, runs: num(b.runs), balls: num(b.balls), fours: num(b.fours),
          sixes: num(b.sixes), sr: num(b.strike_rate), out: !!b.is_out, how: b.dismissal || "not out",
        })),
        bowling: (i.bowling_card || []).map((b: Json) => ({
          id: String(b.player_id), name: b.player, overs: Number(b.overs || 0).toFixed(1), maidens: num(b.maidens),
          runs: num(b.runs), wickets: num(b.wickets), economy: num(b.economy),
        })),
      }));
      innings.sort((a, b) => a.number - b.number);
      const current = live.current_inning?.inning_number || innings.length;
      const active = innings.find((i) => i.number === current);
      let status: Status = "setup";
      if (m.status === "completed") status = "done";
      else if (m.status === "abandoned" || m.status === "cancelled") status = "abandoned";
      else if (m.status === "live") {
        // Live with no innings yet still needs the toss
        if (!innings.length) status = "setup";
        else if (active && !active.done) status = "live";
        else status = innings.length > 1 ? "finished" : "break";
      }
      const sideName = (teamId: string) => sides.find((s) => s.id === teamId)?.name || "";
      const wonBy = m.result === "team1_won" ? sides[0].name : m.result === "team2_won" ? sides[1].name : "";
      const captains = [m.team1?.captain?.id, m.team2?.captain?.id];
      const tossId = typeof m.toss_winner === "object" ? m.toss_winner?.id : m.toss_winner;
      return {
        id, status, sides, innings,
        venue: (typeof m.venue === "object" ? m.venue?.name : m.venue) || "",
        overs, perOver: 6, need: num(card.playing_xi?.required_count) || 11,
        result: status !== "done" ? "" : wonBy ? `${wonBy} won${m.margin ? ` by ${m.margin}` : ""}` : m.result === "tie" ? "Match tied" : "Match finished",
        toss: tossId ? `${sideName(tossId)} won the toss and chose to ${m.toss_decision === "bat" ? "bat" : "field"}` : "",
        canScore: isHost || captains.includes(userId), isPublic: true,
        striker: live.striker ? String(live.striker.id) : "", nonStriker: live.non_striker ? String(live.non_striker.id) : "",
        bowler: live.current_bowler ? String(live.current_bowler.id) : "", freeHit: !!live.is_free_hit,
        mom: m.man_of_match?.full_name || "",
        balls: balls.map((b) => ({
          id: `${current}-${b.ball_sequence}`, over: b.over, legal: ["legal", "bye", "leg_bye"].includes(b.ball_type),
          bowlerId: String(b.bowler_id), wicket: b.is_wicket, innings: current,
          label: ballLabel(b.ball_type, num(b.runs_bat), num(b.extras), b.is_wicket),
          text: `${b.bowler} to ${b.batsman}${b.is_wicket ? ` — ${b.wicket_summary || String(b.wicket_type).replace(/_/g, " ")}` : ""}`,
        })),
      };
    },
    saveXI: (game, picks) =>
      post("playing-xi", { team1_player_ids: picks[game.sides[0].id], team2_player_ids: picks[game.sides[1].id] }),
    async start(game, winner, decision) {
      const other = game.sides.find((s) => s.id !== winner)!.id;
      await post("start", { toss_winner_id: winner, toss_decision: decision === "bat" ? "bat" : "bowl" });
      const [bat, bowl] = decision === "bat" ? [winner, other] : [other, winner];
      return post("start-innings", { batting_team_id: bat, bowling_team_id: bowl, inning_number: 1 });
    },
    startSecond: (game) => {
      const first = game.innings[0];
      return post("start-innings", {
        batting_team_id: first.bowlingId, bowling_team_id: first.battingId, inning_number: 2, target: first.runs + 1,
      });
    },
    batters: (striker_id, non_striker_id) => post("set-batsmen", { striker_id, non_striker_id }),
    setBowler: (bowler_id) => post("set-bowler", { bowler_id }),
    ball: ({ type, runs, wicket, shot }) => {
      const offBat = type === "legal" || type === "no_ball";
      return post("record-ball", {
        ball_type: type,
        runs_scored: offBat ? runs : 0,
        extras_runs: offBat ? 0 : runs,
        ...(wicket && {
          is_wicket: true, wicket_type: wicket.type, dismissed_batsman_id: wicket.outId,
          ...(wicket.fielderId && { fielder_id: wicket.fielderId }),
        }),
        ...(shot && { shot_angle: shot.angle, shot_distance: shot.distance }),
      });
    },
    penalty: () => post("record-penalty", { penalty_runs: 5, to_batting_team: true }),
    undo: () => post("undo-last-ball"),
    endInnings: () => post("end-innings", { reason: "declared" }),
    finish: (game) => {
      const [first, second] = game.innings;
      const chasingWon = second.runs > first.runs;
      const tie = second.runs === first.runs;
      const winner = chasingWon ? second.battingId : first.battingId;
      const wicketsLeft = Math.max(0, game.need - 1 - second.wickets);
      return post("end", {
        result: tie ? "tie" : winner === game.sides[0].id ? "team1_won" : "team2_won",
        margin: tie ? "" : chasingWon ? `${wicketsLeft} wickets` : `${first.runs - second.runs} runs`,
      });
    },
    mom: (player_id) => post("finalize-mom", { player_id, selection_mode: "MANUAL" }),
  };
}
