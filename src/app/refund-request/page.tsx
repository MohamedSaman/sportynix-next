"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Mail,
  ReceiptText,
  ShieldAlert,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

type RefundFormState = {
  fullName: string;
  emailOrPhone: string;
  bookingReference: string;
  transactionReference: string;
  paymentAmount: string;
  reason: string;
  evidence: string;
};

const initialState: RefundFormState = {
  fullName: "",
  emailOrPhone: "",
  bookingReference: "",
  transactionReference: "",
  paymentAmount: "",
  reason: "",
  evidence: "",
};

export default function RefundRequestPage() {
  const [formData, setFormData] = useState<RefundFormState>(initialState);
  const [hasPrepared, setHasPrepared] = useState(false);

  const mailtoHref = useMemo(() => {
    const subject = `Refund Request - ${
      formData.bookingReference || "Booking Pending Reference"
    }`;

    const body = [
      "Refund Request Details",
      "",
      `Full name: ${formData.fullName || "-"}`,
      `Email or telephone number linked to the account: ${formData.emailOrPhone || "-"}`,
      `Booking reference: ${formData.bookingReference || "-"}`,
      `Payment or transaction reference: ${formData.transactionReference || "-"}`,
      `Payment amount: ${formData.paymentAmount || "-"}`,
      "",
      "Reason for request:",
      formData.reason || "-",
      "",
      "Relevant evidence or venue communication:",
      formData.evidence || "-",
      "",
      "I confirm that I have not included any PIN, password, one-time password, full card number, or card security code in this request.",
    ].join("\n");

    return `mailto:support@sportynix.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }, [formData]);

  const isComplete =
    formData.fullName.trim() &&
    formData.emailOrPhone.trim() &&
    formData.bookingReference.trim() &&
    formData.paymentAmount.trim() &&
    formData.reason.trim();

  const updateField = (field: keyof RefundFormState, value: string) => {
    setFormData((current) => ({ ...current, [field]: value }));
  };

  const handlePrepare = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isComplete) {
      return;
    }
    setHasPrepared(true);
  };

  return (
    <>
      <Navbar />
      <main className="theme-surface-3 theme-text-primary pt-20">
        <section className="relative overflow-hidden py-20 lg:py-24">
          <div className="absolute inset-0">
            <div className="absolute left-1/2 top-16 h-72 w-72 -translate-x-1/2 rounded-full bg-[var(--brand-primary)]/15 blur-[120px]" />
          </div>

          <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <span className="inline-flex items-center gap-2 rounded-full border border-[var(--brand-primary)]/25 bg-[var(--brand-primary)]/10 px-4 py-2 text-sm font-medium text-[var(--brand-primary)]">
                  <ReceiptText className="h-4 w-4" />
                  Refund Request
                </span>
                <h1 className="mt-6 text-4xl font-bold sm:text-5xl">
                  Submit a refund request from a dedicated public URL
                </h1>
                <p className="theme-text-secondary mt-5 max-w-2xl text-lg leading-relaxed">
                  Use this page to prepare the information Sportynix support needs
                  for a refund review. Once completed, the site opens a prefilled
                  refund email to <span className="text-white">support@sportynix.com</span>.
                </p>

                <div className="mt-8 grid gap-4 sm:grid-cols-2">
                  <div className="theme-border rounded-2xl border p-5" style={{ backgroundColor: "color-mix(in srgb, var(--surface-0) 88%, transparent)" }}>
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="h-5 w-5 text-[var(--brand-secondary)]" />
                      <p className="theme-text-primary font-semibold">Required details</p>
                    </div>
                    <p className="theme-text-secondary mt-3 text-sm leading-6">
                      Full name, account email or phone, booking reference, payment
                      amount, reason for the request, and relevant evidence.
                    </p>
                  </div>

                  <div className="theme-border rounded-2xl border p-5" style={{ backgroundColor: "color-mix(in srgb, var(--surface-0) 88%, transparent)" }}>
                    <div className="flex items-center gap-3">
                      <ShieldAlert className="h-5 w-5 text-[var(--brand-accent)]" />
                      <p className="theme-text-primary font-semibold">Do not include</p>
                    </div>
                    <p className="theme-text-secondary mt-3 text-sm leading-6">
                      PINs, passwords, one-time passwords, full card numbers, or
                      card security codes.
                    </p>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55 }}
                className="theme-border rounded-[28px] border p-6 shadow-2xl"
                style={{ backgroundColor: "color-mix(in srgb, var(--surface-2) 92%, transparent)" }}
              >
                <form onSubmit={handlePrepare} className="space-y-5">
                  <div>
                    <label className="theme-text-primary mb-2 block text-sm font-medium">
                      Full name
                    </label>
                    <input
                      type="text"
                      value={formData.fullName}
                      onChange={(e) => updateField("fullName", e.target.value)}
                      className="theme-text-primary w-full rounded-xl border px-4 py-3 placeholder-gray-500 outline-none transition-colors focus:border-[var(--brand-primary)] theme-border"
                      style={{ backgroundColor: "color-mix(in srgb, var(--surface-0) 88%, transparent)" }}
                      placeholder="Your full name"
                    />
                  </div>

                  <div>
                    <label className="theme-text-primary mb-2 block text-sm font-medium">
                      Account email or telephone number
                    </label>
                    <input
                      type="text"
                      value={formData.emailOrPhone}
                      onChange={(e) => updateField("emailOrPhone", e.target.value)}
                      className="theme-text-primary w-full rounded-xl border px-4 py-3 placeholder-gray-500 outline-none transition-colors focus:border-[var(--brand-primary)] theme-border"
                      style={{ backgroundColor: "color-mix(in srgb, var(--surface-0) 88%, transparent)" }}
                      placeholder="name@example.com or +94..."
                    />
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label className="theme-text-primary mb-2 block text-sm font-medium">
                        Booking reference
                      </label>
                      <input
                        type="text"
                        value={formData.bookingReference}
                        onChange={(e) =>
                          updateField("bookingReference", e.target.value)
                        }
                        className="theme-text-primary w-full rounded-xl border px-4 py-3 placeholder-gray-500 outline-none transition-colors focus:border-[var(--brand-primary)] theme-border"
                        style={{ backgroundColor: "color-mix(in srgb, var(--surface-0) 88%, transparent)" }}
                        placeholder="SPX-BOOK-12345"
                      />
                    </div>

                    <div>
                      <label className="theme-text-primary mb-2 block text-sm font-medium">
                        Payment or transaction reference
                      </label>
                      <input
                        type="text"
                        value={formData.transactionReference}
                        onChange={(e) =>
                          updateField("transactionReference", e.target.value)
                        }
                        className="theme-text-primary w-full rounded-xl border px-4 py-3 placeholder-gray-500 outline-none transition-colors focus:border-[var(--brand-primary)] theme-border"
                        style={{ backgroundColor: "color-mix(in srgb, var(--surface-0) 88%, transparent)" }}
                        placeholder="Optional if unavailable"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="theme-text-primary mb-2 block text-sm font-medium">
                      Payment amount
                    </label>
                    <input
                      type="text"
                      value={formData.paymentAmount}
                      onChange={(e) =>
                        updateField("paymentAmount", e.target.value)
                      }
                      className="theme-text-primary w-full rounded-xl border px-4 py-3 placeholder-gray-500 outline-none transition-colors focus:border-[var(--brand-primary)] theme-border"
                      style={{ backgroundColor: "color-mix(in srgb, var(--surface-0) 88%, transparent)" }}
                      placeholder="LKR 5,000"
                    />
                  </div>

                  <div>
                    <label className="theme-text-primary mb-2 block text-sm font-medium">
                      Reason for the request
                    </label>
                    <textarea
                      rows={4}
                      value={formData.reason}
                      onChange={(e) => updateField("reason", e.target.value)}
                      className="theme-text-primary w-full resize-none rounded-xl border px-4 py-3 placeholder-gray-500 outline-none transition-colors focus:border-[var(--brand-primary)] theme-border"
                      style={{ backgroundColor: "color-mix(in srgb, var(--surface-0) 88%, transparent)" }}
                      placeholder="Explain what happened and why you are requesting a refund."
                    />
                  </div>

                  <div>
                    <label className="theme-text-primary mb-2 block text-sm font-medium">
                      Relevant evidence or venue communication
                    </label>
                    <textarea
                      rows={4}
                      value={formData.evidence}
                      onChange={(e) => updateField("evidence", e.target.value)}
                      className="theme-text-primary w-full resize-none rounded-xl border px-4 py-3 placeholder-gray-500 outline-none transition-colors focus:border-[var(--brand-primary)] theme-border"
                      style={{ backgroundColor: "color-mix(in srgb, var(--surface-0) 88%, transparent)" }}
                      placeholder="Add any important details, screenshots available, or venue communication summary."
                    />
                  </div>

                  <div className="rounded-2xl border border-amber-400/20 bg-amber-400/10 p-4 text-sm text-amber-100">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0" />
                      <p>
                        This page prepares the request and opens your email client.
                        If you need a direct policy reference, use{" "}
                        <Link
                          href="/refund-policy"
                          className="text-white underline underline-offset-4"
                        >
                          /refund-policy
                        </Link>
                        .
                      </p>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--brand-primary)] px-6 py-4 font-semibold text-[#0F172A] transition-colors hover:bg-[#00B8E6]"
                  >
                    Prepare Refund Request
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>

                {hasPrepared ? (
                  <div className="mt-5 rounded-2xl border border-[var(--brand-secondary)]/20 bg-[var(--brand-secondary)]/10 p-5">
                    <div className="flex items-start gap-3">
                      <Mail className="mt-0.5 h-5 w-5 text-[var(--brand-secondary)]" />
                      <div>
                        <p className="theme-text-primary font-semibold">
                          Refund request ready
                        </p>
                        <p className="theme-text-secondary mt-2 text-sm leading-6">
                          Open a prefilled email and send it to Sportynix support.
                        </p>
                        <a
                          href={mailtoHref}
                          className="mt-4 inline-flex items-center gap-2 rounded-full border border-[var(--brand-secondary)]/30 px-5 py-3 text-sm font-semibold text-[var(--brand-secondary)] transition-colors hover:border-[var(--brand-secondary)] hover:bg-[var(--brand-secondary)]/10"
                        >
                          Open Refund Email
                          <ArrowRight className="h-4 w-4" />
                        </a>
                      </div>
                    </div>
                  </div>
                ) : null}
              </motion.div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
