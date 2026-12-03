"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  HiArrowDownTray,
  HiArrowPath,
  HiArrowTrendingUp,
  HiArrowUpTray,
  HiBuildingLibrary,
  HiCalculator,
  HiCamera,
  HiCheck,
  HiChevronDown,
  HiChevronLeft,
  HiChevronRight,
  HiEye,
  HiEyeSlash,
  HiMoon,
  HiOutlineArrowDownTray,
  HiOutlineArrowPath,
  HiOutlineArrowTrendingUp,
  HiOutlineArrowUpTray,
  HiOutlineBars3,
  HiOutlineBuildingLibrary,
  HiOutlineCalculator,
  HiOutlineCamera,
  HiOutlineChevronDown,
  HiOutlineChevronUpDown,
  HiOutlineEye,
  HiOutlineEyeSlash,
  HiOutlineMoon,
  HiOutlinePlus,
  HiOutlineShieldCheck,
  HiOutlineSquares2X2,
  HiOutlineSun,
  HiOutlineTrash,
  HiOutlineUser,
  HiOutlineWallet,
  HiOutlineXMark,
  HiPlus,
  HiShieldCheck,
  HiSquares2X2,
  HiSun,
  HiTrash,
  HiUser,
  HiWallet,
} from "react-icons/hi2";
import { toast } from "sonner";
import { BRAND, type SupportedCurrency } from "@/shared/config/brand";
import {
  SIDEBAR_NAV_ITEMS,
  SIDEBAR_TOOL_LINKS,
  type SidebarNavItem,
  type SidebarToolLink,
} from "@/shared/config/navigation";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { BrandLogo } from "@/shared/ui/brand-logo";
import { SwapIcon } from "@/shared/ui/swap-icon";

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

function PrimaryNavIcon({
  icon,
  active,
}: {
  icon: SidebarNavItem["icon"];
  active: boolean;
}) {
  switch (icon) {
    case "overview":
      return <SwapIcon outline={HiOutlineSquares2X2} solid={HiSquares2X2} active={active} />;
    case "wealth":
      return (
        <SwapIcon
          outline={HiOutlineArrowTrendingUp}
          solid={HiArrowTrendingUp}
          active={active}
        />
      );
    case "accounts":
      return (
        <SwapIcon
          outline={HiOutlineBuildingLibrary}
          solid={HiBuildingLibrary}
          active={active}
        />
      );
    case "money":
      return <SwapIcon outline={HiOutlineWallet} solid={HiWallet} active={active} />;
    case "essentials":
      return (
        <SwapIcon
          outline={HiOutlineShieldCheck}
          solid={HiShieldCheck}
          active={active}
        />
      );
  }
}

function ToolLinkIcon({
  icon,
  active,
}: {
  icon: SidebarToolLink["icon"];
  active: boolean;
}) {
  switch (icon) {
    case "import":
      return (
        <SwapIcon
          outline={HiOutlineArrowUpTray}
          solid={HiArrowUpTray}
          active={active}
        />
      );
    case "calculators":
      return (
        <SwapIcon outline={HiOutlineCalculator} solid={HiCalculator} active={active} />
      );
  }
}

export function AppShell({ children, onQuickAdd, onDataReset }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    state: { theme, currency, numberMode, privacyMode, sidebarCollapsed },
    actions: {
      toggleTheme,
      setCurrency,
      toggleNumberMode,
      togglePrivacyMode,
      toggleSidebarCollapsed,
      triggerRefresh,
    },
  } = usePreferences();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoMenuOpen, setLogoMenuOpen] = useState(false);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  const logoMenuRef = useRef<HTMLDivElement>(null);
  const addMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (logoMenuRef.current && !logoMenuRef.current.contains(target)) {
        setLogoMenuOpen(false);
      }
      if (addMenuRef.current && !addMenuRef.current.contains(target)) {
        setAddMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLogoMenuOpen(false);
        setAddMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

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
        router.push("/transactions/new?type=EXPENSE");
        break;
      case "income":
        router.push("/transactions/new?type=INCOME");
        break;
      case "asset":
        router.push("/assets/new");
        break;
      case "liability":
        router.push("/liabilities/new");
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

  const renderSidebar = (isCompact: boolean, isMobile = false) => (
    <div className="flex h-full flex-col rounded-2xl bg-[var(--card)]">
      {/* Sculpted Bridge Overlay Brand Card + Popover */}
      <div
        ref={!isMobile ? logoMenuRef : undefined}
        className={`relative shrink-0 ${
          isMobile ? "px-3 pt-3 pb-3" : "-mx-1.5 -mt-1.5 mb-3 px-1.5 pt-1.5"
        }`}
      >
        <div className="flex items-center gap-1.5">
          <button
            id={!isMobile ? "outlay-logo-trigger" : undefined}
            type="button"
            onClick={() => {
              setLogoMenuOpen((prev) => !prev);
              setAddMenuOpen(false);
            }}
            aria-expanded={logoMenuOpen}
            title={`${BRAND.name} Workspace`}
            className={`bridge-logo-shadow flex w-full items-center rounded-xl border border-[var(--border)] bg-[var(--card)] transition-colors hover:bg-[var(--background)]/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] ${
              isCompact ? "justify-center p-2" : "justify-between gap-2 px-3 py-2.5"
            }`}
          >
            <BrandLogo compact={isCompact} size="md" />
            {!isCompact ? (
              <HiOutlineChevronUpDown
                aria-hidden="true"
                className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]"
              />
            ) : null}
          </button>

          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="rounded-xl p-2 text-[var(--muted-foreground)] hover:bg-[var(--secondary)]"
            >
              <HiOutlineXMark className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        {/* Workspace Switcher Popover */}
        {logoMenuOpen && !isMobile ? (
          <div
            role="menu"
            className={`bridge-logo-shadow absolute top-full left-1.5 z-50 mt-1.5 rounded-xl border border-[var(--border)] bg-[var(--card)] p-1.5 ${
              isCompact ? "w-56" : "right-1.5"
            }`}
          >
            <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              Workspace
            </p>
            <Link
              href="/"
              onClick={() => setLogoMenuOpen(false)}
              className="flex items-center justify-between rounded-lg bg-[var(--accent)] px-2.5 py-2 text-xs font-semibold text-[var(--accent-foreground)]"
            >
              <span>Personal Ledger</span>
              <span className="inline-flex items-center gap-1.5">
                <span className="rounded-full bg-[var(--card)] px-2 py-0.5 text-[10px] font-medium text-[var(--terracotta)]">
                  {envBadgeLabel}
                </span>
                <HiCheck className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
            <div className="my-1 border-t border-[var(--border)]" />
            <Link
              href="/essentials"
              onClick={() => setLogoMenuOpen(false)}
              className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs text-[var(--foreground)] transition-colors hover:bg-[var(--secondary)]"
            >
              <span>Financial Profile</span>
              <span className="text-[10px] text-[var(--muted-foreground)]">10-pt</span>
            </Link>
            <Link
              href="/import"
              onClick={() => setLogoMenuOpen(false)}
              className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs text-[var(--foreground)] transition-colors hover:bg-[var(--secondary)]"
            >
              <span>Import CSV / TSV</span>
              <span className="text-[10px] text-[var(--muted-foreground)]">Bank</span>
            </Link>
            <a
              href="/api/export?format=json"
              onClick={() => setLogoMenuOpen(false)}
              className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs text-[var(--foreground)] transition-colors hover:bg-[var(--secondary)]"
            >
              <span>Download Backup</span>
              <span className="text-[10px] text-[var(--muted-foreground)]">JSON</span>
            </a>
          </div>
        ) : null}

        {/* Edge-Mounted Circular Collapse Toggle (Desktop) */}
        {!isMobile ? (
          <button
            type="button"
            onClick={toggleSidebarCollapsed}
            aria-label={isCompact ? "Expand sidebar" : "Collapse sidebar"}
            title={isCompact ? "Expand sidebar" : "Collapse sidebar"}
            className="absolute top-4 -right-3.5 z-40 hidden h-7 w-7 items-center justify-center rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] shadow-md transition-transform hover:scale-105 active:scale-95 md:flex"
          >
            {isCompact ? (
              <HiChevronRight className="h-4 w-4" aria-hidden="true" />
            ) : (
              <HiChevronLeft className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        ) : null}
      </div>

      {/* Primary + Add CTA dropdown */}
      <div
        ref={!isMobile ? addMenuRef : undefined}
        className={`relative shrink-0 pb-3.5 ${isCompact ? "px-2" : "px-3"}`}
      >
        <button
          type="button"
          onClick={() => {
            setAddMenuOpen((prev) => !prev);
            setLogoMenuOpen(false);
          }}
          aria-expanded={addMenuOpen}
          title="Quick add"
          className={`group flex w-full items-center rounded-xl bg-[var(--primary)] py-2.5 text-sm font-medium text-[var(--primary-foreground)] shadow-sm transition-all hover:opacity-95 active:scale-[0.98] ${
            isCompact ? "justify-center px-0" : "justify-between px-3.5"
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <SwapIcon outline={HiOutlinePlus} solid={HiPlus} className="h-4 w-4" />
            {!isCompact ? <span>Add</span> : null}
          </span>
          {!isCompact ? (
            <SwapIcon
              outline={HiOutlineChevronDown}
              solid={HiChevronDown}
              className="h-4 w-4 opacity-90"
            />
          ) : null}
        </button>

        {addMenuOpen ? (
          <div
            role="menu"
            className={`surface-glass absolute z-40 mt-1.5 rounded-xl border py-1.5 shadow-xl ${
              isCompact ? "left-2 w-48" : "right-3 left-3"
            }`}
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
                className="group flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs font-medium text-[var(--foreground)] hover:bg-[var(--secondary)]"
              >
                <SwapIcon
                  outline={HiOutlinePlus}
                  solid={HiPlus}
                  className="h-3.5 w-3.5 text-[var(--primary)]"
                />
                {item.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {/* Scrollable Navigation + Tools */}
      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
        {/* Primary Nav */}
        <nav
          aria-label="Main navigation"
          className={`space-y-1 ${isCompact ? "px-2" : "px-3"}`}
        >
          {SIDEBAR_NAV_ITEMS.map((item) => {
            const active = isNavActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                title={isCompact ? item.label : undefined}
                className={`group flex items-center rounded-xl py-2.5 text-sm font-medium transition-colors ${
                  isCompact ? "justify-center px-0" : "gap-3 px-3"
                } ${
                  active
                    ? "bg-[var(--accent)] text-[var(--accent-foreground)] shadow-2xs"
                    : "text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
                }`}
              >
                <PrimaryNavIcon icon={item.icon} active={active} />
                {!isCompact ? <span>{item.label}</span> : null}
              </Link>
            );
          })}
        </nav>

        {/* TOOLS section */}
        <div className={`mt-5 pb-2 ${isCompact ? "px-2" : "px-3"}`}>
          {!isCompact ? (
            <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              Tools
            </p>
          ) : (
            <div className="mx-2 my-2 border-t border-[var(--border)]" />
          )}
          <div className="space-y-0.5">
            {SIDEBAR_TOOL_LINKS.map((tool) => {
              const active = pathname.startsWith(tool.href);
              return (
                <Link
                  key={tool.href}
                  href={tool.href}
                  onClick={() => setMobileOpen(false)}
                  title={isCompact ? tool.label : undefined}
                  className={`group flex items-center rounded-xl py-2 text-sm transition-colors ${
                    isCompact ? "justify-center px-0" : "gap-3 px-3"
                  } ${
                    active
                      ? "bg-[var(--accent)] font-medium text-[var(--accent-foreground)]"
                      : "text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
                  }`}
                >
                  <ToolLinkIcon icon={tool.icon} active={active} />
                  {!isCompact ? <span>{tool.label}</span> : null}
                </Link>
              );
            })}

            <a
              href="/api/export?format=csv"
              title={isCompact ? "Export CSV" : undefined}
              className={`group flex items-center rounded-xl py-2 text-sm text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)] ${
                isCompact ? "justify-center px-0" : "gap-3 px-3"
              }`}
            >
              <SwapIcon outline={HiOutlineArrowDownTray} solid={HiArrowDownTray} />
              {!isCompact ? <span>Export CSV</span> : null}
            </a>

            <a
              href="/api/export?format=json"
              title={isCompact ? "Backup JSON" : undefined}
              className={`group flex items-center rounded-xl py-2 text-sm text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)] ${
                isCompact ? "justify-center px-0" : "gap-3 px-3"
              }`}
            >
              <SwapIcon outline={HiOutlineCamera} solid={HiCamera} />
              {!isCompact ? <span>Backup JSON</span> : null}
            </a>

            {isProduction ? (
              <button
                type="button"
                onClick={handleClearData}
                disabled={resetting}
                title={isCompact ? "Clear All Data" : undefined}
                className={`group flex w-full items-center rounded-xl py-2 text-left text-sm text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--destructive)] disabled:opacity-60 ${
                  isCompact ? "justify-center px-0" : "gap-3 px-3"
                }`}
              >
                <SwapIcon outline={HiOutlineTrash} solid={HiTrash} />
                {!isCompact ? <span>Clear All Data</span> : null}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleResetDemo}
                disabled={resetting}
                title={isCompact ? "Reset Sample Data" : undefined}
                className={`group flex w-full items-center rounded-xl py-2 text-left text-sm text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)] disabled:opacity-60 ${
                  isCompact ? "justify-center px-0" : "gap-3 px-3"
                }`}
              >
                <SwapIcon
                  outline={HiOutlineArrowPath}
                  solid={HiArrowPath}
                  className={`h-4 w-4 shrink-0 ${resetting ? "animate-spin" : ""}`}
                />
                {!isCompact ? <span>Reset Sample Data</span> : null}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Bottom PWA Status & Profile Row */}
      <div className="shrink-0 space-y-2.5 border-t border-[var(--border)] p-3">
        {isCompact ? (
          <div className="flex flex-col items-center gap-2">
            <span
              role="status"
              title={`PWA Offline Ready (${envBadgeLabel})`}
              aria-label="PWA Offline Ready"
              className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--primary)]"
            />
            <span
              title={`${BRAND.name} Ledger (${envBadgeLabel})`}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--primary)] text-[11px] font-semibold text-[var(--primary-foreground)]"
            >
              OL
            </span>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between rounded-xl bg-[var(--secondary)]/75 px-2.5 py-1.5">
              <span className="flex items-center gap-2 text-[11px] font-medium text-[var(--foreground)]">
                <span
                  role="status"
                  aria-label="PWA ready"
                  className="inline-block h-2 w-2 rounded-full bg-[var(--primary)]"
                />
                PWA Offline Ready
              </span>
              <span className="rounded-full border border-[var(--border)] bg-[var(--card)] px-2 py-0.5 text-[10px] font-semibold text-[var(--terracotta)]">
                {envBadgeLabel}
              </span>
            </div>

            <div className="flex items-center gap-2.5 px-1">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--primary)] text-[11px] font-semibold text-[var(--primary-foreground)]">
                OL
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[var(--foreground)]">
                  {BRAND.name} Ledger
                </p>
                <p className="truncate text-[11px] text-[var(--muted-foreground)]">
                  {BRAND.tagline}
                </p>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex h-dvh w-full overflow-hidden overscroll-none bg-[var(--background)] text-[var(--foreground)] md:gap-4 md:p-3">
      {/* Desktop Floating Collapsible Dock */}
      <aside
        className={`dock-shadow relative z-30 hidden h-full shrink-0 rounded-2xl border border-[var(--border)] bg-[var(--card)] transition-[width] duration-200 md:block ${
          sidebarCollapsed ? "w-[76px]" : "w-[252px]"
        }`}
      >
        {renderSidebar(sidebarCollapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 border-r border-[var(--border)] bg-[var(--card)] shadow-2xl">
            {renderSidebar(false, true)}
          </aside>
        </div>
      ) : null}

      {/* Main Content Column */}
      <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden md:gap-3">
        {/* Floating Rounded Top Utility Bar */}
        <header className="surface-glass z-30 flex h-12 shrink-0 items-center justify-between border-b px-4 sm:px-5 md:rounded-2xl md:border">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="rounded-lg border border-[var(--border)] bg-[var(--card)] p-1.5 text-[var(--foreground)] md:hidden"
            >
              <HiOutlineBars3 className="h-4 w-4" />
            </button>
            <Link href="/" className="md:hidden">
              <BrandLogo size="sm" />
            </Link>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle dark mode"
              title="Toggle dark mode"
              className="group rounded-lg p-1.5 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
            >
              {theme === "dark" ? (
                <SwapIcon outline={HiOutlineSun} solid={HiSun} />
              ) : (
                <SwapIcon outline={HiOutlineMoon} solid={HiMoon} />
              )}
            </button>

            <button
              type="button"
              onClick={togglePrivacyMode}
              aria-label={privacyMode ? "Show amounts" : "Hide amounts"}
              aria-pressed={privacyMode}
              title={privacyMode ? "Show amounts" : "Mask amounts"}
              className={`group rounded-lg p-1.5 transition-colors ${
                privacyMode
                  ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                  : "text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
              }`}
            >
              {privacyMode ? (
                <SwapIcon outline={HiOutlineEyeSlash} solid={HiEyeSlash} active />
              ) : (
                <SwapIcon outline={HiOutlineEye} solid={HiEye} />
              )}
            </button>

            <button
              type="button"
              onClick={toggleNumberMode}
              title="Toggle compact vs exact numbers"
              className="hidden rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-xs font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--secondary)] sm:inline-flex"
            >
              {numberMode === "compact" ? "Compact" : "Exact"}
            </button>

            <select
              aria-label="Display currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as SupportedCurrency)}
              className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-xs font-medium text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
            >
              {BRAND.currencies.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code}
                </option>
              ))}
            </select>

            <div className="group hidden items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)] py-1 pr-3 pl-1.5 sm:inline-flex">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-foreground)]">
                <SwapIcon
                  outline={HiOutlineUser}
                  solid={HiUser}
                  className="h-3.5 w-3.5"
                />
              </span>
              <span className="text-xs font-medium text-[var(--foreground)]">
                Workspace
              </span>
            </div>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
          <main className="animate-page-enter mx-auto w-full max-w-6xl px-4 py-4 sm:px-6 md:px-2 md:py-2">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
