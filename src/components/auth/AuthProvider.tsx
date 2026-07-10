"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  AUTH_STORAGE_KEYS,
  AuthSession,
  AuthUser,
  fetchCurrentUser,
  loginRequest,
  refreshTokenRequest,
  SignupStartPayload,
  SignupStartResponse,
  SignupVerifyPayload,
  startSignupRequest,
  verifySignupRequest,
} from "@/lib/sportynix-auth";

interface AuthContextValue {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  isReady: boolean;
  isAuthenticated: boolean;
  signIn: (payload: { usernameOrEmail: string; password: string }) => Promise<AuthSession>;
  startSignUp: (payload: SignupStartPayload) => Promise<SignupStartResponse>;
  verifySignUp: (payload: SignupVerifyPayload) => Promise<AuthSession>;
  reloadProfile: () => Promise<AuthUser | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function readStoredValue(key: string) {
  if (typeof window === "undefined") {
    return null;
  }

  return window.localStorage.getItem(key);
}

async function persistSession(session: AuthSession) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(AUTH_STORAGE_KEYS.accessToken, session.tokens.access);
  window.localStorage.setItem(AUTH_STORAGE_KEYS.refreshToken, session.tokens.refresh);
  window.localStorage.setItem(AUTH_STORAGE_KEYS.user, JSON.stringify(session.user));
}

async function clearSessionStorage() {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.removeItem(AUTH_STORAGE_KEYS.accessToken);
  window.localStorage.removeItem(AUTH_STORAGE_KEYS.refreshToken);
  window.localStorage.removeItem(AUTH_STORAGE_KEYS.user);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);

  const setSession = useCallback(async (session: AuthSession) => {
    setUser(session.user);
    setAccessToken(session.tokens.access);
    setRefreshToken(session.tokens.refresh);
    await persistSession(session);
  }, []);

  const signIn = useCallback(async (payload: { usernameOrEmail: string; password: string }) => {
    const session = await loginRequest(payload);
    await setSession(session);
    return session;
  }, [setSession]);

  const startSignUp = useCallback(async (payload: SignupStartPayload) => {
    return startSignupRequest(payload);
  }, []);

  const verifySignUp = useCallback(async (payload: SignupVerifyPayload) => {
    const session = await verifySignupRequest(payload);
    await setSession(session);
    return session;
  }, [setSession]);

  const reloadProfile = useCallback(async () => {
    if (!accessToken) {
      return null;
    }

    const profile = await fetchCurrentUser(accessToken);
    setUser(profile);

    if (typeof window !== "undefined") {
      window.localStorage.setItem(AUTH_STORAGE_KEYS.user, JSON.stringify(profile));
    }

    return profile;
  }, [accessToken]);

  const signOut = useCallback(async () => {
    setUser(null);
    setAccessToken(null);
    setRefreshToken(null);
    await clearSessionStorage();
  }, []);

  useEffect(() => {
    let cancelled = false;

    const restoreSession = async () => {
      const storedAccessToken = readStoredValue(AUTH_STORAGE_KEYS.accessToken);
      const storedRefreshToken = readStoredValue(AUTH_STORAGE_KEYS.refreshToken);
      const storedUser = readStoredValue(AUTH_STORAGE_KEYS.user);

      if (!storedAccessToken || !storedRefreshToken || !storedUser) {
        setIsReady(true);
        return;
      }

      try {
        const profile = await fetchCurrentUser(storedAccessToken);
        if (cancelled) {
          return;
        }

        setUser(profile);
        setAccessToken(storedAccessToken);
        setRefreshToken(storedRefreshToken);
        await persistSession({
          user: profile,
          tokens: {
            access: storedAccessToken,
            refresh: storedRefreshToken,
          },
        });
      } catch {
        try {
          const refreshed = await refreshTokenRequest(storedRefreshToken);
          const profile = await fetchCurrentUser(refreshed.access);

          if (cancelled) {
            return;
          }

          setUser(profile);
          setAccessToken(refreshed.access);
          setRefreshToken(storedRefreshToken);
          await persistSession({
            user: profile,
            tokens: {
              access: refreshed.access,
              refresh: storedRefreshToken,
            },
          });
        } catch {
          await clearSessionStorage();
          if (!cancelled) {
            setUser(null);
            setAccessToken(null);
            setRefreshToken(null);
          }
        }
      } finally {
        if (!cancelled) {
          setIsReady(true);
        }
      }
    };

    restoreSession();

    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    user,
    accessToken,
    refreshToken,
    isReady,
    isAuthenticated: Boolean(user && accessToken),
    signIn,
    startSignUp,
    verifySignUp,
    reloadProfile,
    signOut,
  }), [user, accessToken, refreshToken, isReady, signIn, startSignUp, verifySignUp, reloadProfile, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}