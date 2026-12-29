"use client";

import React, { useState } from "react";
import Link from "next/link";
import { api, niceDate, rows } from "@/lib/client";
import { Game, mapMatch, Status } from "@/lib/scoring";
import { Loading, Message, Segments, useLoad } from "@/components/app/ui";

const STATUS: Record<Status, [string, string]> = {
  setup: ["Not started", "badge-muted"], live: ["Live", "badge-error"], break: ["Innings break", "badge-warning"],
  finished: ["Finishing", "badge-warning"], done: ["Finished", "badge-success"], abandoned: ["Abandoned", "badge-muted"],
};

function MatchCard({ game, date }: { game: Game; date: string }) {
  const [text, badge] = STATUS[game.status];
  return (
    <Link href={`/matches/${game.id}`} className="wa-card">
      <div className="wa-row" style={{ marginBottom: 8 }}>
        <span className={`badge ${badge}`}>{text}</span>
        <span className="muted">{niceDate(date)}</span>
      </div>
      {game.sides.map((s) => {
        const i = game.innings.find((x) => x.battingId === s.id);
        return (
          <div className="wa-row" key={s.id}>
            <span className="wa-name grow">{s.name}</span>
            <span className="wa-name">{i ? `${i.runs}/${i.wickets} (${i.overs})` : ""}</span>
          </div>
        );
      })}
      <p className="muted" style={{ marginTop: 6 }}>{game.result || `${game.overs} overs${game.venue ? ` · ${game.venue}` : ""}`}</p>
    </Link>
  );
}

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
              {tab === "mine" ? "You have no matches yet." : "No matches to show yet."}<br />
              Start and score matches in the Sportynix mobile app.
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
