"use client";

import React, { useEffect, useRef, useState } from "react";
import { BallInput, BallType, Engine, Game } from "@/lib/scoring";
import { Message, Sheet, useAction } from "./ui";

const WICKETS: [string, string][] = [
  ["bowled", "Bowled"], ["caught", "Caught"], ["lbw", "LBW"], ["run_out", "Run out"],
  ["stumped", "Stumped"], ["hit_wicket", "Hit wicket"], ["retired_hurt", "Retired hurt"],
];
const EXTRA_NAMES: Record<string, string> = { wide: "Wide", no_ball: "No ball", bye: "Byes", leg_bye: "Leg byes" };

type Ask = "" | "batters" | "bowler" | "wicket" | "wide" | "no_ball" | "bye" | "leg_bye" | "more" | "shot";

/** Toss and playing list, before the first ball. */
export function MatchStart({ game, engine, reload, children }: {
  game: Game; engine: Engine; reload: () => Promise<void>; children?: React.ReactNode;
}) {
  const [picks, setPicks] = useState<Record<string, string[]>>({});
  const [winner, setWinner] = useState("");
  const [choice, setChoice] = useState<"bat" | "field" | "">("");
  const { busy, note, run } = useAction();
  const need = game.need;
  const chosen = (sideId: string) => {
    if (picks[sideId]) return picks[sideId];
    const players = game.sides.find((s) => s.id === sideId)?.players || [];
    const saved = players.filter((p) => p.xi);
    return (saved.length ? saved : players).slice(0, need).map((p) => p.id);
  };
  // Tournament teams may be a player short; quick matches need the exact number
  const enough = (count: number) => (engine.kind === "match" ? count === need : count >= 2 && count <= need);
  const ready = game.sides.length === 2 && game.sides.every((s) => enough(chosen(s.id).length)) && winner && choice;

  const start = () =>
    run(async () => {
      const selections: Record<string, string[]> = {};
      game.sides.forEach((s) => { selections[s.id] = chosen(s.id); });
      await engine.saveXI(game, selections);
      await engine.start(game, winner, choice as "bat" | "field");
      await reload();
    });

  return (
    <>
      {children}
      {game.sides.map((side) => {
        const list = chosen(side.id);
        return (
          <details className="wa-card" key={side.id} open={!enough(list.length)}>
            <summary className="wa-name" style={{ cursor: "pointer", minHeight: 28 }}>
              {side.name}: {list.length} of {need} playing
            </summary>
            <div style={{ marginTop: 8 }}>
              {side.players.map((p) => (
                <label className="wa-check" key={p.id}>
                  <input
                    type="checkbox" checked={list.includes(p.id)}
                    onChange={() => setPicks({ ...picks, [side.id]: list.includes(p.id) ? list.filter((x) => x !== p.id) : [...list, p.id] })}
                  />
                  {p.name}
                </label>
              ))}
            </div>
          </details>
        );
      })}
      <section className="wa-card">
        <h2>Who won the toss?</h2>
        <div className="wa-opts">
          {game.sides.map((s) => <button type="button" key={s.id} aria-pressed={winner === s.id} onClick={() => setWinner(s.id)}>{s.name}</button>)}
        </div>
        <h2 style={{ marginTop: 16 }}>They chose to</h2>
        <div className="wa-opts">
          <button type="button" aria-pressed={choice === "bat"} onClick={() => setChoice("bat")}>Bat</button>
          <button type="button" aria-pressed={choice === "field"} onClick={() => setChoice("field")}>Bowl</button>
        </div>
      </section>
      <Message note={note} />
      <button type="button" className="btn btn-primary btn-lg btn-full" disabled={!ready || busy} onClick={start}>
        {busy ? "Starting..." : "Start match"}
      </button>
    </>
  );
}

function FieldPicker({ runs, onPick }: { runs: number; onPick: (shot?: BallInput["shot"]) => void }) {
  const tap = (event: React.MouseEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const dx = (event.clientX - box.left) / box.width * 200 - 100;
    const dy = (event.clientY - box.top) / box.height * 200 - 100;
    const reach = Math.sqrt(dx * dx + dy * dy) / 92;
    if (reach > 1.15) return;
    const degrees = (Math.atan2(dx, -dy) * 180) / Math.PI;
    onPick({
      angle: Math.round((degrees + 360) % 360) % 360,
      distance: runs >= 4 ? 1 : Math.round(Math.min(1, Math.max(0.15, reach)) * 100) / 100,
    });
  };
  return (
    <>
      <p className="muted" style={{ marginBottom: 12 }}>Tap where the ball went.</p>
      <svg className="sk-field" viewBox="0 0 200 200" onClick={tap} role="img" aria-label="Cricket ground">
        <circle cx="100" cy="100" r="92" fill="#15803d" stroke="#fff" strokeWidth="2" />
        <circle cx="100" cy="100" r="46" fill="#16924a" stroke="rgba(255,255,255,.6)" strokeDasharray="4 4" />
        <rect x="94" y="82" width="12" height="36" fill="#e8d3a0" />
      </svg>
      <button type="button" className="btn btn-secondary btn-full" onClick={() => onPick()}>Skip</button>
    </>
  );
}

export function Scorer({ game, engine, reload }: { game: Game; engine: Engine; reload: () => Promise<void> }) {
  const { busy, note, setNote, run } = useAction();
  const [ask, setAsk] = useState<Ask>("");
  const [striker, setStriker] = useState("");
  const [nonStriker, setNonStriker] = useState("");
  const [wicketBall, setWicketBall] = useState<BallType>("legal");
  const [wicketType, setWicketType] = useState("");
  const [outId, setOutId] = useState("");
  const [fielderId, setFielderId] = useState("");
  const [runsRun, setRunsRun] = useState(0);
  const [pending, setPending] = useState<BallInput | null>(null);
  const [askShot, setAskShot] = useState(true);
  const lastBallAt = useRef(0);

  const innings = game.innings[game.innings.length - 1];
  const batting = game.sides.find((s) => s.id === innings?.battingId);
  const bowling = game.sides.find((s) => s.id === innings?.bowlingId);
  const person = (id: string) => batting?.players.find((p) => p.id === id) || bowling?.players.find((p) => p.id === id);
  const bat = (id: string) => innings?.batting.find((b) => b.id === id);
  const bowl = innings?.bowling.find((b) => b.id === game.bowler);

  // A new over needs a new bowler. One engine clears the bowler, the other keeps the old one.
  const lastLegal = game.balls.find((b) => b.legal && b.innings === innings?.number);
  const overJustEnded = !!innings && innings.balls > 0 && innings.balls % game.perOver === 0 && game.balls[0]?.legal !== false;
  const lastBowler = overJustEnded ? lastLegal?.bowlerId || "" : "";
  const needBowler = !game.bowler || (overJustEnded && game.bowler === lastBowler);
  const needBatters = !game.striker || !game.nonStriker;
  const live = game.status === "live";

  // Prompt for whoever is missing after each reload
  const promptKey = `${live}-${innings?.number}-${innings?.balls}-${game.balls[0]?.id}-${needBatters}-${needBowler}`;
  useEffect(() => {
    const timer = setTimeout(() => {
      setStriker(game.striker);
      setNonStriker(game.nonStriker);
      if (live) setAsk((now) => (needBatters ? "batters" : needBowler ? "bowler" : now === "batters" || now === "bowler" ? "" : now));
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- promptKey covers what matters
  }, [promptKey]);

  const act = async (action: () => Promise<unknown>) => {
    const ok = await run(async () => {
      try {
        await action();
      } finally {
        await reload(); // Always show what the server really holds, also after an error
      }
    });
    return ok;
  };

  const send = (input: BallInput) => {
    setAsk("");
    setPending(null);
    return act(async () => {
      // The tournament engine refuses two balls within 2 seconds
      const wait = engine.kind === "tournament" ? lastBallAt.current + 2100 - Date.now() : 0;
      if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
      await engine.ball(input);
      lastBallAt.current = Date.now();
    });
  };

  const score = (input: BallInput) => {
    const offBat = input.type === "legal" || input.type === "no_ball";
    if (askShot && offBat && input.runs > 0) {
      setPending(input);
      setAsk("shot");
    } else void send(input);
  };

  const openWicket = () => {
    setWicketBall("legal"); setWicketType(""); setOutId(game.striker); setFielderId(""); setRunsRun(0);
    setAsk("wicket");
  };

  if (game.status === "break") {
    return (
      <section className="wa-card">
        <h2>Innings break</h2>
        <p className="muted">Target: {game.innings[0].runs + 1} runs.</p>
        <Message note={note} />
        <div className="wa-btns">
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => act(() => engine.startSecond(game))}>Start second innings</button>
          <button type="button" className="btn btn-outline" disabled={busy} onClick={() => act(engine.undo)}>Undo last ball</button>
        </div>
      </section>
    );
  }
  if (game.status === "finished") {
    return (
      <section className="wa-card">
        <h2>Both innings are finished</h2>
        <p className="muted">Save the result to complete the match.</p>
        <Message note={note} />
        <div className="wa-btns">
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => act(() => engine.finish!(game))}>Save result</button>
          <button type="button" className="btn btn-outline" disabled={busy} onClick={() => act(engine.undo)}>Undo last ball</button>
        </div>
      </section>
    );
  }
  if (!live || !innings || !batting || !bowling) return null;

  const outIds = innings.batting.filter((b) => b.out).map((b) => b.id);
  const canBat = batting.players.filter((p) => p.xi && outIds.indexOf(p.id) < 0);
  const canBowl = bowling.players.filter((p) => p.xi && p.id !== lastBowler);
  const locked = busy || needBatters || needBowler;
  const allowedWickets = WICKETS.filter(([key]) =>
    wicketBall === "no_ball" || game.freeHit ? key === "run_out"
    : wicketBall === "wide" ? key === "run_out" || key === "stumped"
    : true);

  return (
    <>
      <div className="sk-people">
        {[game.striker, game.nonStriker].map((id, index) => (
          <button type="button" key={index} className={`sk-person ${index === 0 ? "on" : ""}`} onClick={() => setAsk("batters")} disabled={busy}>
            <small>{index === 0 ? "On strike" : "Non-striker"}</small>
            <strong>{person(id)?.name || "Choose batter"}</strong>
            {id && <span className="muted">{bat(id)?.runs || 0} ({bat(id)?.balls || 0})</span>}
          </button>
        ))}
        <button type="button" className="sk-person wide" onClick={() => setAsk("bowler")} disabled={busy}>
          <small>Bowler</small>
          <strong>{needBowler ? "Choose bowler" : person(game.bowler)?.name}</strong>
          {!needBowler && <span className="muted">{bowl ? `${bowl.wickets}/${bowl.runs} (${bowl.overs})` : "0/0 (0.0)"}</span>}
        </button>
      </div>
      {game.freeHit && <div className="wa-msg warn">Free hit</div>}
      <Message note={note} />

      <div className="sk-keys" aria-busy={busy}>
        {[0, 1, 2, 3, 4, 5, 6].map((n) => (
          <button type="button" key={n} disabled={locked} className={n === 4 ? "four" : n === 6 ? "six" : ""} onClick={() => score({ type: "legal", runs: n })}>{n}</button>
        ))}
        <button type="button" className="out t" disabled={locked} onClick={openWicket}>OUT</button>
        {(["wide", "no_ball", "bye", "leg_bye"] as const).map((key) => (
          <button type="button" className="t" key={key} disabled={locked} onClick={() => setAsk(key)}>{EXTRA_NAMES[key]}</button>
        ))}
        <button type="button" className="t" style={{ gridColumn: "span 2" }} disabled={busy || !game.balls.length} onClick={() => act(engine.undo)}>Undo last ball</button>
        <button type="button" className="t" style={{ gridColumn: "span 2" }} disabled={busy} onClick={() => setAsk("more")}>More</button>
      </div>

      {ask === "batters" && (
        <Sheet title="Batters" onClose={() => setAsk("")}>
          <div className="wa-field">
            <label htmlFor="striker">On strike</label>
            <select id="striker" value={striker} onChange={(e) => setStriker(e.target.value)}>
              <option value="">Choose</option>
              {canBat.filter((p) => p.id !== nonStriker).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className="wa-field">
            <label htmlFor="nonstriker">Non-striker</label>
            <select id="nonstriker" value={nonStriker} onChange={(e) => setNonStriker(e.target.value)}>
              <option value="">Choose</option>
              {canBat.filter((p) => p.id !== striker).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          {striker && nonStriker && (
            <button type="button" className="btn btn-outline btn-full" style={{ marginBottom: 8 }} onClick={() => { setStriker(nonStriker); setNonStriker(striker); }}>Swap ends</button>
          )}
          <button type="button" className="btn btn-primary btn-full" disabled={busy || !striker || !nonStriker} onClick={() => { setAsk(""); void act(() => engine.batters(striker, nonStriker)); }}>Save</button>
        </Sheet>
      )}

      {ask === "bowler" && (
        <Sheet title={overJustEnded ? "Bowler for the next over" : "Bowler"} onClose={() => setAsk("")}>
          <div className="wa-opts">
            {canBowl.map((p) => {
              const figures = innings.bowling.find((b) => b.id === p.id);
              return (
                <button type="button" key={p.id} aria-pressed={!needBowler && p.id === game.bowler} disabled={busy} onClick={() => { setAsk(""); void act(() => engine.setBowler(p.id)); }}>
                  {p.name}{figures ? ` ${figures.wickets}/${figures.runs}` : ""}
                </button>
              );
            })}
          </div>
        </Sheet>
      )}

      {(ask === "wide" || ask === "no_ball" || ask === "bye" || ask === "leg_bye") && (
        <Sheet title={EXTRA_NAMES[ask]} onClose={() => setAsk("")}>
          <p className="muted" style={{ marginBottom: 12 }}>
            {ask === "wide" ? "Extra runs besides the 1 for the wide" : ask === "no_ball" ? "Runs off the bat besides the 1 for the no ball" : "How many runs?"}
          </p>
          <div className="wa-opts n">
            {(ask === "wide" ? [0, 1, 2, 3, 4] : ask === "no_ball" ? [0, 1, 2, 3, 4, 6] : [1, 2, 3, 4]).map((n) => (
              <button type="button" key={n} disabled={busy} onClick={() => score({ type: ask, runs: n })}>{ask === "wide" || ask === "no_ball" ? `+${n}` : n}</button>
            ))}
          </div>
        </Sheet>
      )}

      {ask === "shot" && pending && (
        <Sheet title={`${pending.runs} run${pending.runs === 1 ? "" : "s"}`} onClose={() => { setAsk(""); setPending(null); }}>
          <FieldPicker runs={pending.runs} onPick={(shot) => send({ ...pending, shot })} />
        </Sheet>
      )}

      {ask === "wicket" && (
        <Sheet title="Wicket" onClose={() => setAsk("")}>
          <div className="wa-field">
            <label htmlFor="wball">Ball</label>
            <select id="wball" value={wicketBall} onChange={(e) => { setWicketBall(e.target.value as BallType); setWicketType(""); }}>
              <option value="legal">Normal ball</option><option value="wide">Wide</option><option value="no_ball">No ball</option>
            </select>
          </div>
          <div className="wa-opts" style={{ marginBottom: 14 }} role="group" aria-label="How out">
            {allowedWickets.map(([key, text]) => (
              <button type="button" key={key} aria-pressed={wicketType === key} onClick={() => { setWicketType(key); setFielderId(""); if (key !== "run_out" && key !== "retired_hurt") { setOutId(game.striker); setRunsRun(0); } }}>{text}</button>
            ))}
          </div>
          {(wicketType === "run_out" || wicketType === "retired_hurt") && (
            <div className="wa-field">
              <label htmlFor="who">Who is out?</label>
              <select id="who" value={outId} onChange={(e) => setOutId(e.target.value)}>
                {[game.striker, game.nonStriker].map((id) => <option key={id} value={id}>{person(id)?.name}</option>)}
              </select>
            </div>
          )}
          {wicketType === "run_out" && (
            <div className="wa-field">
              <label htmlFor="ran">Runs completed</label>
              <select id="ran" value={runsRun} onChange={(e) => setRunsRun(Number(e.target.value))}>
                {[0, 1, 2, 3].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
          )}
          {["caught", "run_out", "stumped"].includes(wicketType) && (
            <div className="wa-field">
              <label htmlFor="fielder">Fielder (optional)</label>
              <select id="fielder" value={fielderId} onChange={(e) => setFielderId(e.target.value)}>
                <option value="">Not sure</option>
                {bowling.players.filter((p) => p.xi).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
          )}
          <button
            type="button" className="btn btn-danger btn-full" disabled={busy || !wicketType}
            onClick={() => send({ type: wicketBall, runs: wicketType === "run_out" ? runsRun : 0, wicket: { type: wicketType, outId, fielderId: fielderId || undefined } })}
          >
            Save wicket
          </button>
        </Sheet>
      )}

      {ask === "more" && (
        <Sheet title="More" onClose={() => setAsk("")}>
          <label className="wa-check">
            <input type="checkbox" checked={askShot} onChange={(e) => setAskShot(e.target.checked)} />
            Ask where each scoring shot went
          </label>
          <button type="button" className="btn btn-outline btn-full" style={{ marginBottom: 8 }} disabled={locked} onClick={() => {
            if (!confirm("Add 5 penalty runs to the batting side? No ball is counted.")) return;
            setAsk(""); void act(engine.penalty);
          }}>Add 5 penalty runs</button>
          <button type="button" className="btn btn-danger btn-full" disabled={busy} onClick={() => {
            if (!confirm("End this innings now?")) return;
            setAsk(""); setNote(null); void act(engine.endInnings);
          }}>End innings now</button>
        </Sheet>
      )}
    </>
  );
}

/** Player of the match, once the match is complete. */
export function MomPicker({ game, engine, reload }: { game: Game; engine: Engine; reload: () => Promise<void> }) {
  const [id, setId] = useState("");
  const { busy, note, run } = useAction();
  if (game.status !== "done" || !game.canScore || game.mom) return null;
  return (
    <section className="wa-card">
      <h2>Player of the match</h2>
      <Message note={note} />
      <div className="wa-field">
        <label htmlFor="mom">Player</label>
        <select id="mom" value={id} onChange={(e) => setId(e.target.value)}>
          <option value="">Choose</option>
          {game.sides.map((s) => (
            <optgroup key={s.id} label={s.name}>
              {s.players.filter((p) => p.xi).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </optgroup>
          ))}
        </select>
      </div>
      <button type="button" className="btn btn-primary" disabled={!id || busy} onClick={() => run(async () => { await engine.mom(id); await reload(); })}>Save</button>
    </section>
  );
}
