"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Loader2, Mail, Phone, UserCircle2 } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import BoardQuestion, { boardAnswerError, type BoardAnswer } from "@/components/auth/BoardQuestion";
import GoogleSignIn from "@/components/auth/GoogleSignIn";
import { resendSignupOtpRequest } from "@/lib/sportynix-auth";

export default function RegisterPage() {
  const router = useRouter();
  const { startSignUp, verifySignUp, isReady, isAuthenticated } = useAuth();
  const [step, setStep] = useState<"details" | "otp">("details");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResendingOtp, setIsResendingOtp] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<number | null>(null);

  const [formData, setFormData] = useState({
    username: "",
    email: "",
    phoneNumber: "",
    password: "",
    firstName: "",
    lastName: "",
    dateOfBirth: "",
    referralCode: "",
    termsAccepted: false,
  });
  const [otpCode, setOtpCode] = useState("");
  const [googleDetails, setGoogleDetails] = useState(false);
  const [board, setBoard] = useState<BoardAnswer>({ plays: "", id: "" });

  useEffect(() => {
    if (isReady && isAuthenticated) {
      router.replace("/dashboard");
    }
  }, [isReady, isAuthenticated, router]);

  const updateField = (field: keyof typeof formData, value: string | boolean) => {
    setFormData((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const handleStartSignup = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const boardProblem = boardAnswerError(board);
    if (boardProblem) {
      setErrorMessage(boardProblem);
      return;
    }
    setIsSubmitting(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const response = await startSignUp({
        username: formData.username.trim().toLowerCase(),
        email: formData.email.trim().toLowerCase(),
        phoneNumber: formData.phoneNumber.trim(),
        password: formData.password,
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        dateOfBirth: formData.dateOfBirth,
        referralCode: formData.referralCode.trim().toUpperCase(),
        termsAccepted: formData.termsAccepted,
        nicOrBoardId: board.plays === "yes" ? board.id.trim() : undefined,
      });

      setSessionId(response.session_id);
      setStatusMessage(`OTP sent to ${response.phone_number}. If your email is valid, a verification link was also sent.`);
      setStep("otp");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to start signup.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifySignup = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sessionId === null) {
      setErrorMessage("Signup session expired. Please start again.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      await verifySignUp({
        sessionId,
        otpCode: otpCode.trim(),
      });
      router.replace("/dashboard");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to verify the code.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (sessionId === null) {
      setErrorMessage("Signup session expired. Please start again.");
      return;
    }

    setIsResendingOtp(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const response = await resendSignupOtpRequest({ sessionId });
      setStatusMessage(`${response.message} A fresh code has been sent to your phone.`);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to resend the OTP.");
    } finally {
      setIsResendingOtp(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-radial px-4 py-4 theme-text-primary sm:px-6 sm:py-8 lg:px-8 lg:py-10">
      <div className="mx-auto grid min-h-[calc(100vh-2rem)] max-w-7xl gap-4 lg:min-h-[calc(100vh-5rem)] lg:grid-cols-[1.05fr_0.95fr] lg:items-start lg:gap-8">
        <section className="hidden lg:block order-2 rounded-[2rem] border p-6 shadow-2xl backdrop-blur sm:p-8 lg:order-1 lg:p-10 theme-border"
          style={{ backgroundColor: "color-mix(in srgb, var(--surface-2) 90%, transparent)" }}>
          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--brand-primary)]/25 bg-[var(--brand-primary)]/10 px-4 py-1.5 text-sm font-semibold text-[var(--brand-primary)]">
            <CheckCircle2 className="h-4 w-4" />
            Registration flow
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight sm:mt-6 sm:text-5xl">
            Create your Sportynix account on the web.
          </h1>
          <p className="theme-text-secondary mt-4 max-w-2xl text-sm leading-6 sm:mt-5 sm:text-base sm:leading-7">
            Create your account to manage bookings, follow league activity, and stay ready for upcoming matches and reservations.
          </p>

          <div className="mt-6 grid gap-3 sm:mt-8 sm:grid-cols-3 sm:gap-4">
            {[
              "Set up your account in a few quick steps",
              "Verify your details for a secure start",
              "Start using your dashboard right away",
            ].map((item) => (
              <div key={item} className="theme-text-secondary rounded-2xl border p-4 text-sm leading-6 theme-border"
                style={{ backgroundColor: "color-mix(in srgb, var(--surface-0) 88%, var(--surface-3))" }}>
                {item}
              </div>
            ))}
          </div>
        </section>

        <section className="order-1 rounded-[2rem] border p-5 shadow-2xl backdrop-blur sm:p-8 lg:order-2 lg:p-10 theme-border"
          style={{ backgroundColor: "color-mix(in srgb, var(--surface-0) 88%, transparent)" }}>
          {step === "details" ? (
            <form className={googleDetails ? "hidden" : "space-y-5"} onSubmit={handleStartSignup}>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-2">
                  <span className="text-sm font-medium text-slate-300">First name</span>
                  <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/20 px-4 py-3 focus-within:border-[var(--brand-primary)]/40">
                    <UserCircle2 className="h-4 w-4 text-slate-400" />
                    <input
                      value={formData.firstName}
                      onChange={(event) => updateField("firstName", event.target.value)}
                      className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
                      placeholder="First name"
                      required
                    />
                  </div>
                </label>

                <label className="block space-y-2">
                  <span className="text-sm font-medium text-slate-300">Last name</span>
                  <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/20 px-4 py-3 focus-within:border-[var(--brand-primary)]/40">
                    <UserCircle2 className="h-4 w-4 text-slate-400" />
                    <input
                      value={formData.lastName}
                      onChange={(event) => updateField("lastName", event.target.value)}
                      className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
                      placeholder="Last name"
                      required
                    />
                  </div>
                </label>
              </div>

              <label className="block space-y-2">
                <span className="text-sm font-medium text-slate-300">Username</span>
                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/20 px-4 py-3 focus-within:border-[var(--brand-primary)]/40">
                  <UserCircle2 className="h-4 w-4 text-slate-400" />
                    <input
                      value={formData.username}
                      onChange={(event) => updateField("username", event.target.value.toLowerCase())}
                      className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
                      placeholder="sporty_name"
                      required
                    />
                  </div>
                </label>
                <p className="text-xs text-slate-500">Use 4-30 lowercase letters, numbers, dashes, or underscores.</p>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-2">
                  <span className="text-sm font-medium text-slate-300">Email</span>
                  <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/20 px-4 py-3 focus-within:border-[var(--brand-primary)]/40">
                    <Mail className="h-4 w-4 text-slate-400" />
                    <input
                      value={formData.email}
                      onChange={(event) => updateField("email", event.target.value)}
                      type="email"
                      className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
                      placeholder="name@example.com"
                      required
                    />
                  </div>
                </label>

                <label className="block space-y-2">
                  <span className="text-sm font-medium text-slate-300">Phone number</span>
                  <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/20 px-4 py-3 focus-within:border-[var(--brand-primary)]/40">
                    <Phone className="h-4 w-4 text-slate-400" />
                    <input
                      value={formData.phoneNumber}
                      onChange={(event) => updateField("phoneNumber", event.target.value)}
                      className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
                      placeholder="+94..."
                      required
                    />
                  </div>
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-2">
                  <span className="text-sm font-medium text-slate-300">Password</span>
                  <input
                    value={formData.password}
                    onChange={(event) => updateField("password", event.target.value)}
                    type="password"
                    className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-[var(--brand-primary)]/40"
                    placeholder="At least 8 characters"
                    required
                  />
                </label>

                <label className="block space-y-2">
                  <span className="text-sm font-medium text-slate-300">Date of birth</span>
                  <input
                    value={formData.dateOfBirth}
                    onChange={(event) => updateField("dateOfBirth", event.target.value)}
                    type="date"
                    className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none focus:border-[var(--brand-primary)]/40"
                    required
                  />
                </label>
              </div>

              <label className="block space-y-2">
                <span className="text-sm font-medium text-slate-300">Referral code</span>
                <input
                  value={formData.referralCode}
                  onChange={(event) => updateField("referralCode", event.target.value)}
                  className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-[var(--brand-primary)]/40"
                  placeholder="Optional"
                />
              </label>

              <BoardQuestion value={board} onChange={setBoard} />

              <label className="flex items-start gap-3 rounded-2xl border border-white/10 bg-black/20 px-4 py-4 text-sm leading-6 text-slate-300">
                <input
                  checked={formData.termsAccepted}
                  onChange={(event) => updateField("termsAccepted", event.target.checked)}
                  type="checkbox"
                  className="mt-1 h-4 w-4 rounded border-white/20 bg-transparent text-[var(--brand-primary)] focus:ring-[var(--brand-primary)]"
                  required
                />
                <span>
                  I agree to the Sportynix terms and understand that signup will be verified by phone OTP and email link.
                </span>
              </label>

              {statusMessage ? (
                <div className="rounded-2xl border border-[var(--brand-primary)]/20 bg-[var(--brand-primary)]/10 px-4 py-3 text-sm theme-text-primary">
                  {statusMessage}
                </div>
              ) : null}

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
                Send verification code
              </button>
            </form>
          ) : (
            <form className="space-y-5" onSubmit={handleVerifySignup}>
              <div className="rounded-2xl border border-[var(--brand-primary)]/20 bg-[var(--brand-primary)]/10 px-4 py-4 text-sm theme-text-primary">
                We sent an OTP to the phone number you entered. Enter it here to finish creating your account.
              </div>

              {statusMessage ? (
                <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm theme-text-primary">
                  {statusMessage}
                </div>
              ) : null}

              <label className="block space-y-2">
                <span className="text-sm font-medium text-slate-300">OTP code</span>
                <input
                  value={otpCode}
                  onChange={(event) => setOtpCode(event.target.value)}
                  inputMode="numeric"
                  maxLength={6}
                  className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-center text-lg tracking-[0.4em] text-white outline-none placeholder:text-slate-500 focus:border-[var(--brand-primary)]/40"
                  placeholder="123456"
                  required
                />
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
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                Verify and create account
              </button>

              <button
                type="button"
                disabled={isResendingOtp}
                onClick={() => void handleResendOtp()}
                className="inline-flex w-full items-center justify-center rounded-full border border-white/10 bg-black/20 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isResendingOtp ? <Loader2 className="h-4 w-4 animate-spin" /> : "Resend OTP"}
              </button>

              <p className="text-center text-sm text-slate-400">
                Want to change details?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setStep("details");
                    setSessionId(null);
                    setOtpCode("");
                    setErrorMessage(null);
                    setStatusMessage(null);
                  }}
                  className="text-[var(--brand-primary)] hover:underline"
                >
                  Go back
                </button>
              </p>
            </form>
          )}

          {step === "details" ? (
            <>
          <div className={googleDetails ? "hidden" : "theme-text-muted my-6 flex items-center gap-3 text-xs"}>
            <span className="h-px flex-1 border-t theme-border" />
            or
            <span className="h-px flex-1 border-t theme-border" />
          </div>
          <GoogleSignIn onDetails={setGoogleDetails} />
            </>
          ) : null}

          <p className="mt-6 text-center text-sm text-slate-400">
            Already have an account?{' '}
            <Link href="/auth/sign-in" className="text-[var(--brand-primary)] hover:underline">
              Sign in instead
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
