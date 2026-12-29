"use client";

import React, { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { api, INVALID_ID, isPlayerId, Json } from "@/lib/client";
import { Loading, Message, useAction, useLoad } from "@/components/app/ui";

function Card({ card, id, name }: { card: Json; id: string; name: string }) {
  const [back, setBack] = useState(false);
  const [noPhoto, setNoPhoto] = useState(false);
  const show = (value?: string) => value || "-";
  return (
    <button type="button" className="wa-id" onClick={() => setBack(!back)} aria-label={back ? "Show the front of the card" : "Show the back of the card"}>
      <div className="wa-id-face">
        <div className="top">{card?.boardName || "Cricket board player"}{card?.season ? ` · ${card.season}` : ""}</div>
        {back ? (
          <dl>
            {[["Batting", card?.batting], ["Bowling", card?.bowling], ["Jersey", card?.jersey], ["Area", card?.area], ["Phone", card?.phone], ["Emergency", card?.emergencyContact], ["Issued by", card?.authority], ["ID", id]].map(([key, value]) => (
              <div key={key}><dt>{key}</dt><dd>{show(value)}</dd></div>
            ))}
          </dl>
        ) : (
          <div className="main">
            {card?.photo && !noPhoto
              // eslint-disable-next-line @next/next/no-img-element -- photo link or data URL from the board
              ? <img src={card.photo} alt="" referrerPolicy="no-referrer" onError={() => setNoPhoto(true)} />
              : <span className="ph" aria-hidden="true">{(card?.name || name || "?").charAt(0)}</span>}
            <div style={{ minWidth: 0 }}>
              <div className="nm">{card?.name || name}</div>
              <small>{card ? `${show(card.role)}${card.isCaptain ? " · Captain" : ""}` : "Not verified by the board yet"}</small>
              <small>{card?.club}</small>
              <div className="num">{card?.boardPlayerId || id}</div>
              <small>{card?.status}</small>
            </div>
          </div>
        )}
      </div>
    </button>
  );
}

function PhoneCheck({ onDone }: { onDone: () => Promise<void> }) {
  const { user, refreshUser } = useAuth();
  const [phone, setPhone] = useState(user?.phone_number || "");
  const [challenge, setChallenge] = useState("");
  const [code, setCode] = useState("");
  const { busy, note, run } = useAction();
  const send = () => run(async () => {
    const reply = await api("auth/phone/send-otp/", "POST", { phone_number: phone.trim() });
    setChallenge(String(reply.challenge_id));
    setCode("");
  }, "Code sent by SMS.");
  const verify = () => run(async () => {
    await api("auth/phone/verify-otp/", "POST", { challenge_id: challenge, otp_code: code.trim() });
    await Promise.all([onDone(), refreshUser()]);
  });
  return (
    <section className="wa-card">
      <h2>Verify your phone number</h2>
      <p className="muted" style={{ marginBottom: 14 }}>Use the number you gave your cricket board.</p>
      <Message note={note} />
      <form onSubmit={(event) => { event.preventDefault(); void (challenge ? verify() : send()); }}>
        <div className="wa-field">
          <label htmlFor="phone">Phone number</label>
          <input id="phone" type="tel" autoComplete="tel" value={phone} onChange={(e) => { setPhone(e.target.value); setChallenge(""); }} placeholder="0771234567" />
        </div>
        {challenge && (
          <div className="wa-field">
            <label htmlFor="code">Code from the SMS</label>
            <input id="code" inputMode="numeric" autoComplete="one-time-code" maxLength={8} value={code} onChange={(e) => setCode(e.target.value)} />
          </div>
        )}
        <button className="btn btn-primary btn-full" disabled={busy || (challenge ? !code.trim() : phone.trim().length < 8)}>
          {busy ? "Please wait..." : challenge ? "Verify" : "Send code"}
        </button>
        {challenge && <button type="button" className="btn btn-ghost btn-full" disabled={busy} onClick={send}>Send a new code</button>}
      </form>
    </section>
  );
}

export default function PlayerIdPage() {
  const { user } = useAuth();
  const { data, error, reload } = useLoad(() => api("auth/player-identity/"), "id");
  const [value, setValue] = useState("");
  const { busy, note, setNote, run } = useAction();
  const saved = data?.identity?.value;

  const save = (event: React.FormEvent) => {
    event.preventDefault();
    if (!isPlayerId(value.trim())) return setNote({ kind: "error", text: INVALID_ID });
    if (!confirm(`Save ${value.trim().toUpperCase()}? After this, only your cricket board can change it.`)) return;
    void run(async () => {
      await api("auth/player-identity/", "PUT", { value: value.trim() });
      await reload();
    }, "Saved.");
  };

  return (
    <div className="wa">
      <div className="wa-head"><h1>Cricket Board ID</h1></div>
      {error && <Message note={{ kind: "error", text: error }} />}
      {!data ? (error ? <button className="btn btn-outline" onClick={reload}>Try again</button> : <Loading />) : (
        <>
          {saved && (
            <>
              <Card card={data.card} id={saved} name={[user?.first_name, user?.last_name].filter(Boolean).join(" ")} />
              <p className="muted" style={{ textAlign: "center", marginBottom: 16 }}>Tap the card to turn it over.</p>
            </>
          )}
          <Message note={note} />
          {!saved && (
            <form className="wa-card" onSubmit={save}>
              <p style={{ marginBottom: 14 }}>Your cricket board uses this and your verified phone number to confirm you are its registered player.</p>
              <div className="wa-field">
                <label htmlFor="pid">NIC or Board ID</label>
                <input id="pid" value={value} onChange={(e) => setValue(e.target.value)} placeholder="199812345678" autoCapitalize="characters" autoCorrect="off" autoComplete="off" maxLength={40} />
                <p className="hint">No NIC? Enter the Board ID from your cricket board, such as VAV-1001.</p>
              </div>
              <button className="btn btn-primary btn-full" disabled={busy || !value.trim()}>{busy ? "Please wait..." : "Save"}</button>
            </form>
          )}
          {!data.phone_verified && <PhoneCheck onDone={reload} />}
          {saved && data.phone_verified && !data.card && (
            <div className="wa-msg warn">Your cricket board has not verified you yet. Your card is completed when it does.</div>
          )}
          {saved && <p className="muted">Only your cricket board can change this ID. If it is wrong, contact your board.</p>}
          {!saved && <p className="muted">Your ID is not shown on your profile. When it and your phone number match a board record, that board can see your name, photo, date of birth, email, phone number and this ID.</p>}
        </>
      )}
    </div>
  );
}
