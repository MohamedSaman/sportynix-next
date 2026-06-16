"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ShieldCheck, ArrowLeft, RefreshCw, AlertCircle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { baseUrl } from "@/lib/config";

function OTPVerificationForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();

  const sessionId = searchParams.get("sessionId");
  const phoneNumber = searchParams.get("phoneNumber") || "";
  const email = searchParams.get("email") || "";

  const [otp, setOtp] = useState<string[]>(["", "", "", "", "", ""]);
  const [isLoading, setIsLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    startCountdown();
  }, []);

  const startCountdown = () => {
    setCanResend(false);
    setCountdown(60);
  };

  useEffect(() => {
    if (countdown === 0) {
      setCanResend(true);
      return;
    }
    const timer = setTimeout(() => {
      setCountdown(prev => prev - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleOtpChange = (value: string, index: number) => {
    if (!/^\d?$/.test(value)) return;
    
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    setError(null);

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit if all fields are filled
    if (newOtp.every(digit => digit !== "") && index === 5) {
      handleVerify(newOtp.join(""));
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async (otpValue?: string) => {
    const code = otpValue || otp.join("");
    if (code.length !== 6) {
      setError("Please enter the 6-digit code");
      return;
    }

    if (!sessionId) {
      setError("Session expired. Please sign up again.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const response = await fetch(`${baseUrl}/api/auth/verify-signup/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: Number(sessionId),
          otp_code: code,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        let errorMessage = "Verification failed. Please try again.";
        if (data.error) errorMessage = data.error;
        else if (data.detail) errorMessage = data.detail;
        else if (data.otp_code?.[0]) errorMessage = data.otp_code[0];
        throw new Error(errorMessage);
      }

      const user = data.user || data;
      const accessToken = data.tokens?.access || data.access;
      const refreshToken = data.tokens?.refresh || data.refresh;

      if (!accessToken || !refreshToken || !user?.id) {
        throw new Error("Invalid response: missing tokens or user data");
      }

      await login(accessToken, refreshToken, {
        id: user.id,
        email: user.email || "",
        first_name: user.first_name || "",
        last_name: user.last_name || "",
        username: user.username || "",
        full_name: user.full_name || `${user.first_name || ""} ${user.last_name || ""}`.trim(),
        date_of_birth: user.date_of_birth || null,
        phone_number: user.phone_number || "",
        profile_picture: user.profile_picture || "",
        points: user.points || 0,
      });

      setSuccessMessage("Account verified successfully! Redirecting...");
      setTimeout(() => {
        router.replace("/dashboard");
      }, 1000);
    } catch (err: any) {
      setError(err.message || "OTP verification failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (!canResend || !sessionId) return;

    setResendLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const response = await fetch(`${baseUrl}/api/auth/resend-signup-otp/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: Number(sessionId) }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to resend OTP");
      }

      setSuccessMessage("A new code has been sent to your phone.");
      setOtp(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
      startCountdown();
    } catch (err: any) {
      setError(err.message || "Failed to resend code. Please try again.");
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <div className="auth-page-wrapper">
      <div className="auth-card animate-fade-in-up">
        {/* Top Header */}
        <div className="auth-header">
          <div className="icon-badge bg-green">
            <ShieldCheck size={32} />
          </div>
          <h2>Verify Phone Number</h2>
          <p className="subtitle-p">
            We sent a 6-digit verification code to
          </p>
          <span className="phone-accent">{phoneNumber || "your phone"}</span>
        </div>

        {/* Banners */}
        {error && (
          <div className="auth-error-banner animate-fade-in">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {successMessage && (
          <div className="auth-success-banner animate-fade-in">
            <span>{successMessage}</span>
          </div>
        )}

        {/* Inputs */}
        <div className="otp-inputs-row">
          {otp.map((digit, index) => (
            <input
              key={index}
              ref={el => { inputRefs.current[index] = el; }}
              type="text"
              pattern="[0-9]*"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleOtpChange(e.target.value, index)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              disabled={isLoading}
              className={digit ? "filled" : ""}
            />
          ))}
        </div>

        {/* Submit */}
        <button
          type="button"
          onClick={() => handleVerify()}
          className="btn btn-primary btn-full btn-lg mt-md"
          disabled={isLoading || otp.some(d => !d)}
        >
          {isLoading ? <div className="spinner spinner-sm"></div> : "Verify Code"}
        </button>

        {/* Resend Actions */}
        <div className="resend-wrapper">
          <p>Didn&apos;t receive the code?</p>
          <button
            type="button"
            onClick={handleResend}
            disabled={!canResend || resendLoading}
            className={`resend-action-btn ${canResend ? "active" : ""}`}
          >
            {resendLoading ? (
              <RefreshCw size={14} className="spinner-sm icon-spin" />
            ) : canResend ? (
              "Resend Code"
            ) : (
              `Resend in ${countdown}s`
            )}
          </button>
        </div>

        {/* Back Link */}
        <div className="auth-footer mt-xs">
          <Link href="/signup" className="back-link-btn">
            <ArrowLeft size={16} />
            <span>Back to Sign Up</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function OTPVerificationPage() {
  return (
    <Suspense fallback={
      <div className="auth-loading-screen">
        <div className="spinner spinner-lg"></div>
      </div>
    }>
      <OTPVerificationForm />
    </Suspense>
  );
}
