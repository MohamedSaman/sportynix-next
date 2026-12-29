"use client";

import React, { useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { api, rows } from "@/lib/client";
import { mapBookingHistoryItem, type BookingHistoryItem } from "@/lib/sportynix-bookings";
import { Loading, Message, Segments, Sheet, useAction, useLoad } from "@/components/app/ui";

type Kind = "normal" | "permanent";
const STATUSES: Record<Kind, string[]> = {
  normal: ["all", "upcoming", "completed", "cancelled", "no-show"],
  permanent: ["all", "upcoming", "confirmed", "pending", "playing", "completed", "cancelled", "no-show"],
};
const ENDED = ["cancelled", "completed", "no-show"];
const words = (status: string) => status.charAt(0).toUpperCase() + status.slice(1).replace(/-/g, " ");
const when = (b: BookingHistoryItem) => Date.parse(b.bookingDate || b.date) || 0;

export default function BookingsClient() {
  const [kind, setKind] = useState<Kind>("normal");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [qr, setQr] = useState<BookingHistoryItem | null>(null);
  const { busy, note, run } = useAction();
  const key = `${kind}-${status}-${page}`;
  const { data, error } = useLoad(async () => {
    const reply = await api(`my-bookings/?booking_type=${kind}&page=${page}&page_size=20${status === "all" ? "" : `&status=${status}`}`);
    return { key, more: !!reply?.next, list: rows(reply).map(mapBookingHistoryItem).sort((a, b) => when(b) - when(a)) };
  }, key);
  const fresh = data?.key === key ? data : null;
  const showQr = (booking: BookingHistoryItem) => run(async () => {
    const reply = await api(`my-bookings/${booking.id}/qr_code/`);
    if (!reply?.qr_code) throw new Error("This booking has no QR code.");
    setQr({ ...booking, qrCodeValue: reply.qr_code });
  });

  return (
    <div className="wa">
      <div className="wa-head"><h1>My bookings</h1><Link href="/complexes" className="btn btn-primary">Book a court</Link></div>
      <Segments label="Booking type" value={kind} onChange={(next) => { setKind(next); setStatus("all"); setPage(1); }} options={[["normal", "Normal"], ["permanent", "Permanent"]]} />
      <div className="wa-field">
        <select aria-label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          {STATUSES[kind].map((s) => <option key={s} value={s}>{words(s)}</option>)}
        </select>
      </div>
      <Message note={error ? { kind: "error", text: error } : note} />
      {!fresh ? !error && <Loading /> : fresh.list.length === 0 ? <div className="wa-empty">No bookings.</div> : fresh.list.map((b) => (
        <section key={b.id} className="wa-card">
          <div className="wa-row"><span className="wa-name grow">{b.venue}</span><span className={`badge ${ENDED.includes(b.status) ? "badge-muted" : "badge-success"}`}>{words(b.status)}</span></div>
          <p className="muted">{[b.sport, b.date, b.time].filter(Boolean).join(" · ")}</p>
          <div className="wa-row" style={{ marginTop: 10 }}>
            <span className="wa-name">{b.formattedPrice}</span>
            {!ENDED.includes(b.status) && <button type="button" className="btn btn-outline" disabled={busy} onClick={() => showQr(b)}>Show QR</button>}
          </div>
        </section>
      ))}
      {fresh && (page > 1 || fresh.more) && (
        <div className="wa-btns">
          <button type="button" className="btn btn-outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Newer</button>
          <button type="button" className="btn btn-outline" disabled={!fresh.more} onClick={() => setPage(page + 1)}>Older</button>
        </div>
      )}
      {qr?.qrCodeValue && (
        <Sheet title={qr.venue} onClose={() => setQr(null)}>
          <div style={{ background: "#fff", padding: 16, borderRadius: 12, display: "flex", justifyContent: "center" }}><QRCodeSVG value={qr.qrCodeValue} size={240} /></div>
          <p className="muted" style={{ marginTop: 12 }}>{[qr.sport, qr.date, qr.time].filter(Boolean).join(" · ")}</p>
        </Sheet>
      )}
    </div>
  );
}
