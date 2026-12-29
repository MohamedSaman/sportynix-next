"use client";

import React from "react";
import { useParams } from "next/navigation";
import { api, Json, niceDate } from "@/lib/client";
import { loadTournamentMatch } from "@/lib/scoring";
import { WatchMatch } from "@/components/app/Scorecard";
import { Back, Loading, Message, useLoad } from "@/components/app/ui";

function Linked({ id, overs }: { id: string; overs: number }) {
  const { data: game, error } = useLoad(() => loadTournamentMatch(id, overs), id, 10000);
  return (
    <>
      {error && <Message note={{ kind: "error", text: error }} />}
      {game ? <WatchMatch game={game} /> : !error && <Loading />}
    </>
  );
}

export default function TournamentMatchPage() {
  const { id } = useParams<{ id: string }>();
  const { data, error } = useLoad(async () => {
    const match: Json = await api(`tournaments/matches/${id}/`);
    return { match, tournament: await api(`tournaments/tournaments/${match.tournament}/`) };
  }, id, 60000);
  if (!data) return <div className="wa"><Back href="/tournaments">Tournaments</Back>{error ? <Message note={{ kind: "error", text: error }} /> : <Loading />}</div>;
  const { match, tournament } = data;
  const title = `${match.team1_name || "To be decided"} v ${match.team2_name || "To be decided"}`;
  return (
    <div className="wa">
      <Back href={`/tournaments/${tournament.id}`}>{tournament.name}</Back>
      <h1 className="sr-only">{title}</h1>
      {match.linked_league_match ? <Linked id={id} overs={Number(tournament.cricket_config?.overs) || 20} /> : (
        <section className="wa-card">
          <h2>{title}</h2>
          <p className="muted">{[match.slot_date_display || niceDate(match.scheduled_at), match.slot_display_time, match.venue_text].filter(Boolean).join(" · ")}</p>
          <p className="muted" style={{ marginTop: 10 }}>This match has not started yet.</p>
        </section>
      )}
    </div>
  );
}
