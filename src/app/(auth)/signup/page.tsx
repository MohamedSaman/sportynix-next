"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { 
  User, Mail, Phone, Calendar, Lock, Eye, EyeOff, 
  ArrowRight, ArrowLeft, Check, AlertCircle, Sparkles 
} from "lucide-react";
import { baseUrl } from "@/lib/config";
import { INVALID_ID, isPlayerId } from "@/lib/client";

interface ValidationErrors {
  username?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  password?: string;
  confirmPassword?: string;
  referralCode?: string;
  boardId?: string;
  general?: string;
}

export default function SignUpPage() {
  const router = useRouter();

  // Form Fields
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [playsForBoard, setPlaysForBoard] = useState<"" | "yes" | "no">("");
  const [boardId, setBoardId] = useState("");
  const [agreeToTerms, setAgreeToTerms] = useState(false);

  // States
  const [currentStep, setCurrentStep] = useState<1 | 2>(1);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors>({});
  
  // Username check states
  const [usernameStatus, setUsernameStatus] = useState<"idle" | "checking" | "available" | "taken" | "invalid">("idle");
  const [usernameMessage, setUsernameMessage] = useState("");
  const usernameCheckTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Focus states
  const [focusedField, setFocusedField] = useState<string | null>(null);

  // Age validation
  const validateAge = (dobString: string): string | null => {
    const trimmed = dobString.trim();
    if (!trimmed) return "Date of birth is required";
    
    const dob = new Date(trimmed);
    if (isNaN(dob.getTime())) return "Please enter a valid date of birth";

    const today = new Date();
    if (dob > today) return "Date of birth cannot be in the future";

    let age = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
      age--;
    }

    if (age < 13) return "You must be at least 13 years old to sign up";
    return null;
  };

  // Check username availability
  const checkUsernameAvailability = async (rawUsername: string) => {
    const normalized = rawUsername.trim().toLowerCase();
    if (!normalized) {
      setUsernameStatus("idle");
      setUsernameMessage("");
      return;
    }

    if (!/^[a-z0-9_-]{4,30}$/.test(normalized)) {
      setUsernameStatus("invalid");
      setUsernameMessage("Username must be 4-30 characters (lowercase letters, numbers, - or _)");
      return;
    }

    setUsernameStatus("checking");
    setUsernameMessage("Checking availability...");

    try {
      const res = await fetch(`${baseUrl}/api/auth/username/check/?username=${encodeURIComponent(normalized)}`);
      const data = await res.json();
      
      if (data?.available) {
        setUsernameStatus("available");
        setUsernameMessage("Username is available");
      } else if (data?.reason === "taken") {
        setUsernameStatus("taken");
        setUsernameMessage("Username is already in use");
      } else {
        setUsernameStatus("invalid");
        setUsernameMessage(data?.message || "Invalid username format");
      }
    } catch {
      setUsernameStatus("idle");
      setUsernameMessage("Could not verify username right now");
    }
  };

  // Debounced username checking
  useEffect(() => {
    if (usernameCheckTimeout.current) clearTimeout(usernameCheckTimeout.current);
    if (!username.trim()) {
      setUsernameStatus("idle");
      setUsernameMessage("");
      return;
    }
    usernameCheckTimeout.current = setTimeout(() => {
      checkUsernameAvailability(username);
    }, 500);

    return () => {
      if (usernameCheckTimeout.current) clearTimeout(usernameCheckTimeout.current);
    };
  }, [username]);

  // Step 1 Validation
  const validateStep1 = (): boolean => {
    const newErrors: ValidationErrors = {};

    if (!firstName.trim()) newErrors.firstName = "First name is required";
    else if (firstName.trim().length < 2) newErrors.firstName = "Must be at least 2 characters";

    if (!lastName.trim()) newErrors.lastName = "Last name is required";
    else if (lastName.trim().length < 2) newErrors.lastName = "Must be at least 2 characters";

    if (!email.trim()) newErrors.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) newErrors.email = "Invalid email address";

    if (!phoneNumber.trim()) newErrors.phoneNumber = "Phone number is required";
    else if (!/^\+?[0-9]{8,20}$/.test(phoneNumber.trim())) newErrors.phoneNumber = "Invalid phone number";

    const dobError = validateAge(dateOfBirth);
    if (dobError) newErrors.dateOfBirth = dobError;

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Step 2 Validation
  const validateStep2 = (): boolean => {
    const newErrors: ValidationErrors = {};

    if (!username.trim()) newErrors.username = "Username is required";
    else if (usernameStatus === "taken") newErrors.username = "Username is taken";
    else if (usernameStatus === "invalid") newErrors.username = "Invalid username format";

    if (!password) newErrors.password = "Password is required";
    else if (password.length < 8) newErrors.password = "Password must be at least 8 characters";
    else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
      newErrors.password = "Must contain uppercase, lowercase, and numeric characters";
    }

    if (!confirmPassword) newErrors.confirmPassword = "Confirm password is required";
    else if (password !== confirmPassword) newErrors.confirmPassword = "Passwords do not match";

    if (!playsForBoard) newErrors.boardId = "Choose an answer to continue";
    else if (playsForBoard === "yes" && !isPlayerId(boardId.trim())) newErrors.boardId = INVALID_ID;

    if (!agreeToTerms) newErrors.general = "You must agree to the Terms & Conditions";

    setErrors(prev => ({ ...prev, ...newErrors }));
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = (e: React.MouseEvent) => {
    e.preventDefault();
    if (validateStep1()) {
      setCurrentStep(2);
    }
  };

  const handleBack = (e: React.MouseEvent) => {
    e.preventDefault();
    setCurrentStep(1);
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const step1Valid = validateStep1();
    const step2Valid = validateStep2();
    if (!step1Valid || !step2Valid) return;

    setIsLoading(true);

    try {
      const payload: any = {
        username: username.trim().toLowerCase(),
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        email: email.trim(),
        phone_number: phoneNumber.trim(),
        date_of_birth: dateOfBirth,
        password: password,
        terms_accepted: true,
      };

      if (referralCode.trim()) {
        payload.referral_code = referralCode.trim().toUpperCase();
      }

      if (playsForBoard === "yes") {
        payload.nic_or_board_id = boardId.trim();
      }

      const response = await fetch(`${baseUrl}/api/auth/signup/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        const errorMessages: string[] = [];
        if (data?.email?.[0]) errorMessages.push(`Email: ${data.email[0]}`);
        if (data?.username?.[0]) errorMessages.push(`Username: ${data.username[0]}`);
        if (data?.phone_number?.[0]) errorMessages.push(`Phone: ${data.phone_number[0]}`);
        if (data?.password?.[0]) errorMessages.push(`Password: ${data.password[0]}`);
        if (data?.date_of_birth?.[0]) errorMessages.push(`DOB: ${data.date_of_birth[0]}`);
        if (data?.nic_or_board_id?.[0]) errorMessages.push(`NIC or Board ID: ${data.nic_or_board_id[0]}`);
        if (data?.referral_code?.[0]) errorMessages.push(`Referral Code: ${data.referral_code[0]}`);
        if (data?.non_field_errors?.[0]) errorMessages.push(data.non_field_errors[0]);
        if (data?.detail) errorMessages.push(data.detail);

        throw new Error(errorMessages.join(" | ") || "Signup failed. Please try again.");
      }

      // Successful signup redirects to OTPVerification
      router.push(`/otp-verification?sessionId=${encodeURIComponent(data.session_id)}&phoneNumber=${encodeURIComponent(phoneNumber.trim())}&email=${encodeURIComponent(email.trim())}`);
    } catch (err: any) {
      setErrors({ general: err.message || "An error occurred during signup." });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-page-wrapper">
      <div className="auth-card animate-fade-in-up">
        {/* Brand Header */}
        <div className="auth-header">
          <Link href="/welcome" className="auth-logo">
            <span className="logo-icon">S</span>
            <span className="logo-text">Sportynix</span>
          </Link>
          <h2>Create Account</h2>
          <p>Step {currentStep} of 2 – {currentStep === 1 ? "Personal Info" : "Account Setup"}</p>
          
          {/* Progress Bar */}
          <div className="progress-track">
            <div className={`progress-bar step-${currentStep}`}></div>
          </div>
        </div>

        {/* General Error banner */}
        {errors.general && (
          <div className="auth-error-banner animate-fade-in">
            <AlertCircle size={18} />
            <span>{errors.general}</span>
          </div>
        )}

        <form onSubmit={handleCreateAccount} className="auth-form">
          {currentStep === 1 ? (
            /* ================== STEP 1 ================== */
            <div className="step-container animate-fade-in">
              <div className="name-row">
                <div className="form-group flex-1">
                  <label className="form-label">First Name</label>
                  <div className={`input-icon-wrapper ${focusedField === "firstName" ? "focused" : ""} ${errors.firstName ? "error" : ""}`}>
                    <User size={16} className="input-icon" />
                    <input
                      type="text"
                      placeholder="John"
                      value={firstName}
                      onChange={(e) => { setFirstName(e.target.value); setErrors(prev => ({ ...prev, firstName: undefined })); }}
                      onFocus={() => setFocusedField("firstName")}
                      onBlur={() => setFocusedField(null)}
                      required
                    />
                  </div>
                  {errors.firstName && <span className="form-error">{errors.firstName}</span>}
                </div>

                <div className="form-group flex-1">
                  <label className="form-label">Last Name</label>
                  <div className={`input-icon-wrapper ${focusedField === "lastName" ? "focused" : ""} ${errors.lastName ? "error" : ""}`}>
                    <User size={16} className="input-icon" />
                    <input
                      type="text"
                      placeholder="Doe"
                      value={lastName}
                      onChange={(e) => { setLastName(e.target.value); setErrors(prev => ({ ...prev, lastName: undefined })); }}
                      onFocus={() => setFocusedField("lastName")}
                      onBlur={() => setFocusedField(null)}
                      required
                    />
                  </div>
                  {errors.lastName && <span className="form-error">{errors.lastName}</span>}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Email Address</label>
                <div className={`input-icon-wrapper ${focusedField === "email" ? "focused" : ""} ${errors.email ? "error" : ""}`}>
                  <Mail size={16} className="input-icon" />
                  <input
                    type="email"
                    placeholder="john.doe@example.com"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); setErrors(prev => ({ ...prev, email: undefined })); }}
                    onFocus={() => setFocusedField("email")}
                    onBlur={() => setFocusedField(null)}
                    required
                  />
                </div>
                {errors.email && <span className="form-error">{errors.email}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">Phone Number (with Country Code e.g. +9477...)</label>
                <div className={`input-icon-wrapper ${focusedField === "phoneNumber" ? "focused" : ""} ${errors.phoneNumber ? "error" : ""}`}>
                  <Phone size={16} className="input-icon" />
                  <input
                    type="tel"
                    placeholder="+94771234567"
                    value={phoneNumber}
                    onChange={(e) => { setPhoneNumber(e.target.value); setErrors(prev => ({ ...prev, phoneNumber: undefined })); }}
                    onFocus={() => setFocusedField("phoneNumber")}
                    onBlur={() => setFocusedField(null)}
                    required
                  />
                </div>
                {errors.phoneNumber && <span className="form-error">{errors.phoneNumber}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">Date of Birth (Minimum age: 13)</label>
                <div className={`input-icon-wrapper ${focusedField === "dateOfBirth" ? "focused" : ""} ${errors.dateOfBirth ? "error" : ""}`}>
                  <Calendar size={16} className="input-icon" />
                  <input
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => { setDateOfBirth(e.target.value); setErrors(prev => ({ ...prev, dateOfBirth: undefined })); }}
                    onFocus={() => setFocusedField("dateOfBirth")}
                    onBlur={() => setFocusedField(null)}
                    required
                  />
                </div>
                {errors.dateOfBirth && <span className="form-error">{errors.dateOfBirth}</span>}
              </div>

              <button type="button" onClick={handleNext} className="btn btn-primary btn-full btn-lg next-btn mt-sm">
                <span>Continue</span>
                <ArrowRight size={18} />
              </button>
            </div>
          ) : (
            /* ================== STEP 2 ================== */
            <div className="step-container animate-fade-in">
              <div className="form-group">
                <label className="form-label">Choose Username</label>
                <div className={`input-icon-wrapper ${focusedField === "username" ? "focused" : ""} ${errors.username ? "error" : ""}`}>
                  <User size={16} className="input-icon" />
                  <input
                    type="text"
                    placeholder="johndoe123"
                    value={username}
                    onChange={(e) => { setUsername(e.target.value); setErrors(prev => ({ ...prev, username: undefined })); }}
                    onFocus={() => setFocusedField("username")}
                    onBlur={() => setFocusedField(null)}
                    required
                  />
                  {usernameStatus === "checking" && <div className="spinner spinner-sm absolute-right"></div>}
                  {usernameStatus === "available" && <Check size={18} className="success-icon absolute-right" />}
                </div>
                {usernameMessage && (
                  <span className={`username-hint ${usernameStatus === "available" ? "success" : usernameStatus === "checking" ? "info" : "error"}`}>
                    {usernameMessage}
                  </span>
                )}
                {errors.username && <span className="form-error">{errors.username}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">Password</label>
                <div className={`input-icon-wrapper ${focusedField === "password" ? "focused" : ""} ${errors.password ? "error" : ""}`}>
                  <Lock size={16} className="input-icon" />
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="At least 8 characters"
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); setErrors(prev => ({ ...prev, password: undefined })); }}
                    onFocus={() => setFocusedField("password")}
                    onBlur={() => setFocusedField(null)}
                    required
                  />
                  <button type="button" className="eye-toggle-btn" onClick={() => setShowPassword(!showPassword)} tabIndex={-1}>
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.password && <span className="form-error">{errors.password}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">Confirm Password</label>
                <div className={`input-icon-wrapper ${focusedField === "confirmPassword" ? "focused" : ""} ${errors.confirmPassword ? "error" : ""}`}>
                  <Lock size={16} className="input-icon" />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Repeat password"
                    value={confirmPassword}
                    onChange={(e) => { setConfirmPassword(e.target.value); setErrors(prev => ({ ...prev, confirmPassword: undefined })); }}
                    onFocus={() => setFocusedField("confirmPassword")}
                    onBlur={() => setFocusedField(null)}
                    required
                  />
                  <button type="button" className="eye-toggle-btn" onClick={() => setShowConfirmPassword(!showConfirmPassword)} tabIndex={-1}>
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.confirmPassword && <span className="form-error">{errors.confirmPassword}</span>}
              </div>

              <div className="form-group">
                <label className="form-label flex-row-center-gap">
                  <Sparkles size={14} className="accent-color" />
                  <span>Referral Code (Optional)</span>
                </label>
                <div className={`input-icon-wrapper ${focusedField === "referralCode" ? "focused" : ""} ${errors.referralCode ? "error" : ""}`}>
                  <User size={16} className="input-icon" />
                  <input
                    type="text"
                    placeholder="Enter referral code"
                    value={referralCode}
                    onChange={(e) => { setReferralCode(e.target.value); setErrors(prev => ({ ...prev, referralCode: undefined })); }}
                    onFocus={() => setFocusedField("referralCode")}
                    onBlur={() => setFocusedField(null)}
                  />
                </div>
                {errors.referralCode && <span className="form-error">{errors.referralCode}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="playsForBoard">Do you play for a cricket board club?</label>
                <select
                  id="playsForBoard"
                  style={{ width: "100%" }}
                  value={playsForBoard}
                  onChange={(e) => { setPlaysForBoard(e.target.value as "" | "yes" | "no"); setErrors(prev => ({ ...prev, boardId: undefined })); }}
                >
                  <option value="">Choose</option>
                  <option value="yes">Yes</option>
                  <option value="no">No</option>
                </select>
                {playsForBoard === "yes" && (
                  <input
                    aria-label="NIC or Board ID"
                    style={{ width: "100%", marginTop: 10 }}
                    placeholder="NIC, or Board ID such as VAV-1001"
                    autoCapitalize="characters"
                    autoComplete="off"
                    maxLength={40}
                    value={boardId}
                    onChange={(e) => { setBoardId(e.target.value); setErrors(prev => ({ ...prev, boardId: undefined })); }}
                  />
                )}
                {errors.boardId && <span className="form-error">{errors.boardId}</span>}
              </div>

              {/* T&C Checkbox */}
              <div className="terms-checkbox-container">
                <input
                  id="terms"
                  type="checkbox"
                  checked={agreeToTerms}
                  onChange={(e) => { setAgreeToTerms(e.target.checked); setErrors(prev => ({ ...prev, general: undefined })); }}
                />
                <label htmlFor="terms">
                  I agree to the{" "}
                  <a href="https://sportynix.com/terms" target="_blank" rel="noopener noreferrer">Terms & Conditions</a>
                  {" "}and{" "}
                  <a href="https://sportynix.com/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</a>
                </label>
              </div>

              <div className="signup-actions mt-sm">
                <button type="button" onClick={handleBack} className="btn btn-secondary" disabled={isLoading}>
                  <ArrowLeft size={18} />
                  <span>Back</span>
                </button>
                <button type="submit" className="btn btn-primary flex-1" disabled={isLoading || usernameStatus === "checking"}>
                  {isLoading ? <div className="spinner spinner-sm"></div> : "Create Account"}
                </button>
              </div>
            </div>
          )}
        </form>

        <div className="auth-footer">
          <p>
            Already have an account?{" "}
            <Link href="/signin" className="signin-link">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
