import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Account Access",
  description: "Sign in to Sportynix or create an account to unlock the dashboard, live events, and authenticated app features.",
  alternates: {
    canonical: "https://sportynix.com/auth",
  },
};

const benefits = [
  "Keep venues, teams, and league activity in one account.",
  "Stay signed in across dashboard tools and future web workflows.",
  "Move from the public website into the private Sportynix dashboard.",
];

export default function AuthHubPage() {
  return (
    <main className="min-h-screen bg-gradient-radial px-4 py-16 text-white">
      <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-6xl items-center">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-12">
          <section className="glass rounded-[2rem] border border-white/10 p-8 lg:p-12">
            <span className="inline-flex rounded-full border border-[var(--brand-primary)]/25 bg-[var(--brand-primary)]/10 px-4 py-1.5 text-sm font-semibold text-[var(--brand-primary)]">
              Account access
            </span>
            <h1 className="mt-6 text-4xl font-bold tracking-tight sm:text-5xl">
              One account for your Sportynix dashboard and live play.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-slate-300 sm:text-lg">
              Use the website to sign in, continue signup, or recover access before moving into the authenticated dashboard experience.
            </p>

            <div className="mt-8 flex flex-col gap-4 sm:flex-row">
              <Link
                href="/auth/sign-in"
                className="inline-flex items-center justify-center rounded-full bg-[var(--brand-primary)] px-6 py-3 font-semibold text-[#0F172A] transition-colors hover:bg-[#00B8E6]"
              >
                Sign in
              </Link>
              <Link
                href="/auth/register"
                className="inline-flex items-center justify-center rounded-full border border-white/15 bg-white/5 px-6 py-3 font-semibold text-white transition-colors hover:bg-white/10"
              >
                Create account
              </Link>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-3">
              {benefits.map((benefit) => (
                <div key={benefit} className="rounded-2xl border border-white/10 bg-black/20 p-4 text-sm leading-6 text-slate-300">
                  {benefit}
                </div>
              ))}
            </div>
          </section>

          <aside className="space-y-6">
            <div className="rounded-[2rem] border border-white/10 bg-[#0A0F1C]/90 p-6 shadow-2xl shadow-black/30 backdrop-blur">
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[var(--brand-primary)]">
                What happens next
              </p>
              <ul className="mt-5 space-y-3 text-sm leading-6 text-slate-300">
                <li>• Login restores your saved session across devices.</li>
                <li>• Signup uses the backend OTP flow already built for Sportynix.</li>
                <li>• Successful authentication sends users into the dashboard.</li>
              </ul>
            </div>

            <div className="rounded-[2rem] border border-white/10 bg-white/5 p-6">
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-slate-400">
                Need a shortcut?
              </p>
              <div className="mt-4 space-y-3">
                <Link href="/blog" className="block rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-slate-200 transition-colors hover:border-[var(--brand-primary)]/40 hover:text-white">
                  Read platform updates on the blog
                </Link>
                <Link href="/contact" className="block rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-slate-200 transition-colors hover:border-[var(--brand-primary)]/40 hover:text-white">
                  Contact support for login help
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
