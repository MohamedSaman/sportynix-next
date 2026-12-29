"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { Back, Message, useAction } from "@/components/app/ui";

export default function NewMatchPage() {
  const router = useRouter();
  const { busy, note, setNote, run } = useAction();
  const [form, setForm] = useState({ side1: "", side2: "", overs: "20", players: "11", variant: "softball", venue: "", isPublic: true });
  const set = (patch: Partial<typeof form>) => setForm({ ...form, ...patch });

  const create = (event: React.FormEvent) => {
    event.preventDefault();
    if (form.side1.trim().toLowerCase() === form.side2.trim().toLowerCase()) {
      return setNote({ kind: "error", text: "The two teams need different names." });
    }
    void run(async () => {
      const match = await api("cricket-scoring/v2/instant-matches/initialize/", "POST", {
        side1_name: form.side1.trim(), side2_name: form.side2.trim(), overs: Number(form.overs),
        playing_players_count: Number(form.players), cricket_variant: form.variant,
        venue_name: form.venue.trim(), is_public: form.isPublic, auto_create_players: true,
      });
      router.push(`/matches/${match.id}`);
    });
  };

  return (
    <div className="wa">
      <Back href="/matches">Matches</Back>
      <div className="wa-head"><h1>New match</h1></div>
      <form className="wa-card" onSubmit={create}>
        <div className="wa-field"><label htmlFor="s1">Team 1</label><input id="s1" required maxLength={255} value={form.side1} onChange={(e) => set({ side1: e.target.value })} /></div>
        <div className="wa-field"><label htmlFor="s2">Team 2</label><input id="s2" required maxLength={255} value={form.side2} onChange={(e) => set({ side2: e.target.value })} /></div>
        <div className="wa-grid2">
          <div className="wa-field"><label htmlFor="ov">Overs</label><input id="ov" type="number" inputMode="numeric" min={1} max={100} required value={form.overs} onChange={(e) => set({ overs: e.target.value })} /></div>
          <div className="wa-field"><label htmlFor="pl">Players per team</label><input id="pl" type="number" inputMode="numeric" min={2} max={50} required value={form.players} onChange={(e) => set({ players: e.target.value })} /></div>
        </div>
        <div className="wa-field">
          <label htmlFor="ball">Ball</label>
          <select id="ball" value={form.variant} onChange={(e) => set({ variant: e.target.value })}>
            <option value="softball">Soft ball</option><option value="hardball">Hard ball</option>
          </select>
        </div>
        <div className="wa-field"><label htmlFor="ve">Ground (optional)</label><input id="ve" maxLength={255} value={form.venue} onChange={(e) => set({ venue: e.target.value })} /></div>
        <label className="wa-check"><input type="checkbox" checked={form.isPublic} onChange={(e) => set({ isPublic: e.target.checked })} />Everyone on Sportynix can see this match</label>
        <div style={{ height: 12 }} />
        <Message note={note} />
        <button className="btn btn-primary btn-full btn-lg" disabled={busy}>{busy ? "Creating..." : "Create match"}</button>
      </form>
      <p className="muted">Next you name the players and record the toss.</p>
    </div>
  );
}
