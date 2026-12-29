"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { allRows, api, Json, niceDate, rows } from "@/lib/client";
import { Back, Loading, Logo, Message, Segments, Sheet, useAction, useLoad } from "@/components/app/ui";

function Apply({ tournament, onClose, onDone }: { tournament: Json; onClose: () => void; onDone: () => void }) {
  const { data: teams, error } = useLoad(async () => rows(await api(`tournaments/tournaments/${tournament.id}/eligible-teams/`)), tournament.id);
  const [team, setTeam] = useState<Json>(null);
  const [picked, setPicked] = useState<number[]>([]);
  const [captain, setCaptain] = useState("");
  const { busy, note, run } = useAction();
  const { min_roster_size: min, roster_size_limit: max } = tournament;
  const open = (id: string) => run(async () => { setTeam(await api(`teams/${id}/`)); setPicked([]); setCaptain(""); });
  const members: Json[] = team?.members || [];
  return (
    <Sheet title="Apply with your team" onClose={onClose}>
      <Message note={error ? { kind: "error", text: error } : note} />
      {!team ? (
        !teams ? !error && <Loading /> : teams.length === 0 ? <p className="muted">You are not the captain or an admin of a team that can enter this tournament.</p> : (
          <div className="wa-list">
            {teams.map((t) => (
              <div className="wa-row" key={t.id}>
                <Logo src={t.logo} name={t.name} />
                <span className="wa-name grow">{t.name}</span>
                <button type="button" className="btn btn-outline" disabled={busy || t.already_applied} onClick={() => open(t.id)}>{t.already_applied ? "Applied" : "Choose"}</button>
              </div>
            ))}
          </div>
        )
      ) : (
        <>
          <p className="muted" style={{ marginBottom: 8 }}>{team.name}: choose {min} to {max} players. {picked.length} chosen.</p>
          {members.map((p) => (
            <label className="wa-check" key={p.id}>
              <input type="checkbox" checked={picked.includes(p.id)} disabled={!picked.includes(p.id) && picked.length >= max} onChange={() => setPicked(picked.includes(p.id) ? picked.filter((x) => x !== p.id) : [...picked, p.id])} />
              {p.full_name}
            </label>
          ))}
          <div className="wa-field" style={{ marginTop: 12 }}>
            <label htmlFor="cap">Captain</label>
            <select id="cap" value={captain} onChange={(e) => setCaptain(e.target.value)}>
              <option value="">Choose</option>
              {members.filter((p) => picked.includes(p.id)).map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}
            </select>
          </div>
          <button type="button" className="btn btn-primary btn-full" disabled={busy || picked.length < min || !picked.includes(Number(captain))} onClick={async () => {
            const ok = await run(() => api(`tournaments/tournaments/${tournament.id}/apply-team/`, "POST", {
              team_id: String(team.id), roster: picked.map((id) => ({ user_id: String(id), is_captain: String(id) === captain })),
            }));
            if (ok) onDone();
          }}>{busy ? "Sending..." : "Send application"}</button>
        </>
      )}
    </Sheet>
  );
}

export default function TournamentPage() {
  const { id } = useParams<{ id: string }>();
  const [tab, setTab] = useState<"matches" | "teams" | "about">("matches");
  const [applying, setApplying] = useState(false);
  const [sent, setSent] = useState(false);
  const { data, error, reload } = useLoad(async () => {
    const [tournament, matches, teams] = await Promise.all([
      api(`tournaments/tournaments/${id}/`),
      allRows(`tournaments/matches/?tournament=${id}`),
      allRows(`tournaments/participations/?tournament=${id}`),
    ]);
    return { tournament, matches: matches.filter((m) => m.team1_name || m.team2_name), teams: teams.filter((p) => p.tournament === id) };
  }, id);
  if (!data) return <div className="wa"><Back href="/tournaments">Tournaments</Back>{error ? <Message note={{ kind: "error", text: error }} /> : <Loading />}</div>;
  const t = data.tournament;
  const details: [string, string][] = [
    ["Dates", [niceDate(t.start_date), niceDate(t.end_date)].filter(Boolean).join(" to ")],
    ["Ground", t.venues?.map((v: Json) => v.name).join(", ") || t.custom_venue_text || ""],
    ["Format", String(t.format || "").replace(/_/g, " ")],
    ["Overs", String(t.cricket_config?.overs || "")],
    ["Ball", t.sport_type !== "cricket" ? "" : t.cricket_variant === "hardball" ? "Hard ball" : "Soft ball"],
    ["Players", `${t.min_roster_size} to ${t.roster_size_limit} per team`],
    ["Hosted by", t.host_team_name || t.created_by_name || ""],
    ["Apply before", niceDate(t.application_deadline)],
  ];
  return (
    <div className="wa">
      <Back href="/tournaments">Tournaments</Back>
      <div className="wa-head">
        <h1>{t.name}</h1>
        {t.applications_effectively_open && t.approval_status === "approved" && <button type="button" className="btn btn-primary" onClick={() => setApplying(true)}>Apply with your team</button>}
      </div>
      {sent && <Message note={{ kind: "ok", text: "Application sent. The host will review it." }} />}
      {t.approval_status !== "approved" && (
        <Message note={{ kind: "warn", text: t.approval_status === "rejected" ? `This tournament was not approved.${t.approval_note ? ` ${t.approval_note}` : ""}` : `Waiting for approval by ${t.approval_by === "board" ? "the cricket board" : "Sportynix"}.` }} />
      )}
      <Segments label="Tournament sections" value={tab} onChange={setTab} options={[["matches", "Matches"], ["teams", "Teams"], ["about", "About"]]} />
      {tab === "matches" && (data.matches.length === 0 ? <div className="wa-empty">Matches appear here once they are scheduled.</div> : data.matches.map((m) => (
        <Link key={m.id} href={`/tournaments/match/${m.id}`} className="wa-card">
          <div className="wa-row" style={{ marginBottom: 6 }}>
            <span className="muted">{[m.stage, m.slot_date_display || niceDate(m.scheduled_at), m.slot_display_time].filter(Boolean).join(" · ")}</span>
            {m.status === "live" ? <span className="badge badge-error">Live</span> : m.status === "completed" ? <span className="badge badge-success">Finished</span> : null}
          </div>
          {[[m.team1_name, m.team1_score], [m.team2_name, m.team2_score]].map(([name, score], index) => (
            <div className="wa-row" key={index}><span className="wa-name grow">{name || "To be decided"}</span><span className="wa-name">{m.linked_league_match ? score : ""}</span></div>
          ))}
          {m.winner_name && <p className="sc-note">{m.winner_name} won</p>}
        </Link>
      )))}
      {tab === "teams" && (
        <section className="wa-card">
          {data.teams.length === 0 ? <p className="muted">No confirmed teams yet.</p> : (
            <div className="wa-list">
              {data.teams.map((p) => (
                <Link className="wa-row" key={p.id} href={`/teams/${p.team}`}>
                  <Logo src={p.team_logo} name={p.team_name} />
                  <span className="wa-name grow">{p.team_name}</span>
                  <span className="muted">{p.roster_members?.length || 0} players</span>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}
      {tab === "about" && (
        <section className="wa-card">
          {t.description && <p style={{ marginBottom: 16 }}>{t.description}</p>}
          <dl className="wa-kv">{details.filter(([, value]) => value).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
        </section>
      )}
      {applying && <Apply tournament={t} onClose={() => setApplying(false)} onDone={() => { setApplying(false); setSent(true); void reload(); }} />}
    </div>
  );
}
