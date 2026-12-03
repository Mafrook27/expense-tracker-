"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { PanelLeft } from "lucide-react";
import {
  HiArrowDownTray,
  HiArrowPath,
  HiArrowTrendingUp,
  HiArrowUpTray,
  HiBuildingLibrary,
  HiCalculator,
  HiCamera,
  HiChevronDown,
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

interface FloatingTooltipState {
  label: string;
  shortcut?: string;
  top: number;
  left: number;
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
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [railTooltip, setRailTooltip] = useState<FloatingTooltipState | null>(null);

  const addMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (addMenuRef.current && !addMenuRef.current.contains(e.target as Node)) {
        setAddMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAddMenuOpen(false);
        setRailTooltip(null);
        return;
      }
      const mod = e.ctrlKey || e.metaKey;
      const isCtrlB = mod && !e.shiftKey && e.key.toLowerCase() === "b";
      const isCtrlShiftS = mod && e.shiftKey && e.key.toLowerCase() === "s";
      if (isCtrlB || isCtrlShiftS) {
        e.preventDefault();
        setRailTooltip(null);
        toggleSidebarCollapsed();
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [toggleSidebarCollapsed]);

  const isNavActive = (item: SidebarNavItem) => {
    if (item.href === "/") return pathname === "/";
    return item.matchPrefixes.some((p) => pathname.startsWith(p));
  };

  const handleQuickAdd = (kind: QuickAddKind) => {
    setAddMenuOpen(false);
    setMobileOpen(false);
    setRailTooltip(null);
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

  const renderSidebar = (isCompact: boolean, isMobile = false) => {
    const showTip = (
      el: HTMLElement,
      label: string,
      shortcut?: string
    ) => {
      const rect = el.getBoundingClientRect();
      setRailTooltip({
        label,
        shortcut,
        top: rect.top + rect.height / 2,
        left: rect.right + 10,
      });
    };

    const tooltipProps = (label: string, shortcut?: string, always = false) =>
      (isCompact || always) && !isMobile
        ? {
            onMouseEnter: (e: React.MouseEvent<HTMLElement>) =>
              showTip(e.currentTarget, label, shortcut),
            onFocus: (e: React.FocusEvent<HTMLElement>) =>
              showTip(e.currentTarget, label, shortcut),
            onMouseLeave: () => setRailTooltip(null),
            onBlur: () => setRailTooltip(null),
          }
        : {};

    return (
      <div className="flex h-full flex-col bg-[var(--card)]">
        {/* ChatGPT-Style Sidebar Header (h-12 aligned with Top Bar) */}
        <div
          className={`flex h-12 shrink-0 items-center ${
            isCompact ? "justify-center px-2" : "justify-between px-4"
          }`}
        >
          {isCompact && !isMobile ? (
            <button
              type="button"
              onClick={() => {
                setRailTooltip(null);
                toggleSidebarCollapsed();
              }}
              aria-label="Toggle sidebar"
              className="group/toggle relative flex h-10 w-10 items-center justify-center rounded-xl transition-colors hover:bg-[var(--secondary)]"
              {...tooltipProps("Toggle sidebar", "Ctrl+B", true)}
            >
              <span className="transition-all duration-150 group-hover/toggle:scale-90 group-hover/toggle:opacity-0 group-focus-visible/toggle:scale-90 group-focus-visible/toggle:opacity-0">
                <BrandLogo compact />
              </span>
              <span className="pointer-events-none absolute inset-0 flex scale-90 items-center justify-center text-[var(--foreground)] opacity-0 transition-all duration-150 group-hover/toggle:scale-100 group-hover/toggle:opacity-100 group-focus-visible/toggle:scale-100 group-focus-visible/toggle:opacity-100">
                <PanelLeft className="h-[18px] w-[18px]" strokeWidth={1.85} />
              </span>
            </button>
          ) : (
            <>
              <Link
                href="/"
                onClick={() => {
                  setMobileOpen(false);
                  setRailTooltip(null);
                }}
                aria-label={BRAND.name}
                className="inline-flex items-center"
              >
                <BrandLogo compact={false} size="sm" />
              </Link>

              {isMobile ? (
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted-foreground)] hover:bg-[var(--secondary)] md:hidden"
                >
                  <HiOutlineXMark className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setRailTooltip(null);
                    toggleSidebarCollapsed();
                  }}
                  aria-label="Toggle sidebar"
                  className="hidden h-8 w-8 items-center justify-center rounded-lg text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)] md:inline-flex"
                  {...tooltipProps("Toggle sidebar", "Ctrl+B", true)}
                >
                  <PanelLeft className="h-[18px] w-[18px]" strokeWidth={1.75} />
                </button>
              )}
            </>
          )}
        </div>

        {/* Primary + Add CTA dropdown (Opaque popover) */}
        <div
          ref={!isMobile ? addMenuRef : undefined}
          className={`relative shrink-0 pt-2 pb-4 ${isCompact ? "px-2" : "px-3"}`}
        >
          <button
            type="button"
            onClick={() => {
              setRailTooltip(null);
              setAddMenuOpen((prev) => !prev);
            }}
            aria-expanded={addMenuOpen}
            aria-label="Quick Add"
            className={`group flex w-full items-center rounded-xl bg-[var(--primary)] py-2.5 text-sm font-medium text-[var(--primary-foreground)] shadow-sm transition-all hover:opacity-95 active:scale-[0.98] ${
              isCompact ? "justify-center px-0" : "justify-between px-3.5"
            }`}
            {...tooltipProps("Quick Add")}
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
              className={`surface-clay absolute z-40 mt-1.5 rounded-xl border border-[var(--border)] bg-[var(--popover)] py-1.5 shadow-xl ${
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
                  className="group flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--secondary)]"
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
        <div
          onScroll={() => {
            if (railTooltip) setRailTooltip(null);
          }}
          className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain"
        >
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
                  onClick={() => {
                    setMobileOpen(false);
                    setRailTooltip(null);
                  }}
                  aria-label={item.label}
                  className={`group flex items-center rounded-xl py-2.5 text-sm font-medium transition-colors ${
                    isCompact ? "justify-center px-0" : "gap-3 px-3"
                  } ${
                    active
                      ? "bg-[var(--accent)] text-[var(--accent-foreground)] shadow-2xs"
                      : "text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
                  }`}
                  {...tooltipProps(item.label)}
                >
                  <PrimaryNavIcon icon={item.icon} active={active} />
                  {!isCompact ? <span>{item.label}</span> : null}
                </Link>
              );
            })}
          </nav>

          <div className={`mt-6 pb-2 ${isCompact ? "px-2" : "px-3"}`}>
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
                    onClick={() => {
                      setMobileOpen(false);
                      setRailTooltip(null);
                    }}
                    aria-label={tool.label}
                    className={`group flex items-center rounded-xl py-2 text-sm transition-colors ${
                      isCompact ? "justify-center px-0" : "gap-3 px-3"
                    } ${
                      active
                        ? "bg-[var(--accent)] font-medium text-[var(--accent-foreground)]"
                        : "text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
                    }`}
                    {...tooltipProps(tool.label)}
                  >
                    <ToolLinkIcon icon={tool.icon} active={active} />
                    {!isCompact ? <span>{tool.label}</span> : null}
                  </Link>
                );
              })}

              <a
                href="/api/export?format=csv"
                aria-label="Export CSV"
                className={`group flex items-center rounded-xl py-2 text-sm text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)] ${
                  isCompact ? "justify-center px-0" : "gap-3 px-3"
                }`}
                {...tooltipProps("Export CSV")}
              >
                <SwapIcon outline={HiOutlineArrowDownTray} solid={HiArrowDownTray} />
                {!isCompact ? <span>Export CSV</span> : null}
              </a>

              <a
                href="/api/export?format=json"
                aria-label="Backup JSON"
                className={`group flex items-center rounded-xl py-2 text-sm text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)] ${
                  isCompact ? "justify-center px-0" : "gap-3 px-3"
                }`}
                {...tooltipProps("Backup JSON")}
              >
                <SwapIcon outline={HiOutlineCamera} solid={HiCamera} />
                {!isCompact ? <span>Backup JSON</span> : null}
              </a>

              {isProduction ? (
                <button
                  type="button"
                  onClick={handleClearData}
                  disabled={resetting}
                  aria-label="Clear All Data"
                  className={`group flex w-full items-center rounded-xl py-2 text-left text-sm text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--destructive)] disabled:opacity-60 ${
                    isCompact ? "justify-center px-0" : "gap-3 px-3"
                  }`}
                  {...tooltipProps("Clear All Data")}
                >
                  <SwapIcon outline={HiOutlineTrash} solid={HiTrash} />
                  {!isCompact ? <span>Clear All Data</span> : null}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleResetDemo}
                  disabled={resetting}
                  aria-label="Reset Sample Data"
                  className={`group flex w-full items-center rounded-xl py-2 text-left text-sm text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)] disabled:opacity-60 ${
                    isCompact ? "justify-center px-0" : "gap-3 px-3"
                  }`}
                  {...tooltipProps("Reset Sample Data")}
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

        {/* Bottom workspace card */}
        <div className="shrink-0 p-3">
          {isCompact ? (
            <div className="flex justify-center">
              <span
                tabIndex={0}
                aria-label={`${BRAND.name} (${envBadgeLabel})`}
                className="cursor-default rounded-full border border-[var(--border)] bg-[var(--accent)] px-2 py-1 text-[10px] font-semibold text-[var(--accent-foreground)]"
                {...tooltipProps(`${BRAND.name} (${envBadgeLabel})`)}
              >
                {envBadgeLabel.slice(0, 1)}
              </span>
            </div>
          ) : (
            <div className="surface-clay rounded-xl bg-[var(--accent)]/65 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[var(--accent-foreground)]">
                  {BRAND.name} Ledger
                </p>
                <span className="rounded-full border border-[var(--border)] bg-[var(--card)] px-2 py-0.5 text-[10px] font-semibold text-[var(--terracotta)]">
                  {envBadgeLabel}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-[var(--muted-foreground)]">
                {BRAND.tagline}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-dvh w-full overflow-hidden overscroll-none bg-[var(--background)] text-[var(--foreground)]">
      {/* Desktop Collapsible Flush Sidebar */}
      <aside
        className={`relative z-40 hidden h-full shrink-0 border-r border-[var(--border)] bg-[var(--card)] transition-[width] duration-200 md:block ${
          sidebarCollapsed ? "w-[74px]" : "w-[244px]"
        }`}
      >
        {renderSidebar(sidebarCollapsed)}
      </aside>

      {/* Instant Pill Tooltip (Collapsed Rail + Sidebar Toggle) */}
      {railTooltip ? (
        <div
          role="tooltip"
          style={{ top: railTooltip.top, left: railTooltip.left }}
          className="pointer-events-none fixed z-50 hidden -translate-y-1/2 items-center gap-2 rounded-full bg-[var(--foreground)] px-3 py-1.5 text-xs font-medium text-[var(--card)] shadow-lg md:flex"
        >
          <span className="whitespace-nowrap">{railTooltip.label}</span>
          {railTooltip.shortcut ? (
            <kbd className="rounded-full bg-[var(--card)]/18 px-2 py-0.5 font-sans text-[11px] font-semibold text-[var(--card)]/90">
              {railTooltip.shortcut}
            </kbd>
          ) : null}
        </div>
      ) : null}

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
      <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Utility Bar with uniform 32px-tall aligned controls */}
        <header className="surface-glass z-30 flex h-12 shrink-0 items-center justify-between border-b px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] md:hidden"
            >
              <HiOutlineBars3 className="h-4 w-4" />
            </button>
            <Link href="/" className="md:hidden">
              <BrandLogo size="sm" />
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle dark mode"
              title="Toggle dark mode"
              className="group inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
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
              className={`group inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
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
              className="hidden h-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 text-xs font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--secondary)] sm:inline-flex"
            >
              {numberMode === "compact" ? "Compact" : "Exact"}
            </button>

            <select
              aria-label="Display currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as SupportedCurrency)}
              className="h-8 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2 text-xs font-medium text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
            >
              {BRAND.currencies.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code}
                </option>
              ))}
            </select>

            <div className="group hidden h-8 items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)] pr-3 pl-1 sm:inline-flex">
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
          <main className="animate-page-enter mx-auto w-full max-w-6xl px-4 py-7 sm:px-8">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
