"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { CheckCircle2, XCircle, AlertTriangle, MailX, Download } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export type VerifyStatus = "verified" | "invalid" | "unreachable" | "missing";

type Config = {
  iconBg: string;
  iconColor: string;
  Icon: typeof CheckCircle2;
  title: string;
  body: string;
  tone: "success" | "error";
};

const CONFIG: Record<VerifyStatus, Config> = {
  verified: {
    iconBg: "bg-[var(--brand-primary)]/15 ring-[var(--brand-primary)]/30",
    iconColor: "text-[var(--brand-primary)]",
    Icon: CheckCircle2,
    title: "Email verified",
    body: "Your Sportynix account is ready to go. Head back to the app to continue where you left off.",
    tone: "success",
  },
  invalid: {
    iconBg: "bg-red-500/10 ring-red-500/30",
    iconColor: "text-red-400",
    Icon: XCircle,
    title: "This link is invalid or expired",
    body: "Verification links can only be used once and expire after a short window. Request a fresh link from inside the Sportynix app.",
    tone: "error",
  },
  unreachable: {
    iconBg: "bg-amber-500/10 ring-amber-500/30",
    iconColor: "text-amber-400",
    Icon: AlertTriangle,
    title: "We could not reach the verification service",
    body: "Please try the link again in a moment. If the problem continues, request a new verification email from inside the app.",
    tone: "error",
  },
  missing: {
    iconBg: "bg-slate-500/10 ring-slate-500/30",
    iconColor: "text-slate-300",
    Icon: MailX,
    title: "No verification token",
    body: "Open the most recent verification email from Sportynix and tap the button inside to confirm your address.",
    tone: "error",
  },
};

export default function VerifyEmailResult({ status }: { status: VerifyStatus }) {
  const config = CONFIG[status];
  const Icon = config.Icon;

  return (
    <>
      <Navbar />
      <main className="bg-[#0F172A] pt-20 min-h-screen">
        <section className="py-16 lg:py-24">
          <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="rounded-3xl glass border border-white/10 p-8 sm:p-12 text-center"
            >
              <motion.div
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.1, type: "spring", stiffness: 220, damping: 18 }}
                className={`mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full ring-1 ${config.iconBg}`}
              >
                <Icon className={`h-10 w-10 ${config.iconColor}`} aria-hidden="true" />
              </motion.div>

              <h1 className="text-3xl sm:text-4xl font-bold text-white mb-3">
                {config.title}
              </h1>
              <p className="text-gray-400 text-base sm:text-lg leading-relaxed mb-8">
                {config.body}
              </p>

              {config.tone === "success" ? (
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                  <a
                    href="#download"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[var(--brand-primary)] text-[#0F172A] font-semibold text-sm transition-all hover:bg-[var(--brand-secondary)]"
                  >
                    <Download className="h-4 w-4" />
                    Open the App
                  </a>
                  <Link
                    href="/"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-white/15 text-white font-medium text-sm transition-colors hover:bg-white/5"
                  >
                    Back to Home
                  </Link>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                  <Link
                    href="/"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[var(--brand-primary)] text-[#0F172A] font-semibold text-sm transition-all hover:bg-[var(--brand-secondary)]"
                  >
                    Back to Home
                  </Link>
                  <Link
                    href="/contact"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-white/15 text-white font-medium text-sm transition-colors hover:bg-white/5"
                  >
                    Need Help?
                  </Link>
                </div>
              )}
            </motion.div>

            <p className="text-center text-xs text-gray-500 mt-6">
              Open Sportynix on your phone to request a new verification email if you need one.
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
