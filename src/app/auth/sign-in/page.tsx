"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Loader2, Lock, Mail, ShieldCheck, Sparkles } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import GoogleSignIn from "@/components/auth/GoogleSignIn";

function SignInPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { signIn, isReady, isAuthenticated } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [googleDetails, setGoogleDetails] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const nextPath = (() => {
    const requested = searchParams.get("next");
    return requested && /^\/(?![\/\\])/.test(requested) ? requested : "/dashboard";
  })();

  useEffect(() => {
    if (isReady && isAuthenticated) {
      router.replace(nextPath);
    }
  }, [isReady, isAuthenticated, nextPath, router]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      await signIn({
        usernameOrEmail: email.trim(),
        password,
      });
      router.replace(nextPath);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to sign in right now.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-radial px-4 py-4 theme-text-primary sm:px-6 sm:py-8 lg:px-8 lg:py-10">
      <div className="mx-auto grid min-h-[calc(100vh-2rem)] max-w-7xl gap-4 lg:min-h-[calc(100vh-5rem)] lg:grid-cols-[0.95fr_1.05fr] lg:items-center lg:gap-8">
        <section className="hidden lg:block order-2 relative overflow-hidden rounded-[2rem] border p-6 shadow-2xl backdrop-blur sm:p-8 lg:order-1 lg:p-12 theme-border"
          style={{ backgroundColor: "color-mix(in srgb, var(--surface-2) 90%, transparent)" }}>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(34,168,86,0.18),transparent_30%),radial-gradient(circle_at_bottom_left,rgba(255,107,53,0.16),transparent_28%)]" />
          <div className="relative z-10">
            <span className="inline-flex items-center gap-2 rounded-full border border-[var(--brand-primary)]/25 bg-[var(--brand-primary)]/10 px-4 py-1.5 text-sm font-semibold text-[var(--brand-primary)]">
              <ShieldCheck className="h-4 w-4" />
              Secure login
            </span>
            <h1 className="mt-4 max-w-xl text-3xl font-bold tracking-tight sm:mt-6 sm:text-5xl">
              Sign in and keep your sports activity in one place.
            </h1>
            <p className="theme-text-secondary mt-4 max-w-lg text-sm leading-6 sm:mt-5 sm:text-base sm:leading-7">
              Pick up where you left off with your bookings, league activity, match updates, and upcoming reservations in one place.
            </p>

            <div className="mt-6 grid gap-3 sm:mt-10 sm:grid-cols-3 sm:gap-4">
              {[
                "View your recent bookings and activity",
                "Stay connected to leagues and live updates",
                "Get back to your dashboard in seconds",
              ].map((item) => (
                <div key={item} className="theme-text-secondary rounded-2xl border p-4 text-sm leading-6 theme-border"
                  style={{ backgroundColor: "color-mix(in srgb, var(--surface-0) 88%, var(--surface-3))" }}>
                  {item}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="order-1 rounded-[2rem] border p-5 shadow-2xl backdrop-blur sm:p-8 lg:order-2 lg:p-10 theme-border"
          style={{ backgroundColor: "color-mix(in srgb, var(--surface-0) 88%, transparent)" }}>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[var(--brand-primary)]">
                Welcome back
              </p>
              <h2 className="theme-text-primary text-2xl font-bold">Continue to your account</h2>
            </div>
          </div>

          <form className={googleDetails ? "hidden" : "mt-8 space-y-5"} onSubmit={handleSubmit}>
            <label className="block space-y-2">
              <span className="theme-text-secondary text-sm font-medium">Email or username</span>
              <div className="flex items-center gap-3 rounded-2xl border px-4 py-3 transition-colors focus-within:border-[var(--brand-primary)]/40 theme-border"
                style={{ backgroundColor: "color-mix(in srgb, var(--surface-1) 92%, var(--surface-3))" }}>
                <Mail className="theme-text-muted h-4 w-4" />
                <input
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  type="text"
                  autoComplete="username"
                  placeholder="name@example.com"
                  className="theme-text-primary w-full bg-transparent text-sm outline-none placeholder:text-slate-500"
                  required
                />
              </div>
            </label>

            <label className="block space-y-2">
              <span className="theme-text-secondary text-sm font-medium">Password</span>
              <div className="flex items-center gap-3 rounded-2xl border px-4 py-3 transition-colors focus-within:border-[var(--brand-primary)]/40 theme-border"
                style={{ backgroundColor: "color-mix(in srgb, var(--surface-1) 92%, var(--surface-3))" }}>
                <Lock className="theme-text-muted h-4 w-4" />
                <input
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className="theme-text-primary w-full bg-transparent text-sm outline-none placeholder:text-slate-500"
                  required
                />
              </div>
            </label>

            {errorMessage ? (
              <div className="rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm theme-text-primary">
                {errorMessage}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--brand-primary)] px-6 py-3.5 font-semibold text-[#0F172A] transition-colors hover:bg-[#00B8E6] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
              Sign in
            </button>
          </form>

          <div className={googleDetails ? "hidden" : "theme-text-muted my-6 flex items-center gap-3 text-xs"}>
            <span className="h-px flex-1 border-t theme-border" />
            or
            <span className="h-px flex-1 border-t theme-border" />
          </div>
          <GoogleSignIn onDetails={setGoogleDetails} />

          <div className="mt-6">
            <Link
              href="/auth/register"
              className="theme-text-primary block rounded-full border px-5 py-3 text-center text-sm font-semibold transition-colors theme-border hover:bg-white/10"
              style={{ backgroundColor: "color-mix(in srgb, var(--surface-1) 92%, var(--surface-3))" }}
            >
              Create an account
            </Link>
          </div>

          <p className="theme-text-secondary mt-6 text-center text-sm">
            <Link href="/forgot-password" className="underline">Forgot your password?</Link>
          </p>
        </section>
      </div>
    </main>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={null}>
      <SignInPageContent />
    </Suspense>
  );
}
