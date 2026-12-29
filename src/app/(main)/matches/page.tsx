"use client";

import React, { useState } from "react";
import { api, rows } from "@/lib/client";
import { mapMatch } from "@/lib/scoring";
import { Loading, MatchCard, Message, Segments, useLoad } from "@/components/app/ui";

export default function MatchesPage() {
  const [tab, setTab] = useState<"mine" | "all">("all");
  const [page, setPage] = useState(1);
  const { data, error } = useLoad(async () => {
    const reply = await api(`cricket-scoring/v2/matches/?page=${page}${tab === "mine" ? "&mine=1" : ""}`);
    return { tab, page, more: !!reply?.next, list: rows(reply).map((m) => ({ game: mapMatch(m), date: m.scheduled_date_snapshot || m.created_at })) };
  }, `${tab}-${page}`, 30000);
  const fresh = data && data.tab === tab && data.page === page ? data : null;

  return (
    <div className="wa">
      <div className="wa-head"><h1>Matches</h1></div>
      <Segments label="Which matches" value={tab} onChange={(next) => { setTab(next); setPage(1); }} options={[["all", "All matches"], ["mine", "My matches"]]} />
      {error && <Message note={{ kind: "error", text: error }} />}
      {!fresh ? !error && <Loading /> : (
        <>
          {fresh.list.map(({ game, date }) => <MatchCard key={game.id} game={game} date={date} />)}
          {!fresh.list.length && (
            <div className="wa-empty">
              No matches yet.
            </div>
          )}
          {(page > 1 || fresh.more) && (
            <div className="wa-btns">
              <button type="button" className="btn btn-outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Newer</button>
              <button type="button" className="btn btn-outline" disabled={!fresh.more} onClick={() => setPage(page + 1)}>Older</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
