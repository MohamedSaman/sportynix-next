"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
  ReactNode,
} from "react";
import { setLoggedOut, abortAllPending, fetchWithAuth, SESSION_EVENT } from "@/lib/api";
import { baseUrl } from "@/lib/config";
import { errorText } from "@/lib/client";

interface CricketProfile {
  id?: number;
  primary_role?: string;
  batting_style?: string;
  bowling_style?: string;
  playing_position?: string;
  preferred_variant?: string;
}

export interface User {
  id: number;
  username?: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name?: string;
  date_of_birth?: string | null;
  phone_number?: string;
  bio?: string;
  profile_picture?: string;
  points?: number;
  address?: string;
  sports_preferences?: string[];
  availability?: string;
  is_public_profile?: boolean;
  is_show_contact?: boolean;
  allow_direct_team_add?: boolean;
  referral_code?: string;
  email_verified_at?: string | null;
  phone_verified_at?: string | null;
  is_email_verified?: boolean;
  must_verify_phone?: boolean;
  username_changes_used?: number;
  username_changes_remaining?: number;
  username_last_changed_at?: string | null;
  username_next_change_at?: string | null;
  username_change_cooldown_days_remaining?: number;
  can_change_username_now?: boolean;
  cricket_profile?: CricketProfile;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  unreadNotificationsCount: number;
  unreadMessagesCount: number;
  setUnreadNotificationsCount: (count: number) => void;
  setUnreadMessagesCount: (count: number) => void;
  login: (
    token: string,
    refreshToken: string,
    userData: User
  ) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<User>;
  checkAuth: () => Promise<boolean>;
  googleSignIn: (
    idToken: string,
    details?: { dateOfBirth: string; termsAccepted: boolean; nicOrBoardId?: string }
  ) => Promise<void>;
}

/** Google needs more details before it can finish making this account. */
export class GoogleDetailsNeeded extends Error {}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const fetchWithTimeout = async (
  url: string,
  options: RequestInit = {},
  timeoutMs = 8000
): Promise<Response> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (error: unknown) {
    const err = error as Error;
    if (err?.name === "AbortError") {
      const timeoutError = new Error("Request timeout") as Error & { name: string };
      timeoutError.name = "TimeoutError";
      throw timeoutError;
    }
    throw error;
  } finally {
    clearTimeout(timer);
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

export const AuthProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);
  const initRef = useRef(false);

  const clearAuthStorage = useCallback(() => {
    try {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      localStorage.removeItem("userData");
    } catch {
      console.error("Failed to clear auth storage");
    }
  }, []);

  const initializeAuth = useCallback(async () => {
    if (initRef.current) return;
    initRef.current = true;

    let storedToken: string | null = null;
    let storedRefreshToken: string | null = null;
    let storedUser: string | null = null;

    try {
      // Keep people signed in who logged in on the website before the web app joined it
      const old = ["accessToken", "refreshToken", "user"].map((key) => localStorage.getItem(`sportynix.${key}`));
      if (old.every(Boolean) && !localStorage.getItem("refreshToken")) {
        localStorage.setItem("accessToken", old[0]!);
        localStorage.setItem("refreshToken", old[1]!);
        localStorage.setItem("userData", old[2]!);
      }
      ["accessToken", "refreshToken", "user"].forEach((key) => localStorage.removeItem(`sportynix.${key}`));

      storedToken = localStorage.getItem("accessToken");
      storedRefreshToken = localStorage.getItem("refreshToken");
      storedUser = localStorage.getItem("userData");

      if (storedToken && storedRefreshToken && storedUser) {
        try {
          const response = await fetchWithTimeout(
            `${baseUrl}/api/token/verify/`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ token: storedToken }),
            }
          );

          if (response.ok) {
            setToken(storedToken);
            setUser(JSON.parse(storedUser));
            setIsAuthenticated(true);
            setLoggedOut(false);
          } else {
            // Try refresh
            const refreshResponse = await fetchWithTimeout(
              `${baseUrl}/api/token/refresh/`,
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ refresh: storedRefreshToken }),
              }
            );

            if (refreshResponse.ok) {
              const refreshData = await refreshResponse.json();
              localStorage.setItem("accessToken", refreshData.access);
              if (refreshData.refresh) localStorage.setItem("refreshToken", refreshData.refresh);
              setToken(refreshData.access);
              setUser(JSON.parse(storedUser));
              setIsAuthenticated(true);
              setLoggedOut(false);
            } else {
              clearAuthStorage();
              setLoggedOut(true);
            }
          }
        } catch (error: unknown) {
          if (isNetworkError(error)) {
            // Offline: restore cached session
            setToken(storedToken);
            setUser(JSON.parse(storedUser));
            setIsAuthenticated(true);
            setLoggedOut(false);
          } else {
            clearAuthStorage();
            setLoggedOut(true);
          }
        }
      } else {
        setLoggedOut(true);
      }
    } catch {
      clearAuthStorage();
      setLoggedOut(true);
    } finally {
      setIsLoading(false);
    }
  }, [clearAuthStorage]);

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  // A request elsewhere renewed the login or found that it has ended
  useEffect(() => {
    const onSession = (event: Event) => {
      const next = (event as CustomEvent<string | null>).detail;
      setToken(next);
      if (!next) {
        setUser(null);
        setIsAuthenticated(false);
      }
    };
    window.addEventListener(SESSION_EVENT, onSession);
    return () => window.removeEventListener(SESSION_EVENT, onSession);
  }, []);

  // Fetch unread counts
  const fetchUnreadCounts = useCallback(async () => {
    if (!token || !isAuthenticated) return;
    try {
      const response = await fetchWithAuth(
        `${baseUrl}/api/notifications/unread_counts/`
      );
      if (response.ok) {
        const data = await response.json();
        setUnreadNotificationsCount(data.notifications || 0);
        setUnreadMessagesCount(data.messages || 0);
      }
    } catch {
      // Silently fail
    }
  }, [token, isAuthenticated]);

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      fetchUnreadCounts();
    }
  }, [isLoading, isAuthenticated, fetchUnreadCounts]);

  const checkAuth = async (): Promise<boolean> => {
    if (!token) return false;
    try {
      const response = await fetch(`${baseUrl}/api/token/verify/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      return response.ok;
    } catch {
      return false;
    }
  };

  const refreshUser = async (): Promise<User> => {
    if (!token) throw new Error("Authentication required");
    try {
      const response = await fetch(`${baseUrl}/api/auth/profile/`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (response.status === 401) {
        const isValid = await checkAuth();
        if (!isValid) {
          await logout();
          throw new Error("Session expired. Please login again.");
        }
      }

      if (!response.ok) {
        throw new Error(`Failed to fetch profile: ${response.status}`);
      }

      const userData = await response.json();
      setUser(userData);
      localStorage.setItem("userData", JSON.stringify(userData));
      return userData;
    } catch (error) {
      console.error("Error refreshing user:", error);
      throw error;
    }
  };

  const login = useCallback(async (
    accessToken: string,
    refreshToken: string,
    userData: User
  ): Promise<void> => {
    try {
      setToken(accessToken);
      setUser(userData);
      setIsAuthenticated(true);
      setUnreadNotificationsCount(0);
      setUnreadMessagesCount(0);

      localStorage.setItem("accessToken", accessToken);
      localStorage.setItem("refreshToken", refreshToken);
      localStorage.setItem("userData", JSON.stringify(userData));

      setLoggedOut(false);
    } catch (error) {
      clearAuthStorage();
      setLoggedOut(true);
      throw error;
    }
  }, [clearAuthStorage]);

  const googleSignIn: AuthContextType["googleSignIn"] = useCallback(async (idToken, details) => {
    const response = await fetchWithTimeout(`${baseUrl}/api/booking/auth/google/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id_token: idToken,
        date_of_birth: details?.dateOfBirth,
        terms_accepted: details?.termsAccepted,
        nic_or_board_id: details?.nicOrBoardId,
      }),
    }, 20000);
    const data = await response.json().catch(() => null);

    if (!response.ok) {
      if (!details && (data?.requires_dob || data?.requires_terms_acceptance)) throw new GoogleDetailsNeeded();
      throw new Error(errorText(data, "Google sign-in failed. Please try again."));
    }
    if (!data?.access || !data?.refresh || !data?.user?.id) throw new Error("Google sign-in failed. Please try again.");

    // This answer has only part of the profile
    const profile = await fetchWithTimeout(`${baseUrl}/api/auth/profile/`, {
      headers: { Authorization: `Bearer ${data.access}` },
    }).then((res) => (res.ok ? res.json() : null)).catch(() => null);
    await login(data.access, data.refresh, profile || data.user);
  }, [login]);

  const logout = useCallback(async (): Promise<void> => {
    try {
      setLoggedOut(true);
      abortAllPending();

      setToken(null);
      setUser(null);
      setIsAuthenticated(false);
      setUnreadNotificationsCount(0);
      setUnreadMessagesCount(0);
      clearAuthStorage();
    } catch (error) {
      console.error("Logout error:", error);
      throw error;
    }
  }, [clearAuthStorage]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthenticated,
        unreadNotificationsCount,
        unreadMessagesCount,
        setUnreadNotificationsCount,
        setUnreadMessagesCount,
        login,
        logout,
        refreshUser,
        checkAuth,
        googleSignIn,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
