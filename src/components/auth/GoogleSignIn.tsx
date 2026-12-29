"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { GoogleDetailsNeeded, useAuth } from "@/contexts/AuthContext";
import BoardQuestion, { boardAnswerError, type BoardAnswer } from "./BoardQuestion";

// Public ID of the Sportynix web client. Its allowed websites are set in Google Cloud.
const CLIENT_ID = "957336473509-dopudheo790qo6inggq5cukagkfpir3t.apps.googleusercontent.com";
const SCRIPT = "https://accounts.google.com/gsi/client";

type GoogleId = {
  initialize: (options: { client_id: string; callback: (answer: { credential: string }) => void }) => void;
  renderButton: (parent: HTMLElement, options: Record<string, string | number>) => void;
};
const googleId = () => (window as unknown as { google?: { accounts?: { id?: GoogleId } } }).google?.accounts?.id;

let loading: Promise<void> | null = null;
function loadGoogle(): Promise<void> {
  if (googleId()) return Promise.resolve();
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = SCRIPT;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        loading = null;
        script.remove();
        reject(new Error("blocked"));
      };
      document.head.appendChild(script);
    });
  }
  return loading;
}

/** Google button. Pages leave by themselves once the login state changes. */
export default function GoogleSignIn({ onDetails }: { onDetails?: (asking: boolean) => void }) {
  const { googleSignIn } = useAuth();
  const holder = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newToken, setNewToken] = useState<string | null>(null);
  const [birthday, setBirthday] = useState("");
  const [terms, setTerms] = useState(false);
  const [board, setBoard] = useState<BoardAnswer>({ plays: "", id: "" });

  const send = async (token: string, details?: Parameters<typeof googleSignIn>[1]) => {
    setBusy(true);
    setError(null);
    try {
      await googleSignIn(token, details);
    } catch (problem) {
      if (problem instanceof GoogleDetailsNeeded) setNewToken(token);
      else setError(problem instanceof Error ? problem.message : "Google sign-in failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  // The page hides its own form while this one is open
  useEffect(() => onDetails?.(Boolean(newToken)), [newToken, onDetails]);

  // Google keeps the first callback it is given, so always call the latest one
  const latest = useRef(send);
  useEffect(() => {
    latest.current = send;
  });

  useEffect(() => {
    if (newToken) return;
    let left = false;
    loadGoogle()
      .then(() => {
        const google = googleId();
        if (left || !holder.current || !google) return;
        google.initialize({ client_id: CLIENT_ID, callback: ({ credential }) => void latest.current(credential) });
        holder.current.innerHTML = "";
        google.renderButton(holder.current, {
          theme: "outline",
          size: "large",
          shape: "pill",
          text: "continue_with",
          width: Math.min(400, Math.max(200, holder.current.offsetWidth)),
        });
      })
      .catch(() => {
        if (!left) setError("Google sign-in could not load. Use your email and password instead.");
      });
    return () => {
      left = true;
    };
  }, [newToken]);

  const finish = (event: React.FormEvent) => {
    event.preventDefault();
    const problem = boardAnswerError(board);
    if (problem) return setError(problem);
    void send(newToken!, {
      dateOfBirth: birthday,
      termsAccepted: terms,
      ...(board.plays === "yes" ? { nicOrBoardId: board.id.trim() } : {}),
    });
  };

  const message = error ? (
    <p role="alert" className="theme-text-primary mt-3 rounded-2xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm">
      {error}
    </p>
  ) : null;

  if (!newToken) {
    return (
      <div aria-busy={busy}>
        <div ref={holder} className="flex min-h-[44px] justify-center" />
        {busy ? <p role="status" className="theme-text-secondary mt-3 text-center text-sm">Signing you in...</p> : null}
        {message}
      </div>
    );
  }

  return (
    <form onSubmit={finish} className="space-y-5" aria-label="Finish your Google account">
      <p className="theme-text-primary text-sm font-semibold">A few details to finish your account</p>
      <label className="block space-y-2">
        <span className="theme-text-secondary text-sm font-medium">Date of birth</span>
        <input
          type="date"
          required
          value={birthday}
          onChange={(event) => setBirthday(event.target.value)}
          className="theme-text-primary theme-border w-full rounded-2xl border bg-transparent px-4 py-3 text-base outline-none focus:border-[var(--brand-primary)]"
        />
      </label>
      <BoardQuestion value={board} onChange={setBoard} />
      <label className="theme-text-secondary flex items-start gap-3 text-sm leading-6">
        <input type="checkbox" required checked={terms} onChange={(event) => setTerms(event.target.checked)} className="mt-1 h-4 w-4" />
        <span>
          I agree to the <a href="/terms" target="_blank" rel="noopener" className="underline">Terms &amp; Conditions</a>
        </span>
      </label>
      {message}
      <button
        type="submit"
        disabled={busy}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--brand-primary)] px-6 py-3.5 font-semibold text-[#0F172A] disabled:opacity-60"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        Finish
      </button>
      <button type="button" onClick={() => { setNewToken(null); setError(null); }} className="theme-text-secondary w-full text-center text-sm underline">
        Use another account
      </button>
    </form>
  );
}
