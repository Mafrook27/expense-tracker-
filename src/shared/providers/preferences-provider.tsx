"use client";

import React, { createContext, use, useEffect, useState, useSyncExternalStore } from "react";
import { BRAND, type SupportedCurrency } from "@/shared/config/brand";
import type { NumberFormatMode } from "@/shared/lib/format";

export type Theme = "light" | "dark";

export interface PreferencesState {
  theme: Theme;
  currency: SupportedCurrency;
  numberMode: NumberFormatMode;
  privacyMode: boolean;
  sidebarCollapsed: boolean;
  refreshTick: number;
}

export interface PreferencesActions {
  toggleTheme: () => void;
  setCurrency: (currency: SupportedCurrency) => void;
  toggleNumberMode: () => void;
  togglePrivacyMode: () => void;
  toggleSidebarCollapsed: () => void;
  triggerRefresh: () => void;
}

export interface PreferencesContextValue {
  state: PreferencesState;
  actions: PreferencesActions;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);
const PREFS_EVENT = "outlay:preferences-change";

function subscribePrefs(callback: () => void) {
  window.addEventListener(PREFS_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(PREFS_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function readTheme(): Theme {
  if (typeof window === "undefined") return "light";
  return localStorage.getItem("outlay:theme") === "dark" ? "dark" : "light";
}

function readCurrency(): SupportedCurrency {
  if (typeof window === "undefined") return BRAND.defaultCurrency;
  const saved = localStorage.getItem("outlay:currency") as SupportedCurrency | null;
  return saved && BRAND.currencies.some((c) => c.code === saved)
    ? saved
    : BRAND.defaultCurrency;
}

function readNumberMode(): NumberFormatMode {
  if (typeof window === "undefined") return "compact";
  return localStorage.getItem("outlay:number-mode") === "exact" ? "exact" : "compact";
}

function readPrivacyMode(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem("outlay:privacy") === "true";
}

function readSidebarCollapsed(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem("outlay:sidebar-collapsed") === "true";
}

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const theme = useSyncExternalStore<Theme>(subscribePrefs, readTheme, () => "light");
  const currency = useSyncExternalStore<SupportedCurrency>(
    subscribePrefs,
    readCurrency,
    () => BRAND.defaultCurrency
  );
  const numberMode = useSyncExternalStore<NumberFormatMode>(
    subscribePrefs,
    readNumberMode,
    () => "compact"
  );
  const privacyMode = useSyncExternalStore<boolean>(
    subscribePrefs,
    readPrivacyMode,
    () => false
  );
  const sidebarCollapsed = useSyncExternalStore<boolean>(
    subscribePrefs,
    readSidebarCollapsed,
    () => false
  );
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const toggleTheme = () => {
    const next: Theme = readTheme() === "light" ? "dark" : "light";
    localStorage.setItem("outlay:theme", next);
    window.dispatchEvent(new Event(PREFS_EVENT));
  };

  const setCurrency = (next: SupportedCurrency) => {
    localStorage.setItem("outlay:currency", next);
    window.dispatchEvent(new Event(PREFS_EVENT));
  };

  const toggleNumberMode = () => {
    const next: NumberFormatMode = readNumberMode() === "compact" ? "exact" : "compact";
    localStorage.setItem("outlay:number-mode", next);
    window.dispatchEvent(new Event(PREFS_EVENT));
  };

  const togglePrivacyMode = () => {
    const next = !readPrivacyMode();
    localStorage.setItem("outlay:privacy", String(next));
    window.dispatchEvent(new Event(PREFS_EVENT));
  };

  const toggleSidebarCollapsed = () => {
    const next = !readSidebarCollapsed();
    localStorage.setItem("outlay:sidebar-collapsed", String(next));
    window.dispatchEvent(new Event(PREFS_EVENT));
  };

  const triggerRefresh = () => setRefreshTick((n) => n + 1);

  return (
    <PreferencesContext
      value={{
        state: {
          theme,
          currency,
          numberMode,
          privacyMode,
          sidebarCollapsed,
          refreshTick,
        },
        actions: {
          toggleTheme,
          setCurrency,
          toggleNumberMode,
          togglePrivacyMode,
          toggleSidebarCollapsed,
          triggerRefresh,
        },
      }}
    >
      {children}
    </PreferencesContext>
  );
}

export function usePreferences(): PreferencesContextValue {
  const ctx = use(PreferencesContext);
  if (!ctx) {
    throw new Error("usePreferences must be used within PreferencesProvider");
  }
  return ctx;
}
