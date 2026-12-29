"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { Crown, MapPin } from "lucide-react";
import { api, Json, rows } from "@/lib/client";
import { toAbsoluteSportynixUrl } from "@/lib/sportynix-venues";
import { Back, Loading, Logo, Message, Sheet, useAction, useLoad } from "@/components/app/ui";

const KIND: Record<string, string> = { leave: "Leave", remove: "Remove", join: "Join" };

function Cover({ src }: { src: string | null }) {
  const [broken, setBroken] = useState(false);
  return (
    <div className="tp-cover">
      {/* eslint-disable-next-line @next/next/no-img-element -- photos come from the API's own storage */}
      {src && !broken && <img src={src} alt="" onError={() => setBroken(true)} />}
    </div>
  );
}

export default function TeamPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { busy, note, run } = useAction();
  const [ask, setAsk] = useState<{ kind: "leave" | "remove"; member?: Json } | null>(null);
  const [reason, setReason] = useState("");
  const [managing, setManaging] = useState(false);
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
  const players: Json[] = [...(team.members || [])].sort((a, b) => Number(b.role === "Captain") - Number(a.role === "Captain"));
  const canRemove = (m: Json) => manager && m.role !== "Captain" && m.id !== user?.id && !open.some((c) => c.user === m.id);
  const act = (path: string, body: Json) => run(async () => {
    const reply = await api(`teams/${id}/${path}/`, "POST", body);
    await reload();
    return reply;
  }, (reply) => (reply as Json)?.status || (reply as Json)?.message || "Done");

  return (
    <div className="wa">
      <Back href="/teams">Teams</Back>
      <section className="wa-card tp-head">
        <Cover src={toAbsoluteSportynixUrl(team.cover_image)} />
        <Logo src={team.logo} name={team.name} />
        <h1>{team.name}</h1>
        {(team.city_name || team.location) && <p className="muted tp-place"><MapPin size={14} aria-hidden="true" /> {team.city_name || team.location}</p>}
        {board && <span className="badge badge-success">Board team</span>}
        {team.description && <p className="tp-about">{team.description}</p>}
        <dl className="tp-facts">
          <div><dt>Players</dt><dd>{team.members_count}</dd></div>
          <div><dt>Captain</dt><dd>{team.admin_name}</dd></div>
          {team.founded_date && <div><dt>Since</dt><dd>{String(team.founded_date).slice(0, 4)}</dd></div>}
        </dl>
        {!team.role && (team.join_status === "requested" || team.join_status === "pending"
          ? <span className="badge badge-warning">Request sent</span>
          : team.join_status === "invited"
            ? <Link href="/teams" className="btn btn-primary btn-full">See invitation</Link>
            : <button type="button" className="btn btn-primary btn-full" disabled={busy} onClick={() => act("request_join", {})}>Ask to join</button>)}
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

      <section>
        <div className="wa-head" style={{ marginBottom: 8 }}>
          <h2 style={{ margin: 0 }}>Players</h2>
          {(managing || players.some(canRemove)) && <button type="button" className="btn btn-ghost" onClick={() => setManaging(!managing)}>{managing ? "Done" : "Manage"}</button>}
        </div>
        <div className="tp-players">
          {players.map((m) => (
            <div className="wa-card" key={m.id}>
              <Logo src={m.avatar} name={m.full_name} />
              <div className="wa-name">{m.full_name}</div>
              {m.role !== "Member" && <span className="tp-role"><Crown size={13} aria-hidden="true" /> {m.role}</span>}
              {m.cricket_primary_role && <p className="muted">{m.cricket_primary_role}</p>}
              {managing && canRemove(m) && <button type="button" className="btn btn-outline" disabled={busy} aria-label={`Remove ${m.full_name}`} onClick={() => { setReason(""); setAsk({ kind: "remove", member: m }); }}>Remove</button>}
            </div>
          ))}
        </div>
      </section>

      {team.role && team.role !== "Captain" && !mine && (
        <button type="button" className="btn btn-ghost btn-full" disabled={busy} onClick={() => { setReason(""); setAsk({ kind: "leave" }); }}>Leave team</button>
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
                <p className="muted" style={{ marginBottom: 12 }}>{ask.kind === "leave" ? "Your captain and the board must approve." : "The board must approve."}</p>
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
