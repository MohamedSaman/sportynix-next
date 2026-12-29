"use client";

import React from "react";
import { useParams } from "next/navigation";
import { loadMatch } from "@/lib/scoring";
import { WatchMatch } from "@/components/app/Scorecard";
import { Back, Loading, Message, useLoad } from "@/components/app/ui";

export default function MatchPage() {
  const { id } = useParams<{ id: string }>();
  const { data: game, error } = useLoad(() => loadMatch(id), id, 10000);
  return (
    <div className="wa">
      <Back href="/matches">Matches</Back>
      {error && <Message note={{ kind: "error", text: error }} />}
      {game ? (
        <>
          <h1 className="sr-only">{game.sides.map((s) => s.name).join(" v ")}</h1>
          <WatchMatch game={game} />
        </>
      ) : !error && <Loading />}
    </div>
  );
}
