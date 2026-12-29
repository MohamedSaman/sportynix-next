"use client";

import React, { useState } from "react";
import { useParams } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { api, Json, niceDate, rows } from "@/lib/client";
import { Back, Loading, Logo, Message, Sheet, useAction, useLoad } from "@/components/app/ui";

const KIND: Record<string, string> = { leave: "Leave", remove: "Remove", join: "Join" };

export default function TeamPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { busy, note, run } = useAction();
  const [ask, setAsk] = useState<{ kind: "leave" | "remove"; member?: Json } | null>(null);
  const [reason, setReason] = useState("");
  const { data, error, reload } = useLoad(async () => {
    const team = await api(`teams/${id}/`);
    const changes = team.role ? rows(await api(`teams/${id}/change_requests/`)) : [];
    return { team, changes };
  }, id);
  if (!data) return <div className="wa"><Back href="/teams">Teams</Back>{error ? <Message note={{ kind: "error", text: error }} /> : <Loading />}</div>;
  const { team, changes } = data;
  const manager = team.role === "Captain" || team.role === "Admin";
  const board = team.requires_board_approval;
  const mine = changes.find((c) => c.user === user?.id && c.status.startsWith("pending"));
  const requests: Json[] = manager ? team.pending_requests || [] : [];
  const open = changes.filter((c) => c.status.startsWith("pending") && c.kind !== "join");
  const past = changes.filter((c) => !c.status.startsWith("pending"));
  const act = (path: string, body: Json) => run(async () => {
    const reply = await api(`teams/${id}/${path}/`, "POST", body);
    await reload();
    return reply;
  }, (reply) => (reply as Json)?.status || (reply as Json)?.message || "Done");

  return (
    <div className="wa">
      <Back href="/teams">Teams</Back>
      <section className="wa-card">
        <div className="wa-row">
          <Logo src={team.logo} name={team.name} />
          <div className="grow"><h1>{team.name}</h1><p className="muted">{[team.location, `Captain ${team.admin_name}`].filter(Boolean).join(" · ")}</p></div>
        </div>
        {board && <p className="muted" style={{ marginTop: 10 }}>Registered with the cricket board. The board approves every player who joins or leaves.</p>}
        <div className="wa-btns">
          {!team.role && (team.join_status === "requested" || team.join_status === "pending"
            ? <span className="muted">Your request to join is waiting.</span>
            : team.join_status !== "invited" && <button type="button" className="btn btn-primary" disabled={busy} onClick={() => act("request_join", {})}>Ask to join</button>)}
          {team.role && team.role !== "Captain" && !mine && <button type="button" className="btn btn-outline" disabled={busy} onClick={() => { setReason(""); setAsk({ kind: "leave" }); }}>Leave team</button>}
        </div>
      </section>
      <Message note={error ? { kind: "error", text: error } : note} />

      {requests.length > 0 && (
        <section className="wa-card">
          <h2>Requests to join</h2>
          <div className="wa-list">
            {requests.map((r) => (
              <div key={r.id}>
                <div className="wa-name">{r.full_name}</div>
                {r.board_pending ? <p className="muted">Waiting for the cricket board</p> : (
                  <div className="wa-btns">
                    <button type="button" className="btn btn-primary" disabled={busy} onClick={() => act("approve_membership", { membership_id: r.id })}>Approve</button>
                    <button type="button" className="btn btn-outline" disabled={busy} onClick={() => act("reject_membership", { membership_id: r.id })}>Reject</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {open.length > 0 && (
        <section className="wa-card">
          <h2>Waiting for approval</h2>
          <div className="wa-list">
            {open.map((c) => (
              <div key={c.id}>
                <div className="wa-name">{KIND[c.kind]}: {c.full_name}</div>
                <p className="muted">{c.reason}</p>
                <p className="muted">{c.status_text}</p>
                <div className="wa-btns">
                  {c.can_decide && <>
                    <button type="button" className="btn btn-primary" disabled={busy} onClick={() => act("decide_change_request", { request_id: c.id, approve: true })}>Approve</button>
                    <button type="button" className="btn btn-outline" disabled={busy} onClick={() => act("decide_change_request", { request_id: c.id, approve: false })}>Reject</button>
                  </>}
                  {c.can_cancel && <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => act("cancel_change_request", { request_id: c.id })}>Take back</button>}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="wa-card">
        <h2>Players ({team.members_count})</h2>
        <div className="wa-list">
          {(team.members || []).map((m: Json) => (
            <div className="wa-row" key={m.id}>
              <Logo src={m.avatar} name={m.full_name} />
              <div className="grow"><div className="wa-name">{m.full_name}</div><p className="muted">{[m.role !== "Member" && m.role, m.cricket_primary_role].filter(Boolean).join(" · ")}</p></div>
              {manager && m.role !== "Captain" && m.id !== user?.id && !open.some((c) => c.user === m.id) && (
                <button type="button" className="btn btn-ghost" disabled={busy} aria-label={`Remove ${m.full_name}`} onClick={() => { setReason(""); setAsk({ kind: "remove", member: m }); }}>Remove</button>
              )}
            </div>
          ))}
        </div>
      </section>

      {past.length > 0 && (
        <section className="wa-card">
          <h2>Past requests</h2>
          <div className="wa-list">
            {past.map((c) => <div key={c.id}><div className="wa-name">{KIND[c.kind]}: {c.full_name}</div><p className="muted">{[c.status_text, c.decision_note, niceDate(c.decided_at)].filter(Boolean).join(" · ")}</p></div>)}
          </div>
        </section>
      )}

      {ask && (
        <Sheet title={ask.kind === "leave" ? `Leave ${team.name}?` : `Remove ${ask.member.full_name}?`} onClose={() => setAsk(null)}>
          <form onSubmit={(e) => {
            e.preventDefault();
            const { kind, member } = ask;
            setAsk(null);
            void act(kind === "leave" ? "leave" : "remove_member", { reason: reason.trim(), ...(member && { user_id: member.id }) });
          }}>
            {board && (
              <>
                <p className="muted" style={{ marginBottom: 12 }}>{ask.kind === "leave" ? "The captain and then the cricket board must approve. You stay in the team until then." : "The cricket board must approve. The player stays in the team until then."}</p>
                <div className="wa-field"><label htmlFor="why">Reason</label><textarea id="why" rows={3} required maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} /></div>
              </>
            )}
            <button className="btn btn-danger btn-full" disabled={busy || (board && !reason.trim())}>{board ? "Send request" : ask.kind === "leave" ? "Leave team" : "Remove player"}</button>
          </form>
        </Sheet>
      )}
    </div>
  );
}
