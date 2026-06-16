"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, Lock, Eye, EyeOff, AlertTriangle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { baseUrl } from "@/lib/config";

export default function SignInPage() {
  const { login } = useAuth();
  const router = useRouter();
  
  const [usernameOrEmail, setUsernameOrEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!usernameOrEmail.trim()) {
      setError("Please enter your username or email");
      return;
    }
    if (!password.trim()) {
      setError("Please enter your password");
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(`${baseUrl}/api/auth/login/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username_or_email: usernameOrEmail.trim().toLowerCase(),
          password: password.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        const errorMessage =
          data?.detail ||
          data?.non_field_errors?.[0] ||
          data?.message ||
          data?.error ||
          "Login failed. Please check your credentials.";
        throw new Error(errorMessage);
      }

      const accessToken = data.tokens?.access || data.access;
      const refreshToken = data.tokens?.refresh || data.refresh;
      const userData = data.user || data;

      if (!accessToken || !refreshToken || !userData?.id) {
        throw new Error("Invalid response from server");
      }

      await login(accessToken, refreshToken, {
        id: userData.id,
        email: userData.email || "",
        first_name: userData.first_name || "",
        last_name: userData.last_name || "",
        username: userData.username || "",
        full_name: userData.full_name || `${userData.first_name || ""} ${userData.last_name || ""}`.trim(),
        date_of_birth: userData.date_of_birth || null,
        phone_number: userData.phone_number || "",
        profile_picture: userData.profile_picture || "",
        points: userData.points || 0,
      });

      router.replace("/dashboard");
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-page-wrapper">
      <div className="auth-card animate-fade-in-up">
        {/* Top Header */}
        <div className="auth-header">
          <Link href="/welcome" className="auth-logo">
            <span className="logo-icon">S</span>
            <span className="logo-text">Sportynix</span>
          </Link>
          <h2>Welcome Back</h2>
          <p>Sign in to your Sportynix account</p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="auth-error-banner animate-fade-in">
            <AlertTriangle size={18} />
            <span>{error}</span>
          </div>
        )}

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label className="form-label" htmlFor="usernameOrEmail">Username or Email</label>
            <div className={`input-icon-wrapper ${emailFocused ? "focused" : ""}`}>
              <Mail size={18} className="input-icon" />
              <input
                id="usernameOrEmail"
                type="text"
                placeholder="Enter email or username"
                value={usernameOrEmail}
                onChange={(e) => setUsernameOrEmail(e.target.value)}
                onFocus={() => setEmailFocused(true)}
                onBlur={() => setEmailFocused(false)}
                disabled={isLoading}
                autoCapitalize="none"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <div className="label-row">
              <label className="form-label" htmlFor="password">Password</label>
              <Link href="/forgot-password" className="forgot-password-link">
                Forgot Password?
              </Link>
            </div>
            <div className={`input-icon-wrapper ${passwordFocused ? "focused" : ""}`}>
              <Lock size={18} className="input-icon" />
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onFocus={() => setPasswordFocused(true)}
                onBlur={() => setPasswordFocused(false)}
                disabled={isLoading}
                required
              />
              <button
                type="button"
                className="eye-toggle-btn"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-full btn-lg auth-submit-btn" disabled={isLoading}>
            {isLoading ? <div className="spinner spinner-sm"></div> : "Sign In"}
          </button>
        </form>

        <div className="auth-footer">
          <p>
            Don&apos;t have an account?{" "}
            <Link href="/signup" className="signup-link">
              Sign Up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
