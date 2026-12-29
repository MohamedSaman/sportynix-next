import React, { useState } from "react";
import { Game } from "@/lib/scoring";
import { Segments } from "./ui";

export function ScoreBoard({ game }: { game: Game }) {
  const current = game.innings[game.innings.length - 1];
  const name = (id: string) => game.sides.find((s) => s.id === id)?.name || "";
  const left = current?.target && !current.done ? current.target - current.runs : 0;
  const ballsLeft = game.overs * game.perOver - (current?.balls || 0);
  const over = game.balls[0]?.over;
  const thisOver = game.balls.filter((b) => b.over === over && b.innings === current?.number).slice().reverse();
  return (
    <section className="sc-board" aria-label="Score">
      {game.innings.length === 0 && <p className="sc-line now"><span>{game.sides.map((s) => s.name).join(" v ")}</span></p>}
      {game.innings.map((i) => (
        <div key={i.number} className={`sc-line ${i === current ? "now" : ""}`}>
          <span>{name(i.battingId)}</span>
          <b>{i.runs}/{i.wickets}<small>({i.overs}{game.overs ? `/${game.overs}` : ""})</small></b>
        </div>
      ))}
      {left > 0 && <p className="sc-note">Need {left} run{left === 1 ? "" : "s"}{game.overs ? ` from ${ballsLeft} ball${ballsLeft === 1 ? "" : "s"}` : ""}</p>}
      {game.status === "break" && game.innings[0] && <p className="sc-note">Innings break. Target {game.innings[0].runs + 1}</p>}
      {game.result && <p className="sc-note">{game.result}</p>}
      {game.status === "abandoned" && <p className="sc-note">Match abandoned</p>}
      {game.mom && <p className="muted">Player of the match: {game.mom}</p>}
      {game.toss && !game.balls.length && game.status !== "done" && <p className="muted" style={{ marginTop: 6 }}>{game.toss}</p>}
      {thisOver.length > 0 && game.status === "live" && (
        <div className="sc-balls" aria-label="This over">
          {thisOver.map((b) => (
            <span key={b.id} className={`sc-ball ${b.wicket ? "w" : b.label === "4" || b.label === "6" ? "b" : ""}`}>{b.label}</span>
          ))}
        </div>
      )}
    </section>
  );
}

export function Scorecard({ game }: { game: Game }) {
  const name = (id: string) => game.sides.find((s) => s.id === id)?.name || "";
  if (!game.innings.length) return <div className="wa-empty">The scorecard appears when the match starts.</div>;
  return (
    <>
      {game.innings.map((i) => (
        <section className="wa-card" key={i.number}>
          <h2>{name(i.battingId)} {i.runs}/{i.wickets} ({i.overs})</h2>
          <table className="sc-table">
            <thead><tr><th>Batter</th><th>R</th><th>B</th><th>4s</th><th>6s</th><th>SR</th></tr></thead>
            <tbody>
              {i.batting.map((b) => (
                <tr key={b.id}><td>{b.name}<small>{b.how}</small></td><td><strong>{b.runs}</strong></td><td>{b.balls}</td><td>{b.fours}</td><td>{b.sixes}</td><td>{b.sr.toFixed(0)}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="muted" style={{ margin: "10px 0 16px" }}>
            Extras {i.extras} (wd {i.wides}, nb {i.noBalls}, b {i.byes}, lb {i.legByes})
          </p>
          <table className="sc-table">
            <thead><tr><th>Bowler</th><th>O</th><th>M</th><th>R</th><th>W</th><th>Econ</th></tr></thead>
            <tbody>
              {i.bowling.map((b) => (
                <tr key={b.id}><td>{b.name}</td><td>{b.overs}</td><td>{b.maidens}</td><td>{b.runs}</td><td><strong>{b.wickets}</strong></td><td>{b.economy.toFixed(1)}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </>
  );
}

export function BallList({ game }: { game: Game }) {
  if (!game.balls.length) return <div className="wa-empty">No balls yet.</div>;
  return (
    <section className="wa-card">
      <h2>Latest balls</h2>
      <div className="wa-list">
        {game.balls.map((b) => (
          <div className="wa-row" key={b.id}>
            <span className={`sc-ball ${b.wicket ? "w" : b.label === "4" || b.label === "6" ? "b" : ""}`}>{b.label}</span>
            <span className="grow muted">{b.text}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Everything a viewer sees. Scoring happens only in the mobile app. */
export function WatchMatch({ game }: { game: Game }) {
  const [tab, setTab] = useState<"live" | "card">("live");
  return (
    <>
      <ScoreBoard game={game} />
      <Segments label="Match sections" value={tab} onChange={setTab} options={[["live", "Balls"], ["card", "Scorecard"]]} />
      {tab === "card" ? <Scorecard game={game} />
        : game.status === "setup" ? <div className="wa-empty">This match has not started yet.</div>
        : <BallList game={game} />}
    </>
  );
}
