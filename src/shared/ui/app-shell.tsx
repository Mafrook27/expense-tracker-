"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import { BRAND, type SupportedCurrency } from "@/shared/config/brand";
import { NAV_ITEMS } from "@/shared/config/navigation";
import { usePreferences } from "@/shared/providers/preferences-provider";

interface AppShellProps {
  children: React.ReactNode;
  actionSlot?: React.ReactNode;
}

export function AppShell({ children, actionSlot }: AppShellProps) {
  const pathname = usePathname();
  const {
    state: { theme, currency, numberMode },
    actions: { toggleTheme, setCurrency, toggleNumberMode },
  } = usePreferences();

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--card)]/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-baseline gap-0.5">
              <span className="font-display text-2xl tracking-tight text-[var(--foreground)]">
                {BRAND.name}
              </span>
              <span className="font-display text-2xl text-[var(--primary)]">
                {BRAND.wordmarkDot}
              </span>
            </Link>

            <nav aria-label="Main navigation" className="flex items-center gap-1">
              {NAV_ITEMS.map((item) => {
                const active =
                  item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`rounded-[var(--radius)] px-3 py-1.5 text-sm font-medium transition-colors ${
                      active
                        ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                        : "text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <span
                className="hidden rounded-[var(--radius)] border border-dashed border-[var(--border)] px-2 py-1 text-[11px] text-[var(--muted-foreground)] md:inline-block"
                title="Slice 2 adds Assets, Liabilities, and Net Worth Snapshots"
              >
                Slice 1 · Core Ledger
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleNumberMode}
              title="Toggle compact vs exact numbers"
              className="hidden rounded-[var(--radius)] border border-[var(--border)] bg-[var(--background)] px-2.5 py-1.5 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--secondary)] sm:inline-flex"
            >
              {numberMode === "compact" ? "Compact" : "Exact"}
            </button>

            <select
              aria-label="Display currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as SupportedCurrency)}
              className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--background)] px-2 py-1.5 text-xs font-medium text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
            >
              {BRAND.currencies.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle dark mode"
              className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--background)] p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {actionSlot}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
