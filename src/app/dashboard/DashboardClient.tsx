"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CalendarDays, LogOut, MapPinned, Radio, UserCircle2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useAuth } from "@/components/auth/AuthProvider";
import VenueDiscoverySection from "@/components/venues/VenueDiscoverySection";

const shortcuts = [
  { title: "Discover indoor complexes", href: "#dashboard-discovery", icon: MapPinned },
  { title: "Open booking history", href: "/bookings", icon: CalendarDays },
  { title: "Open live events", href: "/#live-events", icon: Radio },
  { title: "Read platform updates", href: "/blog", icon: ArrowRight },
];

export default function DashboardClient() {
  const router = useRouter();
  const { user, isReady, isAuthenticated, signOut } = useAuth();

  useEffect(() => {
    if (isReady && !isAuthenticated) {
      router.replace("/auth/sign-in");
    }
  }, [isReady, isAuthenticated, router]);

  if (!isReady || !isAuthenticated) {
    return null;
  }

  return (
    <>
      <Navbar />
      <main className="bg-[#0F172A] pt-20">
        <section className="relative overflow-hidden py-20 lg:py-28">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(34,168,86,0.2),transparent_32%),radial-gradient(circle_at_bottom_right,rgba(255,107,53,0.16),transparent_28%)]" />
          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
              <div className="rounded-[2rem] border border-white/10 bg-white/5 p-8 shadow-2xl shadow-black/20 backdrop-blur lg:p-10">
                <span className="inline-flex items-center gap-2 rounded-full border border-[var(--brand-primary)]/25 bg-[var(--brand-primary)]/10 px-4 py-1.5 text-sm font-semibold text-[var(--brand-primary)]">
                  <UserCircle2 className="h-4 w-4" />
                  Dashboard
                </span>
                <h1 className="mt-6 text-4xl font-bold tracking-tight text-white sm:text-5xl">
                  Welcome back{user?.first_name ? `, ${user.first_name}` : ""}.
                </h1>
                <p className="mt-5 max-w-2xl text-base leading-7 text-slate-300 sm:text-lg">
                  This is the signed-in entry point for Sportynix on the web. Use it to continue into venues, bookings, auctions, and the rest of the authenticated app workflows.
                </p>

                <div className="mt-8 grid gap-4 sm:grid-cols-3">
                  {[
                    { label: "Profile", value: user?.username || user?.email || "Connected" },
                    { label: "Points", value: String(user?.points ?? 0) },
                    { label: "Email", value: user?.email || "-" },
                  ].map((item) => (
                    <div key={item.label} className="rounded-2xl border border-white/10 bg-black/20 p-4">
                      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">{item.label}</p>
                      <p className="mt-3 text-lg font-semibold text-white">{item.value}</p>
                    </div>
                  ))}
                </div>
              </div>

              <aside className="space-y-6">
                <div className="rounded-[2rem] border border-white/10 bg-[#0A0F1C]/90 p-6 backdrop-blur">
                  <p className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-400">
                    Quick actions
                  </p>
                  <div className="mt-5 space-y-3">
                    {shortcuts.map((shortcut) => (
                      <Link
                        key={shortcut.title}
                        href={shortcut.href}
                        className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/20 px-4 py-4 text-sm text-slate-200 transition-colors hover:border-[var(--brand-primary)]/40 hover:text-white"
                      >
                        <span className="inline-flex items-center gap-3">
                          <shortcut.icon className="h-4 w-4 text-[var(--brand-primary)]" />
                          {shortcut.title}
                        </span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/10 bg-white/5 px-6 py-3.5 font-semibold text-white transition-colors hover:bg-white/10"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </aside>
            </div>
          </div>
        </section>

        <div id="dashboard-discovery">
          <VenueDiscoverySection
            eyebrow="Dashboard discovery"
            title="Indoor complexes and booking entry stay inside the dashboard."
            description="Search live Sportynix listings by venue, city, or district, then book directly from the browser with live slot updates."
            ctaHref="/dashboard"
            ctaLabel="Stay in dashboard"
          />
        </div>
      </main>
      <Footer />
    </>
  );
}
