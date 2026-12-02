"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Camera,
  ChevronDown,
  Download,
  Eye,
  EyeOff,
  Landmark,
  LayoutGrid,
  Menu,
  Moon,
  Plus,
  RefreshCw,
  Sun,
  Target,
  Trash2,
  TrendingUp,
  User,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { BRAND, type SupportedCurrency } from "@/shared/config/brand";
import { SIDEBAR_NAV_ITEMS, type SidebarNavItem } from "@/shared/config/navigation";
import { usePreferences } from "@/shared/providers/preferences-provider";

export type QuickAddKind =
  | "expense"
  | "income"
  | "asset"
  | "liability"
  | "account"
  | "snapshot";

interface AppShellProps {
  children: React.ReactNode;
  onQuickAdd?: (kind: QuickAddKind) => void;
  onDataReset?: () => void;
}

function NavIcon({ icon }: { icon: SidebarNavItem["icon"] }) {
  switch (icon) {
    case "overview":
      return <LayoutGrid className="h-4 w-4 shrink-0" />;
    case "wealth":
      return <TrendingUp className="h-4 w-4 shrink-0" />;
    case "accounts":
      return <Landmark className="h-4 w-4 shrink-0" />;
    case "money":
      return <Wallet className="h-4 w-4 shrink-0" />;
    case "essentials":
      return <Target className="h-4 w-4 shrink-0" />;
  }
}

export function AppShell({ children, onQuickAdd, onDataReset }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    state: { theme, currency, numberMode, privacyMode },
    actions: {
      toggleTheme,
      setCurrency,
      toggleNumberMode,
      togglePrivacyMode,
      triggerRefresh,
    },
  } = usePreferences();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  const isNavActive = (item: SidebarNavItem) => {
    if (item.href === "/") return pathname === "/";
    return item.matchPrefixes.some((p) => pathname.startsWith(p));
  };

  const handleQuickAdd = (kind: QuickAddKind) => {
    setAddMenuOpen(false);
    setMobileOpen(false);
    if (onQuickAdd) {
      onQuickAdd(kind);
      return;
    }
    switch (kind) {
      case "expense":
        router.push("/transactions?new=EXPENSE");
        break;
      case "income":
        router.push("/transactions?new=INCOME");
        break;
      case "asset":
        router.push("/assets?new=1");
        break;
      case "liability":
        router.push("/liabilities?new=1");
        break;
      case "account":
        router.push("/accounts?new=1");
        break;
      case "snapshot":
        router.push("/wealth-insights?tab=snapshots&new=1");
        break;
    }
  };

  const appEnv = process.env.NEXT_PUBLIC_APP_ENV || "development";
  const isProduction = appEnv === "production";
  const envBadgeLabel =
    appEnv === "production"
      ? "Production"
      : appEnv === "staging"
        ? "Staging"
        : "Local";

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      if (!res.ok) throw new Error("Reset failed");
      toast.success("Sample dataset restored");
      triggerRefresh();
      onDataReset?.();
      router.refresh();
    } catch {
      toast.error("Could not reset sample data");
    } finally {
      setResetting(false);
    }
  };

  const handleClearData = async () => {
    if (
      !window.confirm(
        "Clear all accounts, transactions, assets, liabilities, snapshots, and profile data? This cannot be undone."
      )
    ) {
      return;
    }
    setResetting(true);
    try {
      const res = await fetch("/api/seed", { method: "DELETE" });
      if (!res.ok) throw new Error("Clear failed");
      toast.success("All data cleared");
      triggerRefresh();
      onDataReset?.();
      router.refresh();
    } catch {
      toast.error("Could not clear all data");
    } finally {
      setResetting(false);
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[var(--card)]">
      {/* Brand header */}
      <div className="flex items-center justify-between px-4 pt-5 pb-3">
        <Link
          href="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-baseline gap-0.5"
        >
          <span className="font-display text-2xl tracking-tight text-[var(--foreground)]">
            {BRAND.name}
          </span>
          <span className="font-display text-2xl text-[var(--primary)]">
            {BRAND.wordmarkDot}
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
          className="rounded p-1 text-[var(--muted-foreground)] hover:bg-[var(--secondary)] md:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Primary + Add CTA dropdown */}
      <div className="relative px-3 pb-4">
        <button
          type="button"
          onClick={() => setAddMenuOpen((prev) => !prev)}
          aria-expanded={addMenuOpen}
          className="flex w-full items-center justify-between rounded-[var(--radius)] bg-[var(--primary)] px-3.5 py-2.5 text-sm font-medium text-[var(--primary-foreground)] shadow-xs transition-opacity hover:opacity-95"
        >
          <span className="inline-flex items-center gap-2">
            <Plus className="h-4 w-4" />
            <span>Add</span>
          </span>
          <ChevronDown className="h-4 w-4 opacity-85" />
        </button>

        {addMenuOpen ? (
          <div
            role="menu"
            className="absolute right-3 left-3 z-40 mt-1.5 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--popover)] py-1 shadow-lg"
          >
            {[
              { kind: "expense" as const, label: "Add Expense" },
              { kind: "income" as const, label: "Add Income" },
              { kind: "asset" as const, label: "Add Asset" },
              { kind: "liability" as const, label: "Add Liability" },
              { kind: "account" as const, label: "Add Account" },
              { kind: "snapshot" as const, label: "Take Snapshot" },
            ].map((item) => (
              <button
                key={item.kind}
                type="button"
                role="menuitem"
                onClick={() => handleQuickAdd(item.kind)}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-[var(--foreground)] hover:bg-[var(--secondary)]"
              >
                <Plus className="h-3.5 w-3.5 text-[var(--primary)]" />
                {item.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {/* Primary Nav */}
      <nav aria-label="Main navigation" className="space-y-0.5 px-3">
        {SIDEBAR_NAV_ITEMS.map((item) => {
          const active = isNavActive(item);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 rounded-[var(--radius)] px-3 py-2 text-sm font-medium transition-colors ${
                active
                  ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                  : "text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
              }`}
            >
              <NavIcon icon={item.icon} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* TOOLS section */}
      <div className="mt-7 px-3">
        <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
          Tools
        </p>
        <div className="space-y-0.5">
          <a
            href="/api/export?format=csv"
            className="flex items-center gap-3 rounded-[var(--radius)] px-3 py-2 text-sm text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span>Export CSV</span>
          </a>
          <a
            href="/api/export?format=json"
            className="flex items-center gap-3 rounded-[var(--radius)] px-3 py-2 text-sm text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
          >
            <Camera className="h-4 w-4 shrink-0" />
            <span>Backup JSON</span>
          </a>
          {isProduction ? (
            <button
              type="button"
              onClick={handleClearData}
              disabled={resetting}
              className="flex w-full items-center gap-3 rounded-[var(--radius)] px-3 py-2 text-left text-sm text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--destructive)] disabled:opacity-60"
            >
              <Trash2 className="h-4 w-4 shrink-0" />
              <span>Clear All Data</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleResetDemo}
              disabled={resetting}
              className="flex w-full items-center gap-3 rounded-[var(--radius)] px-3 py-2 text-left text-sm text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)] disabled:opacity-60"
            >
              <RefreshCw
                className={`h-4 w-4 shrink-0 ${resetting ? "animate-spin" : ""}`}
              />
              <span>Reset Sample Data</span>
            </button>
          )}
        </div>
      </div>

      {/* Bottom workspace card */}
      <div className="mt-auto p-3">
        <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--accent)]/60 p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[var(--accent-foreground)]">
              {BRAND.name} Local-First
            </p>
            <span className="rounded-sm border border-[var(--border)] bg-[var(--card)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--muted-foreground)]">
              {envBadgeLabel}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-[var(--muted-foreground)]">
            {BRAND.tagline}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden w-[232px] shrink-0 border-r border-[var(--border)] bg-[var(--card)] md:sticky md:top-0 md:block md:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 border-r border-[var(--border)] bg-[var(--card)] shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Utility Bar */}
        <header className="sticky top-0 z-30 flex h-12 items-center justify-between border-b border-[var(--border)] bg-[var(--background)]/95 px-4 backdrop-blur-xs sm:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] p-1.5 text-[var(--foreground)] md:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="font-display text-lg text-[var(--foreground)] md:hidden">
              {BRAND.name}
              <span className="text-[var(--primary)]">{BRAND.wordmarkDot}</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle dark mode"
              title="Toggle dark mode"
              className="rounded-[var(--radius)] p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={togglePrivacyMode}
              aria-label={privacyMode ? "Show amounts" : "Hide amounts"}
              aria-pressed={privacyMode}
              title={privacyMode ? "Show amounts" : "Mask amounts"}
              className={`rounded-[var(--radius)] p-1.5 transition-colors ${
                privacyMode
                  ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                  : "text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
              }`}
            >
              {privacyMode ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={toggleNumberMode}
              title="Toggle compact vs exact numbers"
              className="hidden rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--secondary)] sm:inline-flex"
            >
              {numberMode === "compact" ? "Compact" : "Exact"}
            </button>

            <select
              aria-label="Display currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as SupportedCurrency)}
              className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-xs font-medium text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
            >
              {BRAND.currencies.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code}
                </option>
              ))}
            </select>

            <div className="hidden items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)] py-1 pr-3 pl-1.5 sm:inline-flex">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-foreground)]">
                <User className="h-3.5 w-3.5" />
              </span>
              <span className="text-xs font-medium text-[var(--foreground)]">
                Workspace
              </span>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
