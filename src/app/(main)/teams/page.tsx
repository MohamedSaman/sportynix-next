"use client";

import React, { useState } from "react";
import Link from "next/link";
import { allRows, api, Json, rows } from "@/lib/client";
import { Loading, Logo, Message, useAction, useLoad } from "@/components/app/ui";

const TeamRow = ({ team }: { team: Json }) => (
  <Link href={`/teams/${team.id}`} className="wa-row">
    <Logo src={team.logo} name={team.name} />
    <div className="grow"><div className="wa-name">{team.name}</div><p className="muted">{[team.role, `${team.members_count} players`, team.location].filter(Boolean).join(" · ")}</p></div>
  </Link>
);

export default function TeamsPage() {
  const { busy, note, run } = useAction();
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<Json[] | null>(null);
  const { data, error, reload } = useLoad(async () => {
    const [teams, invites] = await Promise.all([allRows("teams/"), api("teams/my_team_invitations/")]);
    return { teams, invites: rows(invites) };
  }, "teams");
  const answer = (invite: Json, accept: boolean) => run(async () => {
    const reply = await api(`teams/${invite.team}/${accept ? "accept" : "reject"}_invitation/`, "POST", { membership_id: invite.id });
    await reload();
    return reply;
  }, (reply) => (reply as Json)?.status || "Done");

  return (
    <div className="wa">
      <div className="wa-head"><h1>Teams</h1></div>
      <Message note={error ? { kind: "error", text: error } : note} />
      {!data ? !error && <Loading /> : (
        <>
          {data.invites.length > 0 && (
            <section className="wa-card">
              <h2>Invitations and requests</h2>
              <div className="wa-list">
                {data.invites.map((i) => (
                  <div key={i.id}>
                    <div className="wa-name">{i.team_name}</div>
                    {i.status === "invited" ? (
                      <div className="wa-btns">
                        <button type="button" className="btn btn-primary" disabled={busy} onClick={() => answer(i, true)}>Accept</button>
                        <button type="button" className="btn btn-outline" disabled={busy} onClick={() => answer(i, false)}>Decline</button>
                      </div>
                    ) : <p className="muted">{i.board_pending ? "Waiting for the cricket board" : "Waiting for the captain"}</p>}
                  </div>
                ))}
              </div>
            </section>
          )}
          <section className="wa-card">
            <h2>My teams</h2>
            {data.teams.length ? <div className="wa-list">{data.teams.map((t) => <TeamRow key={t.id} team={t} />)}</div> : <p className="muted">You are not in a team yet. Find your team below and ask to join.</p>}
          </section>
        </>
      )}
      <section className="wa-card">
        <h2>Find a team</h2>
        <form className="wa-row" onSubmit={(e) => { e.preventDefault(); void run(async () => setFound(rows(await api(`teams/search/?q=${encodeURIComponent(query.trim())}`)))); }}>
          <input className="grow" aria-label="Team name" placeholder="Team name" value={query} onChange={(e) => setQuery(e.target.value)} />
          <button className="btn btn-primary" disabled={busy || query.trim().length < 2}>Search</button>
        </form>
        {found && <div className="wa-list" style={{ marginTop: 14 }}>{found.length ? found.map((t) => <TeamRow key={t.id} team={t} />) : <p className="muted">No team found with that name.</p>}</div>}
      </section>
    </div>
  );
}
