"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { api, Json, niceDate } from "@/lib/client";
import { tournamentEngine } from "@/lib/scoring";
import { MatchStart, MomPicker, Scorer } from "@/components/app/Scorer";
import { BallList, ScoreBoard, Scorecard } from "@/components/app/Scorecard";
import { Back, Loading, Message, Segments, useAction, useLoad } from "@/components/app/ui";

function Linked({ id, isHost, overs }: { id: string; isHost: boolean; overs: number }) {
  const { user } = useAuth();
  const engine = useMemo(() => tournamentEngine(id, user?.id || 0, isHost, overs), [id, user?.id, isHost, overs]);
  const [scoring, setScoring] = useState(false);
  const { data: game, error, reload } = useLoad(engine.load, id, scoring ? 0 : 20000);
  const [tab, setTab] = useState<"score" | "card" | "balls">("score");
  const canScore = !!game?.canScore && game.status !== "done" && game.status !== "abandoned";
  useEffect(() => { const t = setTimeout(() => setScoring(canScore), 0); return () => clearTimeout(t); }, [canScore]);
  if (!game) return error ? <Message note={{ kind: "error", text: error }} /> : <Loading />;
  return (
    <>
      {error && <Message note={{ kind: "error", text: error }} />}
      <ScoreBoard game={game} />
      <Segments label="Match sections" value={tab} onChange={setTab} options={[["score", canScore ? "Score" : "Live"], ["card", "Scorecard"], ["balls", "Balls"]]} />
      {tab === "score" && game.status === "setup" && (canScore ? <MatchStart game={game} engine={engine} reload={reload} /> : <div className="wa-empty">This match has not started yet.</div>)}
      {tab === "score" && game.status !== "setup" && (canScore ? <Scorer game={game} engine={engine} reload={reload} /> : <><MomPicker game={game} engine={engine} reload={reload} /><BallList game={{ ...game, balls: game.balls.slice(0, 12) }} /></>)}
      {tab === "card" && <Scorecard game={game} />}
      {tab === "balls" && <BallList game={game} />}
    </>
  );
}

export default function TournamentMatchPage() {
  const { id } = useParams<{ id: string }>();
  const { busy, note, run } = useAction();
  const { data, error, reload } = useLoad(async () => {
    const match: Json = await api(`tournaments/matches/${id}/`);
    return { match, tournament: await api(`tournaments/tournaments/${match.tournament}/`) };
  }, id);
  if (!data) return <div className="wa"><Back href="/tournaments">Tournaments</Back>{error ? <Message note={{ kind: "error", text: error }} /> : <Loading />}</div>;
  const { match, tournament } = data;
  const isHost = !!(tournament.is_creator || tournament.is_staff_user);
  const both = match.team1 && match.team2;
  return (
    <div className="wa">
      <Back href={`/tournaments/${tournament.id}`}>{tournament.name}</Back>
      <h1 className="sr-only">{match.team1_name || "To be decided"} v {match.team2_name || "To be decided"}</h1>
      {match.linked_league_match ? <Linked id={id} isHost={isHost} overs={Number(tournament.cricket_config?.overs) || 20} /> : (
        <section className="wa-card">
          <h2>{match.team1_name || "To be decided"} v {match.team2_name || "To be decided"}</h2>
          <p className="muted">{[match.slot_date_display || niceDate(match.scheduled_at), match.slot_display_time, match.venue_text].filter(Boolean).join(" · ")}</p>
          <Message note={note} />
          {isHost && both && tournament.sport_type === "cricket"
            ? <div className="wa-btns"><button type="button" className="btn btn-primary" disabled={busy} onClick={() => run(async () => { await api(`tournaments/matches/${id}/attach-league-match/`, "POST", {}); await reload(); })}>Set up scoring</button></div>
            : <p className="muted" style={{ marginTop: 10 }}>This match has not started yet.</p>}
        </section>
      )}
    </div>
  );
}
