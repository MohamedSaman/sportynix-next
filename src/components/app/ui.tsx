"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { niceDate } from "@/lib/client";
import { baseUrl } from "@/lib/config";
import type { Game, Status } from "@/lib/scoring";

export type Note = { kind: "error" | "ok" | "warn"; text: string } | null;

export const Message = ({ note }: { note: Note }) =>
  note ? <div className={`wa-msg ${note.kind}`} role={note.kind === "error" ? "alert" : "status"}>{note.text}</div> : null;

export const Loading = ({ text = "Loading..." }: { text?: string }) => (
  <div className="wa-empty" role="status">
    <div className="spinner spinner-lg" style={{ margin: "0 auto 12px" }} />
    {text}
  </div>
);

export const Back = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <Link className="wa-back" href={href}>← {children}</Link>
);

export function Segments<T extends string>({ value, options, onChange, label }: {
  value: T; options: [T, string][]; onChange: (value: T) => void; label: string;
}) {
  return (
    <div className="wa-seg" role="group" aria-label={label}>
      {options.map(([key, text]) => (
        <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}>{text}</button>
      ))}
    </div>
  );
}

export const Logo = ({ src, name }: { src?: string | null; name: string }) => {
  const [broken, setBroken] = useState(false);
  return src && !broken ? (
    // eslint-disable-next-line @next/next/no-img-element -- logos come from the API's own storage
    <img className="wa-logo" src={src.startsWith("/") ? baseUrl + src : src} alt="" onError={() => setBroken(true)} />
  ) : (
    <span className="wa-logo" aria-hidden="true">{(name || "?").charAt(0).toUpperCase()}</span>
  );
};

const STATUS: Record<Status, [string, string]> = {
  setup: ["Not started", "badge-muted"], live: ["Live", "badge-error"], break: ["Innings break", "badge-warning"],
  finished: ["Finishing", "badge-warning"], done: ["Finished", "badge-success"], abandoned: ["Abandoned", "badge-muted"],
};

export function MatchCard({ game, date }: { game: Game; date: string }) {
  const [text, badge] = STATUS[game.status];
  return (
    <Link href={`/matches/${game.id}`} className="wa-card">
      <div className="wa-row" style={{ marginBottom: 8 }}>
        <span className={`badge ${badge}`}>{text}</span>
        <span className="muted">{niceDate(date)}</span>
      </div>
      {game.sides.map((s) => {
        const i = game.innings.find((x) => x.battingId === s.id);
        return (
          <div className="wa-row" key={s.id}>
            <span className="wa-name grow">{s.name}</span>
            <span className="wa-name">{i ? `${i.runs}/${i.wickets} (${i.overs})` : ""}</span>
          </div>
        );
      })}
      <p className="muted" style={{ marginTop: 6 }}>{game.result || `${game.overs} overs${game.venue ? ` · ${game.venue}` : ""}`}</p>
    </Link>
  );
}

export function Sheet({ title, onClose, children }: { title: string; onClose?: () => void; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    box.current?.focus();
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") close.current?.(); };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      before?.focus?.();
    };
  }, []);
  return (
    <div className="wa-shade" onClick={(event) => { if (event.target === event.currentTarget) onClose?.(); }}>
      <div className="wa-sheet" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={box}>
        <h2>{title}</h2>
        {children}
        {onClose && <button type="button" className="btn btn-ghost btn-full" style={{ marginTop: 12 }} onClick={onClose}>Cancel</button>}
      </div>
    </div>
  );
}

/** Loads data on open, and again on demand or every `everyMs` while the page is visible. */
export function useLoad<T>(loader: () => Promise<T>, key: string, everyMs = 0) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const latest = useRef(loader);
  useEffect(() => { latest.current = loader; });
  const turn = useRef(0);
  const reload = useCallback(async () => {
    const mine = ++turn.current;
    try {
      const value = await latest.current();
      if (mine === turn.current) { setData(value); setError(""); }
    } catch (problem) {
      if (mine === turn.current) setError(problem instanceof Error ? problem.message : "Could not load");
    }
  }, []);
  useEffect(() => { void Promise.resolve().then(reload); }, [reload, key]);
  useEffect(() => {
    if (!everyMs) return;
    const timer = setInterval(() => { if (!document.hidden) void reload(); }, everyMs);
    return () => clearInterval(timer);
  }, [reload, everyMs]);
  return { data, error, reload };
}

/** Runs one action at a time and turns its result into a message. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<Note>(null);
  const running = useRef(false);
  const run = useCallback(async (action: () => Promise<unknown>, done?: string | ((result: unknown) => string)) => {
    if (running.current) return false;
    running.current = true;
    setBusy(true);
    setNote(null);
    try {
      const result = await action();
      if (done) setNote({ kind: "ok", text: typeof done === "function" ? done(result) : done });
      return true;
    } catch (problem) {
      setNote({ kind: "error", text: problem instanceof Error ? problem.message : "Something went wrong" });
      return false;
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, []);
  return { busy, note, setNote, run };
}
