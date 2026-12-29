"use client";

import { useCallback, useMemo } from "react";
import { useAuth as useSession, type User } from "@/contexts/AuthContext";
import {
  loginRequest,
  startSignupRequest,
  verifySignupRequest,
  type AuthSession,
  type AuthUser,
  type LoginPayload,
  type SignupVerifyPayload,
} from "@/lib/sportynix-auth";

/** The website pages' view of the one login kept in AuthContext. */
export function useAuth() {
  const { user, token, isLoading, isAuthenticated, login, logout } = useSession();

  const save = useCallback(async (session: AuthSession) => {
    await login(session.tokens.access, session.tokens.refresh, session.user as unknown as User);
    return session;
  }, [login]);

  const signIn = useCallback(async (payload: LoginPayload) => save(await loginRequest(payload)), [save]);
  const verifySignUp = useCallback(async (payload: SignupVerifyPayload) => save(await verifySignupRequest(payload)), [save]);

  return useMemo(() => ({
    user: user as AuthUser | null,
    accessToken: token,
    isReady: !isLoading,
    isAuthenticated,
    signIn,
    startSignUp: startSignupRequest,
    verifySignUp,
    signOut: logout,
  }), [user, token, isLoading, isAuthenticated, signIn, verifySignUp, logout]);
}
