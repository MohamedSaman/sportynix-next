"use client";

import React from "react";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { api, Json, rows } from "@/lib/client";
import { Loading, Message, useAction, useLoad } from "@/components/app/ui";

const linkFor = (item: Json) =>
  item.data?.tournament_id ? `/tournaments/${item.data.tournament_id}` : item.data?.team_id ? `/teams/${item.data.team_id}` : "";

export default function NotificationsPage() {
  const { setUnreadNotificationsCount } = useAuth();
  const { data, error, reload } = useLoad(async () => rows(await api("notifications/")), "list");
  const { busy, note, run } = useAction();
  return (
    <div className="wa">
      <div className="wa-head">
        <h1>Notifications</h1>
        {data?.some((n) => !n.is_read) && (
          <button type="button" className="btn btn-outline" disabled={busy} onClick={() => run(async () => { await api("notifications/mark_all_as_read/", "POST", {}); setUnreadNotificationsCount(0); await reload(); })}>Mark all as read</button>
        )}
      </div>
      <Message note={error ? { kind: "error", text: error } : note} />
      {!data ? !error && <Loading /> : data.length === 0 ? <div className="wa-empty">Nothing new.</div> : data.map((n) => {
        const body = (
          <>
            <div className="wa-row"><span className="wa-name grow">{n.title}</span>{!n.is_read && <span className="badge badge-success">New</span>}</div>
            <p className="muted">{n.message}</p>
            <p className="muted" style={{ fontSize: 13, marginTop: 4 }}>{n.time_ago} ago</p>
          </>
        );
        const href = linkFor(n);
        return href ? <Link key={n.id} href={href} className="wa-card">{body}</Link> : <div key={n.id} className="wa-card">{body}</div>;
      })}
    </div>
  );
}
