"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { 
  Mail, Key, Lock, Eye, EyeOff, ArrowLeft, 
  AlertCircle, ShieldCheck, CheckCircle2 
} from "lucide-react";
import { baseUrl } from "@/lib/config";

type ResetStep = "email" | "otp" | "reset" | "success";

export default function ForgotPasswordPage() {
  const router = useRouter();

  // Navigation states
  const [step, setStep] = useState<ResetStep>("email");

  // Inputs
  const [email, setEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // UI States
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);

  // Focus states
  const [focusedField, setFocusedField] = useState<string | null>(null);

  // Password requirements
  const [pwLength, setPwLength] = useState(false);
  const [pwUpper, setPwUpper] = useState(false);
  const [pwLower, setPwLower] = useState(false);
  const [pwNumber, setPwNumber] = useState(false);

  useEffect(() => {
    setPwLength(newPassword.length >= 8);
    setPwUpper(/[A-Z]/.test(newPassword));
    setPwLower(/[a-z]/.test(newPassword));
    setPwNumber(/\d/.test(newPassword));
  }, [newPassword]);

  useEffect(() => {
    if (step !== "otp") return;
    if (countdown === 0) {
      setCanResend(true);
      return;
    }
    const timer = setTimeout(() => {
      setCountdown(prev => prev - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [countdown, step]);

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
      setError("Please enter a valid email address");
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(`${baseUrl}/api/auth/forgot-password/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to send reset code. Please check the email address.");
      }

      setSuccessMsg("Reset code sent to your email!");
      setStep("otp");
      setCountdown(60);
      setCanResend(false);
    } catch (err: any) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (otpCode.length !== 6 || !/^\d+$/.test(otpCode)) {
      setError("Please enter a valid 6-digit code");
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(`${baseUrl}/api/auth/verify-password-reset-otp/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp_code: otpCode.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Invalid reset code. Please try again.");
      }

      setStep("reset");
    } catch (err: any) {
      setError(err.message || "Verification failed.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (!canResend) return;
    setError(null);
    setSuccessMsg(null);
    setIsLoading(true);

    try {
      const response = await fetch(`${baseUrl}/api/auth/forgot-password/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to resend code.");
      }

      setSuccessMsg("A new code was sent to your email!");
      setCountdown(60);
      setCanResend(false);
    } catch (err: any) {
      setError(err.message || "Failed to resend code.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!newPassword.trim() || !confirmPassword.trim()) {
      setError("All fields are required");
      return;
    }
    if (!pwLength || !pwUpper || !pwLower || !pwNumber) {
      setError("Password does not meet the requirements");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(`${baseUrl}/api/auth/reset-password/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp_code: otpCode.trim(),
          new_password: newPassword,
          confirm_password: confirmPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to reset password.");
      }

      setStep("success");
    } catch (err: any) {
      setError(err.message || "Failed to reset password.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-page-wrapper">
      <div className="auth-card animate-fade-in-up">
        
        {/* Step: EMAIL */}
        {step === "email" && (
          <div className="step-content animate-fade-in">
            <div className="auth-header">
              <div className="icon-badge bg-green">
                <Lock size={30} />
              </div>
              <h2>Forgot Password</h2>
              <p>Enter your email to receive a password reset code</p>
            </div>

            {error && (
              <div className="auth-error-banner mt-sm">
                <AlertCircle size={18} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSendEmail} className="auth-form mt-md">
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <div className={`input-icon-wrapper ${focusedField === "email" ? "focused" : ""}`}>
                  <Mail size={16} className="input-icon" />
                  <input
                    type="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onFocus={() => setFocusedField("email")}
                    onBlur={() => setFocusedField(null)}
                    required
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={isLoading}>
                {isLoading ? <div className="spinner spinner-sm"></div> : "Send Reset Code"}
              </button>
            </form>

            <div className="auth-footer mt-lg">
              <Link href="/auth/sign-in" className="back-link-btn">
                <ArrowLeft size={16} />
                <span>Back to Sign In</span>
              </Link>
            </div>
          </div>
        )}

        {/* Step: OTP */}
        {step === "otp" && (
          <div className="step-content animate-fade-in">
            <div className="auth-header">
              <div className="icon-badge bg-green">
                <Key size={30} />
              </div>
              <h2>Enter Code</h2>
              <p>We sent a 6-digit verification code to</p>
              <span className="email-accent">{email}</span>
            </div>

            {error && (
              <div className="auth-error-banner mt-sm">
                <AlertCircle size={18} />
                <span>{error}</span>
              </div>
            )}

            {successMsg && (
              <div className="auth-success-banner mt-sm">
                <span>{successMsg}</span>
              </div>
            )}

            <form onSubmit={handleVerifyOtp} className="auth-form mt-md">
              <div className="form-group">
                <label className="form-label">Reset Code</label>
                <div className={`input-icon-wrapper ${focusedField === "otp" ? "focused" : ""}`}>
                  <Key size={16} className="input-icon" />
                  <input
                    type="text"
                    pattern="[0-9]*"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="Enter 6-digit code"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    onFocus={() => setFocusedField("otp")}
                    onBlur={() => setFocusedField(null)}
                    required
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={isLoading || otpCode.length !== 6}>
                {isLoading ? <div className="spinner spinner-sm"></div> : "Verify Code"}
              </button>
            </form>

            <div className="resend-wrapper mt-md">
              <p>Didn&apos;t receive the code?</p>
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={!canResend || isLoading}
                className={`resend-action-btn ${canResend ? "active" : ""}`}
              >
                {canResend ? "Resend Code" : `Resend in ${countdown}s`}
              </button>
            </div>

            <div className="auth-footer mt-lg">
              <button type="button" onClick={() => setStep("email")} className="back-link-btn">
                <ArrowLeft size={16} />
                <span>Change Email</span>
              </button>
            </div>
          </div>
        )}

        {/* Step: RESET */}
        {step === "reset" && (
          <div className="step-content animate-fade-in">
            <div className="auth-header">
              <div className="icon-badge bg-green">
                <Lock size={30} />
              </div>
              <h2>New Password</h2>
              <p>Create a strong password for your account</p>
            </div>

            {error && (
              <div className="auth-error-banner mt-sm">
                <AlertCircle size={18} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleResetPassword} className="auth-form mt-md">
              <div className="form-group">
                <label className="form-label">New Password</label>
                <div className={`input-icon-wrapper ${focusedField === "newPassword" ? "focused" : ""}`}>
                  <Lock size={16} className="input-icon" />
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter new password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    onFocus={() => setFocusedField("newPassword")}
                    onBlur={() => setFocusedField(null)}
                    required
                  />
                  <button type="button" className="eye-toggle-btn" onClick={() => setShowPassword(!showPassword)} tabIndex={-1}>
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Confirm Password</label>
                <div className={`input-icon-wrapper ${focusedField === "confirmPassword" ? "focused" : ""}`}>
                  <Lock size={16} className="input-icon" />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Repeat password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    onFocus={() => setFocusedField("confirmPassword")}
                    onBlur={() => setFocusedField(null)}
                    required
                  />
                  <button type="button" className="eye-toggle-btn" onClick={() => setShowConfirmPassword(!showConfirmPassword)} tabIndex={-1}>
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* Password strength checklist */}
              <div className="requirements-card">
                <div className={`req-item ${pwLength ? "done" : ""}`}>
                  <span className="bullet">•</span> At least 8 characters
                </div>
                <div className={`req-item ${pwUpper ? "done" : ""}`}>
                  <span className="bullet">•</span> One uppercase letter
                </div>
                <div className={`req-item ${pwLower ? "done" : ""}`}>
                  <span className="bullet">•</span> One lowercase letter
                </div>
                <div className={`req-item ${pwNumber ? "done" : ""}`}>
                  <span className="bullet">•</span> One number
                </div>
                <div className={`req-item ${newPassword === confirmPassword && confirmPassword.length > 0 ? "done" : ""}`}>
                  <span className="bullet">•</span> Passwords match
                </div>
              </div>

              <button type="submit" className="btn btn-primary btn-full btn-lg mt-sm" disabled={isLoading || !pwLength || !pwUpper || !pwLower || !pwNumber || newPassword !== confirmPassword}>
                {isLoading ? <div className="spinner spinner-sm"></div> : "Reset Password"}
              </button>
            </form>
          </div>
        )}

        {/* Step: SUCCESS */}
        {step === "success" && (
          <div className="step-content animate-fade-in text-center">
            <div className="auth-header">
              <div className="icon-badge bg-green success-badge animate-scale-in">
                <CheckCircle2 size={40} />
              </div>
              <h2>Password Reset!</h2>
              <p className="success-txt-p">
                Your password has been successfully reset. You can now log in with your new password.
              </p>
            </div>

            <Link href="/auth/sign-in" className="btn btn-primary btn-full btn-lg mt-lg">
              Go to Sign In
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
