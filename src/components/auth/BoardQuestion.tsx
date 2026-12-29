"use client";

import { INVALID_ID, isPlayerId } from "@/lib/client";

export type BoardAnswer = { plays: "" | "yes" | "no"; id: string };

/** Returns what is wrong with the answer, or null when it can be sent. */
export function boardAnswerError({ plays, id }: BoardAnswer): string | null {
  if (!plays) return "Tell us whether you play for a cricket board club.";
  return plays === "yes" && !isPlayerId(id.trim()) ? INVALID_ID : null;
}

export default function BoardQuestion({ value, onChange }: { value: BoardAnswer; onChange: (next: BoardAnswer) => void }) {
  return (
    <fieldset className="space-y-2">
      <legend className="theme-text-secondary text-sm font-medium">Do you play for a cricket board club?</legend>
      <div className="grid grid-cols-2 gap-3">
        {(["yes", "no"] as const).map((plays) => (
          <button
            key={plays}
            type="button"
            data-disable-loader="true"
            aria-pressed={value.plays === plays}
            onClick={() => onChange({ ...value, plays })}
            className={`rounded-2xl border px-4 py-3 text-sm font-semibold ${
              value.plays === plays
                ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[#0F172A]"
                : "theme-border theme-text-primary"
            }`}
          >
            {plays === "yes" ? "Yes" : "No"}
          </button>
        ))}
      </div>
      {value.plays === "yes" ? (
        <label className="block space-y-2 pt-2">
          <span className="theme-text-secondary text-sm font-medium">NIC or Board ID</span>
          <input
            value={value.id}
            onChange={(event) => onChange({ ...value, id: event.target.value })}
            autoCapitalize="characters"
            autoComplete="off"
            placeholder="199812345678 or VAV-1001"
            className="theme-text-primary theme-border w-full rounded-2xl border bg-transparent px-4 py-3 text-base outline-none focus:border-[var(--brand-primary)]"
          />
          <span className="theme-text-muted block text-xs">Only used to match you with your cricket board record.</span>
        </label>
      ) : null}
    </fieldset>
  );
}
