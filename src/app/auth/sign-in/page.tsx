"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Loader2, Lock, Mail, ShieldCheck, Sparkles } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";

function SignInPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { signIn, isReady, isAuthenticated } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const nextPath = (() => {
    const requested = searchParams.get("next");
    return requested && requested.startsWith("/") ? requested : "/dashboard";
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
    <main className="min-h-screen bg-gradient-radial px-4 py-10 text-white sm:px-6 lg:px-8">
      <div className="mx-auto grid min-h-[calc(100vh-5rem)] max-w-7xl gap-8 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
        <section className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[#0A0F1C]/90 p-8 shadow-2xl shadow-black/30 backdrop-blur lg:p-12">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(34,168,86,0.18),transparent_30%),radial-gradient(circle_at_bottom_left,rgba(255,107,53,0.16),transparent_28%)]" />
          <div className="relative z-10">
            <span className="inline-flex items-center gap-2 rounded-full border border-[var(--brand-primary)]/25 bg-[var(--brand-primary)]/10 px-4 py-1.5 text-sm font-semibold text-[var(--brand-primary)]">
              <ShieldCheck className="h-4 w-4" />
              Secure login
            </span>
            <h1 className="mt-6 max-w-xl text-4xl font-bold tracking-tight sm:text-5xl">
              Sign in and keep your sports activity in one place.
            </h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-slate-300">
              Use the same Sportynix account across booking history, league tools, live match updates, and future permanent reservations.
            </p>

            <div className="mt-10 grid gap-4 sm:grid-cols-3">
              {[
                "JWT-backed sessions",
                "Phone and email aware accounts",
                "Dashboard access after sign-in",
              ].map((item) => (
                <div key={item} className="rounded-2xl border border-white/10 bg-black/20 p-4 text-sm leading-6 text-slate-300">
                  {item}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-2xl shadow-black/20 backdrop-blur sm:p-8 lg:p-10">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[var(--brand-primary)]">
                Welcome back
              </p>
              <h2 className="text-2xl font-bold text-white">Continue to your account</h2>
            </div>
          </div>

          <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-300">Email or username</span>
              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/20 px-4 py-3 transition-colors focus-within:border-[var(--brand-primary)]/40">
                <Mail className="h-4 w-4 text-slate-400" />
                <input
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  type="text"
                  autoComplete="username"
                  placeholder="name@example.com"
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
                  required
                />
              </div>
            </label>

            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-300">Password</span>
              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/20 px-4 py-3 transition-colors focus-within:border-[var(--brand-primary)]/40">
                <Lock className="h-4 w-4 text-slate-400" />
                <input
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
                  required
                />
              </div>
            </label>

            {errorMessage ? (
              <div className="rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">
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

          <div className="mt-6">
            <Link
              href="/auth/register"
              className="block rounded-full border border-white/10 bg-black/20 px-5 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              Create an account
            </Link>
          </div>

          <p className="mt-6 text-center text-sm text-slate-400">
            Forgot your password? This will be added in the next auth pass. For now, contact support or use the mobile app recovery flow.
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
