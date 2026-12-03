"use client";

import React, { createContext, use, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { AuthSessionStatus, AuthUser } from "@/features/auth/types";

interface AuthState {
  authenticated: boolean;
  status: AuthSessionStatus | null;
  authMethod: "password" | "google" | null;
  user: AuthUser | null;
  googleEnabled: boolean;
  isDemoAvailable: boolean;
  loading: boolean;
}

interface AuthActions {
  refreshAuth: () => Promise<void>;
  lockVault: () => Promise<void>;
  logout: (allDevices?: boolean) => Promise<void>;
}

interface AuthContextValue {
  state: AuthState;
  actions: AuthActions;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const INITIAL_STATE: AuthState = {
  authenticated: false,
  status: null,
  authMethod: null,
  user: null,
  googleEnabled: false,
  isDemoAvailable: false,
  loading: true,
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<AuthState>(INITIAL_STATE);

  const loadMe = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as Omit<AuthState, "loading">;
      setState({
        authenticated: data.authenticated,
        status: data.status,
        authMethod: data.authMethod,
        user: data.user,
        googleEnabled: data.googleEnabled,
        isDemoAvailable: data.isDemoAvailable,
        loading: false,
      });
    } catch {
      setState((prev) => ({ ...prev, loading: false }));
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: Omit<AuthState, "loading"> | null) => {
        if (!active) return;
        if (data) {
          setState({
            authenticated: data.authenticated,
            status: data.status,
            authMethod: data.authMethod,
            user: data.user,
            googleEnabled: data.googleEnabled,
            isDemoAvailable: data.isDemoAvailable,
            loading: false,
          });
        } else {
          setState((prev) => ({ ...prev, loading: false }));
        }
      })
      .catch(() => {
        if (active) setState((prev) => ({ ...prev, loading: false }));
      });
    return () => {
      active = false;
    };
  }, []);

  const lockVault = useCallback(async () => {
    const res = await fetch("/api/auth/pin/lock", { method: "POST" });
    if (res.ok) {
      await loadMe();
      router.push("/unlock");
      router.refresh();
    }
  }, [loadMe, router]);

  const logout = useCallback(
    async (allDevices = false) => {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ all: allDevices }),
      });

      if (
        typeof navigator !== "undefined" &&
        "serviceWorker" in navigator &&
        navigator.serviceWorker.controller
      ) {
        navigator.serviceWorker.controller.postMessage({ type: "CLEAR_CACHES" });
      }

      setState((prev) => ({
        ...prev,
        authenticated: false,
        status: null,
        user: null,
      }));
      router.push("/login");
      router.refresh();
    },
    [router]
  );

  return (
    <AuthContext value={{ state, actions: { refreshAuth: loadMe, lockVault, logout } }}>
      {children}
    </AuthContext>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = use(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
