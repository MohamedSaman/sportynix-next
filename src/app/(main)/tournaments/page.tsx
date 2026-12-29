"use client";

import React from "react";
import Link from "next/link";
import { allRows, niceDate } from "@/lib/client";
import { Loading, Logo, Message, useLoad } from "@/components/app/ui";

export default function TournamentsPage() {
  const { data, error } = useLoad(() => allRows("tournaments/tournaments/"), "all");
  return (
    <div className="wa">
      <div className="wa-head"><h1>Tournaments</h1></div>
      {error && <Message note={{ kind: "error", text: error }} />}
      {!data ? !error && <Loading /> : data.length === 0 ? <div className="wa-empty">No tournaments yet.</div> : data.map((t) => (
        <Link key={t.id} href={`/tournaments/${t.id}`} className="wa-card">
          <div className="wa-row">
            <Logo src={t.banner} name={t.name} />
            <div className="grow">
              <div className="wa-name">{t.name}</div>
              <p className="muted">{[niceDate(t.start_date), t.host_team_name, `${t.approved_teams_count}/${t.team_capacity} teams`].filter(Boolean).join(" · ")}</p>
            </div>
            {t.approval_status !== "approved"
              ? <span className="badge badge-warning">{t.approval_status === "rejected" ? "Not approved" : "Waiting for approval"}</span>
              : t.applications_effectively_open && <span className="badge badge-success">Open</span>}
          </div>
        </Link>
      ))}
    </div>
  );
}
