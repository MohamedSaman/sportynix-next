/**
 * API utility layer — ported from mobile app's api.ts
 * Uses localStorage instead of AsyncStorage for web
 */

import { baseUrl } from "./config";

let isLoggedOut = false;
const pendingRequests: Map<string, AbortController> = new Map();
const DEFAULT_REQUEST_TIMEOUT_MS = 8000;

const fetchWithTimeout = async (
  url: string,
  options: RequestInit = {},
  timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS
): Promise<Response> => {
  const controller = new AbortController();
  let didTimeout = false;
  const timeoutId = setTimeout(() => {
    didTimeout = true;
    controller.abort();
  }, timeoutMs);

  if (options.signal) {
    if (options.signal.aborted) {
      controller.abort();
    } else {
      options.signal.addEventListener("abort", () => controller.abort(), {
        once: true,
      });
    }
  }

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } catch (error: unknown) {
    const err = error as Error;
    if (err?.name === "AbortError" && didTimeout) {
      const timeoutError = new Error("Request timeout") as Error & { name: string };
      timeoutError.name = "TimeoutError";
      throw timeoutError;
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
};

const isNetworkError = (error: unknown): boolean => {
  const err = error as Error;
  const msg = String(err?.message || "").toLowerCase();
  return (
    err?.name === "TypeError" ||
    err?.name === "TimeoutError" ||
    msg.includes("network request failed") ||
    msg.includes("network error") ||
    msg.includes("failed to fetch") ||
    msg.includes("timeout")
  );
};

/** Fired with the new access token after a refresh, or null when the session ended. */
export const SESSION_EVENT = "sportynix:session";
const announce = (token: string | null) => {
  window.dispatchEvent(new CustomEvent(SESSION_EVENT, { detail: token }));
};

const endSession = () => {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("userData");
  setLoggedOut(true);
  announce(null);
};

export const setLoggedOut = (value: boolean) => {
  isLoggedOut = value;
  if (value) {
    abortAllPending();
  }
};

export const abortAllPending = () => {
  pendingRequests.forEach((controller) => {
    try {
      controller.abort();
    } catch {
      // Ignore abort errors
    }
  });
  pendingRequests.clear();
};

const getAuthToken = (): string | null => {
  try {
    return localStorage.getItem("accessToken");
  } catch {
    console.error("Error getting auth token");
    return null;
  }
};

// Requests that fail together must share one refresh: the refresh token works once
let refreshing: Promise<string | null> | null = null;
const refreshAccessToken = (): Promise<string | null> => {
  if (!refreshing) {
    refreshing = requestNewToken().finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
};

const requestNewToken = async (): Promise<string | null> => {
  try {
    const refreshToken = localStorage.getItem("refreshToken");

    if (!refreshToken) {
      console.warn("No refresh token available");
      return null;
    }

    const response = await fetchWithTimeout(`${baseUrl}/api/token/refresh/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ refresh: refreshToken }),
    });

    if (!response.ok) {
      console.warn("Token refresh failed:", response.status);
      endSession();
      return null;
    }

    const data = await response.json();
    const newAccessToken = data.access;

    if (newAccessToken) {
      localStorage.setItem("accessToken", newAccessToken);
      // The server replaces the refresh token each time and rejects the old one
      if (data.refresh) localStorage.setItem("refreshToken", data.refresh);
      announce(newAccessToken);
      return newAccessToken;
    }

    return null;
  } catch (error: unknown) {
    console.error("Error refreshing token:", error);
    if (isNetworkError(error)) {
      throw error;
    }
    return null;
  }
};

export const fetchWithAuth = async (
  url: string,
  options: RequestInit = {},
  timeoutMs?: number
): Promise<Response> => {
  if (isLoggedOut) {
    console.warn("Attempted API call while logged out:", url);
    throw new Error("User is logged out");
  }

  const requestId = `${Date.now()}-${Math.random()}`;
  const controller = new AbortController();
  pendingRequests.set(requestId, controller);

  try {
    let token = getAuthToken();

    if (!token) {
      console.warn("No auth token available for request:", url);
      setLoggedOut(true);
      throw new Error("No authentication token");
    }

    // Don't set Content-Type for FormData
    const isFormData =
      options.body instanceof FormData ||
      (options.body &&
        typeof (options.body as any).append === "function");

    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
      ...(options.headers as Record<string, string>),
    };

    if (!isFormData) {
      headers["Content-Type"] = "application/json";
    }

    let response = await fetchWithTimeout(
      url,
      {
        ...options,
        headers,
        signal: controller.signal,
      },
      timeoutMs
    );

    // If 401, try refreshing
    if (response.status === 401) {
      let newToken: string | null = null;
      try {
        newToken = await refreshAccessToken();
      } catch (err) {
        console.warn("Token refresh encountered a network error", err);
        throw err;
      }

      if (newToken) {
        headers.Authorization = `Bearer ${newToken}`;

        response = await fetchWithTimeout(
          url,
          {
            ...options,
            headers,
            signal: controller.signal,
          },
          timeoutMs
        );

        if (response.status === 401) {
          endSession();
          throw new Error("Authentication failed");
        }
      } else {
        endSession();
        throw new Error("Authentication failed");
      }
    }

    return response;
  } catch (error: unknown) {
    const err = error as Error;
    if (err.name !== "AbortError" && err.name !== "TimeoutError") {
      console.error("fetchWithAuth error:", err?.message || err);
    }
    throw error;
  } finally {
    pendingRequests.delete(requestId);
  }
};

export const fetchWithRetry = async (
  url: string,
  options: RequestInit = {},
  timeoutMs: number = 15000,
  maxRetries: number = 3,
  retryDelayMs: number = 500
): Promise<Response> => {
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetchWithAuth(url, options, timeoutMs);
      if (response.ok || response.status !== 408) {
        return response;
      }
      lastError = new Error(`HTTP ${response.status}`);
      throw lastError;
    } catch (error: unknown) {
      lastError = error;
      const err = error as Error & { name?: string };
      const isRetryable =
        err?.name === "TimeoutError" || isNetworkError(error);

      if (!isRetryable || attempt === maxRetries) {
        throw error;
      }

      const delayMs = retryDelayMs * Math.pow(2, attempt - 1);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  throw lastError;
};

export { isNetworkError };
