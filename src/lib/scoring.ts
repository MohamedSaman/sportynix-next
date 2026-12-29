/**
 * Reads scores for people watching. Matches are started and scored in the mobile app.
 *  - quick / booking matches  -> /api/cricket-scoring/v2/matches/
 *  - tournament matches       -> /api/cricket-scoring/<tournament match id>/
 */
import { api, Json } from "./client";

export interface Side { id: string; name: string }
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
  overs: number; perOver: number; result: string; toss: string; mom: string;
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
  const sides: Side[] = (m.sides || []).map((s: Json) => ({ id: s.id, name: s.display_name }));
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
    overs: m.overs, perOver: m.balls_per_over,
    result: status !== "done" ? "" : m.winner_id ? `${side(m.winner_id)} won by ${m.margin}` : "Match tied",
    toss: m.toss_winner_id ? `${side(m.toss_winner_id)} won the toss and chose to ${m.toss_decision === "bat" ? "bat" : "field"}` : "",
    mom: players.find((p) => p.statistics?.is_player_of_match)?.display_name || "",
    balls: balls.map((b) => ({
      id: b.id, over: b.over_number, legal: b.is_legal, bowlerId: b.bowler_id, wicket: b.is_wicket && b.wicket_type !== "retired_hurt",
      innings: innings.find((i) => (m.innings || []).some((x: Json) => x.id === b.innings_id && x.inning_number === i.number))?.number || 1,
      label: b.wicket_type === "retired_hurt" ? "RH" : ballLabel(b.ball_type, b.runs_batter, b.runs_extras, b.is_wicket),
      text: `${b.bowler_name} to ${b.striker_name}${b.is_wicket ? ` — ${String(b.wicket_type).replace(/_/g, " ")}: ${b.dismissed_player_name || b.striker_name}` : ""}`,
    })),
  };
}

export async function loadMatch(id: string): Promise<Game> {
  const base = `cricket-scoring/v2/matches/${id}/`;
  const match = await api(base);
  const started = match.innings?.length > 0;
  const balls = started ? (await api(`${base}ball-by-ball/?page_size=30`)).balls : [];
  return mapMatch(match, balls);
}

/* ---------------- Tournament matches ---------------- */

export async function loadTournamentMatch(id: string, overs: number): Promise<Game> {
  const base = `cricket-scoring/${id}/`;
  const card = await api(`${base}scorecard/`);
  const m = card.match;
  const live: Json = m.status === "live" ? await api(`${base}live-state/`) : {};
  const balls: Json[] = card.innings?.length ? (await api(`${base}ball-by-ball/`)).balls || [] : [];
  const side = (team: Json): Side => ({ id: team.id, name: team.display_name || team.team_name || team.team?.name || "Team" });
  const sides = [side(m.team1), side(m.team2)];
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
  const tossId = typeof m.toss_winner === "object" ? m.toss_winner?.id : m.toss_winner;
  return {
    id, status, sides, innings,
    venue: (typeof m.venue === "object" ? m.venue?.name : m.venue) || "",
    overs, perOver: 6,
    result: status !== "done" ? "" : wonBy ? `${wonBy} won${m.margin ? ` by ${m.margin}` : ""}` : m.result === "tie" ? "Match tied" : "Match finished",
    toss: tossId ? `${sideName(tossId)} won the toss and chose to ${m.toss_decision === "bat" ? "bat" : "field"}` : "",
    mom: m.man_of_match?.full_name || "",
    balls: balls.map((b) => ({
      id: `${current}-${b.ball_sequence}`, over: b.over, legal: ["legal", "bye", "leg_bye"].includes(b.ball_type),
      bowlerId: String(b.bowler_id), wicket: b.is_wicket, innings: current,
      label: ballLabel(b.ball_type, num(b.runs_bat), num(b.extras), b.is_wicket),
      text: `${b.bowler} to ${b.batsman}${b.is_wicket ? ` — ${b.wicket_summary || String(b.wicket_type).replace(/_/g, " ")}` : ""}`,
    })),
  };
}
