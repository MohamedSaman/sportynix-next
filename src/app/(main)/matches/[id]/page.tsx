"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api, Json, rows } from "@/lib/client";
import { Game, matchEngine, Side } from "@/lib/scoring";
import { MatchStart, MomPicker, Scorer } from "@/components/app/Scorer";
import { BallList, ScoreBoard, Scorecard } from "@/components/app/Scorecard";
import { Back, Loading, Message, Segments, Sheet, useAction, useLoad } from "@/components/app/ui";

/** Name, add and remove players before the match starts. */
function Roster({ matchId, side, onClose, reload }: { matchId: string; side: Side; onClose: () => void; reload: () => Promise<void> }) {
  const { busy, note, run } = useAction();
  const [names, setNames] = useState<Record<string, string>>({});
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<Json[]>([]);
  const base = `cricket-scoring/v2/matches/${matchId}/players/`;

  useEffect(() => {
    let current = true;
    const timer = setTimeout(async () => {
      if (query.trim().length < 2) return setFound([]);
      try {
        const users = rows(await api(`users/search/?q=${encodeURIComponent(query.trim())}`));
        if (current) setFound(users.slice(0, 6));
      } catch {
        if (current) setFound([]);
      }
    }, 400);
    return () => { current = false; clearTimeout(timer); };
  }, [query]);

  const changed = side.players.filter((p) => names[p.id] !== undefined && names[p.id].trim() && names[p.id].trim() !== p.name);
  const add = (body: Json) => run(async () => {
    await api(base, "POST", { side_id: side.id, ...body });
    setQuery("");
    setFound([]);
    await reload();
  }, "Player added.");

  return (
    <Sheet title={`${side.name} players`} onClose={onClose}>
      <Message note={note} />
      <div className="wa-list" style={{ marginBottom: 14 }}>
        {side.players.map((p, index) => (
          <div className="wa-row" key={p.id} style={{ padding: "6px 0" }}>
            <div className="grow">
              {p.guest
                ? <input aria-label={`Player ${index + 1} name`} style={{ width: "100%", padding: "10px 12px" }} maxLength={255} value={names[p.id] ?? p.name} onChange={(e) => setNames({ ...names, [p.id]: e.target.value })} />
                : <span className="wa-name">{p.name}</span>}
            </div>
            <button type="button" className="btn btn-ghost" disabled={busy} aria-label={`Remove ${p.name}`} onClick={() => run(async () => { await api(`${base}${p.id}/`, "DELETE"); await reload(); })}>Remove</button>
          </div>
        ))}
      </div>
      {changed.length > 0 && (
        <button type="button" className="btn btn-primary btn-full" style={{ marginBottom: 16 }} disabled={busy} onClick={() => run(async () => {
          try {
            for (const p of changed) await api(`${base}${p.id}/`, "PATCH", { display_name: names[p.id].trim() });
          } finally {
            await reload();
          }
          setNames({});
        }, "Names saved.")}>Save names</button>
      )}
      <div className="wa-field">
        <label htmlFor="add">Add a player</label>
        <input id="add" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Sportynix username or any name" autoComplete="off" />
        <p className="hint">Pick a Sportynix user to count the match in their career.</p>
      </div>
      {found.map((u) => (
        <div className="wa-row" key={u.id} style={{ marginBottom: 8 }}>
          <span className="grow"><span className="wa-name">{u.full_name || u.name || u.username}</span> <span className="muted">@{u.username}</span></span>
          <button type="button" className="btn btn-outline" disabled={busy} onClick={() => add({ user_id: u.id })}>Add</button>
        </div>
      ))}
      {query.trim() && <button type="button" className="btn btn-secondary btn-full" disabled={busy} onClick={() => add({ display_name: query.trim() })}>Add &quot;{query.trim()}&quot; as a guest</button>}
    </Sheet>
  );
}

function Manage({ game, reload }: { game: Game; reload: () => Promise<void> }) {
  const router = useRouter();
  const { busy, note, run } = useAction();
  const base = `cricket-scoring/v2/matches/${game.id}/`;
  return (
    <section className="wa-card">
      <h2>Manage match</h2>
      <Message note={note} />
      <label className="wa-check">
        <input type="checkbox" checked={game.isPublic} disabled={busy} onChange={(e) => { const is_public = e.target.checked; void run(async () => { await api(`${base}privacy/`, "PATCH", { is_public }); await reload(); }); }} />
        Everyone on Sportynix can see this match
      </label>
      <div className="wa-btns">
        {(game.status === "live" || game.status === "break") && (
          <button type="button" className="btn btn-outline" disabled={busy} onClick={() => { if (confirm("Abandon this match? It ends with no result.")) void run(async () => { await api(`${base}abandon/`, "POST", {}); await reload(); }); }}>Abandon match</button>
        )}
        <button type="button" className="btn btn-danger" disabled={busy} onClick={() => { if (confirm("Delete this match and all its scores? This cannot be undone.")) void run(async () => { await api(base, "DELETE"); router.replace("/matches"); }); }}>Delete match</button>
      </div>
    </section>
  );
}

export default function MatchPage() {
  const { id } = useParams<{ id: string }>();
  const engine = useMemo(() => matchEngine(id), [id]);
  const [scoring, setScoring] = useState(false);
  const { data: game, error, reload } = useLoad(engine.load, id, scoring ? 0 : 15000);
  const [tab, setTab] = useState<"score" | "card" | "balls" | "manage">("score");
  const [editing, setEditing] = useState("");
  const canScore = !!game?.canScore && game.status !== "done" && game.status !== "abandoned";
  useEffect(() => { const t = setTimeout(() => setScoring(canScore), 0); return () => clearTimeout(t); }, [canScore]);

  if (!game) return <div className="wa"><Back href="/matches">Matches</Back>{error ? <Message note={{ kind: "error", text: error }} /> : <Loading />}</div>;
  const editSide = game.sides.find((s) => s.id === editing);

  return (
    <div className="wa">
      <Back href="/matches">Matches</Back>
      <h1 className="sr-only">{game.sides.map((s) => s.name).join(" v ")}</h1>
      {error && <Message note={{ kind: "error", text: error }} />}
      <ScoreBoard game={game} />
      <Segments
        label="Match sections" value={tab} onChange={setTab}
        options={[["score", canScore ? "Score" : "Live"], ["card", "Scorecard"], ["balls", "Balls"], ...(game.canScore ? [["manage", "Manage"] as ["manage", string]] : [])]}
      />
      {tab === "score" && game.status === "setup" && (
        canScore ? (
          <MatchStart game={game} engine={engine} reload={reload}>
            <section className="wa-card">
              <h2>Players</h2>
              <div className="wa-btns" style={{ marginTop: 0 }}>
                {game.sides.map((s) => <button type="button" key={s.id} className="btn btn-outline" onClick={() => setEditing(s.id)}>Edit {s.name}</button>)}
              </div>
            </section>
          </MatchStart>
        ) : <div className="wa-empty">This match has not started yet.</div>
      )}
      {tab === "score" && game.status !== "setup" && (canScore ? <Scorer game={game} engine={engine} reload={reload} /> : <><MomPicker game={game} engine={engine} reload={reload} /><BallList game={{ ...game, balls: game.balls.slice(0, 12) }} /></>)}
      {tab === "card" && <Scorecard game={game} />}
      {tab === "balls" && <BallList game={game} />}
      {tab === "manage" && <Manage game={game} reload={reload} />}
      {editSide && <Roster matchId={id} side={editSide} onClose={() => setEditing("")} reload={reload} />}
    </div>
  );
}
