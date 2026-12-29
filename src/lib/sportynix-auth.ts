export interface AuthUser {
  id: number;
  username?: string | null;
  email: string;
  first_name?: string | null;
  last_name?: string | null;
  full_name?: string | null;
  phone_number?: string | null;
  profile_picture?: string | null;
  points?: number | null;
  is_email_verified?: boolean;
  must_verify_phone?: boolean;
  referral_code?: string | null;
  bio?: string | null;
  gender?: string | null;
  availability?: string | null;
  address?: string | null;
  is_public_profile?: boolean;
  is_show_contact?: boolean;
  allow_direct_team_add?: boolean;
  [key: string]: unknown;
}

export interface AuthTokens {
  access: string;
  refresh: string;
}

export interface AuthSession {
  user: AuthUser;
  tokens: AuthTokens;
  message?: string;
}

export interface LoginPayload {
  usernameOrEmail: string;
  password: string;
}

export interface SignupStartPayload {
  username: string;
  email: string;
  phoneNumber: string;
  password: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  referralCode?: string;
  termsAccepted: boolean;
  nicOrBoardId?: string;
}

export interface SignupStartResponse {
  message: string;
  next_step: string;
  session_id: number;
  phone_number: string;
  email: string;
  otp_expires_in_minutes: number;
  email_verification_sent?: boolean;
}

export interface SignupVerifyPayload {
  sessionId: number;
  otpCode: string;
}

export interface SignupResendPayload {
  sessionId: number;
}

export interface SignupResendResponse {
  message: string;
  session_id: number;
  otp_expires_in_minutes: number;
}

export interface ApiErrorResponse {
  error?: string;
  message?: string;
  detail?: string;
  [key: string]: unknown;
}

export const AUTH_STORAGE_KEYS = {
  accessToken: "sportynix.accessToken",
  refreshToken: "sportynix.refreshToken",
  user: "sportynix.user",
} as const;

export function getSportynixApiBaseUrl() {
  return (
    process.env.NEXT_PUBLIC_SPORTYNIX_API_URL?.replace(/\/$/, "") ??
    (process.env.NODE_ENV === "development"
      ? "http://127.0.0.1:8000"
      : "https://api.sportynix.com")
  );
}

async function readResponseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return { message: text };
  }
}

function getErrorMessage(body: unknown, fallback: string) {
  if (typeof body === "string" && body.trim()) {
    return body;
  }

  if (!body || typeof body !== "object") {
    return fallback;
  }

  const errorBody = body as ApiErrorResponse;
  const directMessage = errorBody.error || errorBody.message || errorBody.detail;
  if (typeof directMessage === "string" && directMessage.trim()) {
    return directMessage;
  }

  const formattedMessages = Object.entries(errorBody)
    .flatMap(([key, value]) => {
      if (typeof value === "string" && value.trim()) {
        return key === "non_field_errors"
          ? [value]
          : [`${key.replace(/_/g, " ")}: ${value}`];
      }

      if (Array.isArray(value)) {
        return value
          .map((item) => {
            if (typeof item !== "string" || !item.trim()) {
              return null;
            }

            return key === "non_field_errors"
              ? item
              : `${key.replace(/_/g, " ")}: ${item}`;
          })
          .filter((item): item is string => Boolean(item));
      }

      return [];
    })
    .filter(Boolean);

  return formattedMessages[0] || fallback;
}

async function requestJson<T>(path: string, init: RequestInit = {}) {
  let response: Response;

  try {
    response = await fetch(`${getSportynixApiBaseUrl()}${path}`, {
      ...init,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(init.headers || {}),
      },
      cache: "no-store",
    });
  } catch {
    throw new Error("Unable to reach Sportynix right now. Please try again.");
  }

  const body = await readResponseBody(response);

  if (!response.ok) {
    throw new Error(getErrorMessage(body, `Request failed (${response.status})`));
  }

  return body as T;
}

export async function loginRequest(payload: LoginPayload) {
  return requestJson<AuthSession>("/api/auth/login/", {
    method: "POST",
    body: JSON.stringify({
      username_or_email: payload.usernameOrEmail,
      password: payload.password,
    }),
  });
}

export async function startSignupRequest(payload: SignupStartPayload) {
  return requestJson<SignupStartResponse>("/api/auth/signup/", {
    method: "POST",
    body: JSON.stringify({
      username: payload.username,
      email: payload.email,
      phone_number: payload.phoneNumber,
      password: payload.password,
      first_name: payload.firstName,
      last_name: payload.lastName,
      date_of_birth: payload.dateOfBirth,
      referral_code: payload.referralCode || "",
      terms_accepted: payload.termsAccepted,
      nic_or_board_id: payload.nicOrBoardId,
    }),
  });
}

export async function verifySignupRequest(payload: SignupVerifyPayload) {
  return requestJson<AuthSession>("/api/auth/verify-signup/", {
    method: "POST",
    body: JSON.stringify({
      session_id: payload.sessionId,
      otp_code: payload.otpCode,
    }),
  });
}

export async function resendSignupOtpRequest(payload: SignupResendPayload) {
  return requestJson<SignupResendResponse>("/api/auth/resend-signup-otp/", {
    method: "POST",
    body: JSON.stringify({
      session_id: payload.sessionId,
    }),
  });
}

export async function refreshTokenRequest(refreshToken: string) {
  return requestJson<{ access: string }>("/api/token/refresh/", {
    method: "POST",
    body: JSON.stringify({ refresh: refreshToken }),
  });
}

export async function fetchCurrentUser(accessToken: string) {
  return requestJson<AuthUser>("/api/auth/profile/", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
}
