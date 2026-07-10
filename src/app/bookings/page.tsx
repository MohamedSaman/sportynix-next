import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Dashboard Access",
  description: "Sign in to Sportynix to continue into bookings, indoor complexes, auctions, and other app tools from your dashboard.",
  alternates: {
    canonical: "https://sportynix.com/bookings",
  },
};

export default function BookingsPage() {
  return (
    <>
      <Navbar />
      <main className="bg-[#0F172A] pt-20">
        <section className="relative overflow-hidden py-24 lg:py-32">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(34,168,86,0.22),transparent_32%),radial-gradient(circle_at_bottom_right,rgba(255,107,53,0.14),transparent_28%)]" />
          <div className="relative z-10 mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
            <span className="inline-flex rounded-full border border-[var(--brand-primary)]/25 bg-[var(--brand-primary)]/10 px-4 py-1.5 text-sm font-semibold text-[var(--brand-primary)]">
              Dashboard entry
            </span>
            <h1 className="mt-6 text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Bookings and indoor discovery now live inside the authenticated dashboard.
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-slate-300 sm:text-lg">
              The public website stays focused on brand, onboarding, and live event visibility. Sign in or create an account to access booking-related workflows.
            </p>

            <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
              <Link
                href="/auth/sign-in"
                className="inline-flex items-center justify-center rounded-full bg-[var(--brand-primary)] px-6 py-3 font-semibold text-[#0F172A] transition-colors hover:bg-[#00B8E6]"
              >
                Sign in
              </Link>
              <Link
                href="/auth/register"
                className="inline-flex items-center justify-center rounded-full border border-white/10 bg-white/5 px-6 py-3 font-semibold text-white transition-colors hover:bg-white/10"
              >
                Create account
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
