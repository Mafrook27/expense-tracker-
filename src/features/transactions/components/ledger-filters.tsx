"use client";

import { RotateCcw, Search } from "lucide-react";
import { CATEGORY_META } from "@/shared/lib/format";
import type { AccountOption } from "@/features/transactions/types";

const TYPE_TABS = [
  { value: "ALL", label: "All" },
  { value: "EXPENSE", label: "Expense" },
  { value: "INCOME", label: "Income" },
  { value: "INVESTMENT", label: "Investment" },
  { value: "TRANSFER", label: "Transfer" },
] as const;

interface LedgerFiltersProps {
  type: string;
  onTypeChange: (value: string) => void;
  category: string;
  onCategoryChange: (value: string) => void;
  accountId: string;
  onAccountIdChange: (value: string) => void;
  month: string;
  onMonthChange: (value: string) => void;
  search: string;
  onSearchChange: (value: string) => void;
  onReset?: () => void;
  accounts: AccountOption[];
  monthOptions: string[];
}

export function LedgerFiltersBar({
  type,
  onTypeChange,
  category,
  onCategoryChange,
  accountId,
  onAccountIdChange,
  month,
  onMonthChange,
  search,
  onSearchChange,
  onReset,
  accounts,
  monthOptions,
}: LedgerFiltersProps) {
  const hasActiveFilter =
    type !== "ALL" ||
    category !== "ALL" ||
    accountId !== "ALL" ||
    month !== "ALL" ||
    search.trim().length > 0;

  return (
    <section className="surface-clay space-y-3 rounded-2xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-full bg-[var(--secondary)] p-1">
          {TYPE_TABS.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => onTypeChange(t.value)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-all ${
                type === t.value
                  ? "bg-[var(--card)] text-[var(--foreground)] shadow-xs"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex min-w-[220px] flex-1 items-center gap-2 sm:max-w-sm">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[var(--muted-foreground)]" />
            <input
              type="search"
              placeholder="Search description or notes..."
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full rounded-xl border border-[var(--input)] bg-[var(--background)] py-1.5 pr-3 pl-8.5 text-xs text-[var(--foreground)] outline-none transition-colors focus:border-[var(--ring)]"
            />
          </div>

          {hasActiveFilter && onReset ? (
            <button
              type="button"
              onClick={onReset}
              title="Reset filters"
              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--background)] px-2.5 py-1.5 text-xs font-medium text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <select
          aria-label="Filter by category"
          value={category}
          onChange={(e) => onCategoryChange(e.target.value)}
          className="rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-xs text-[var(--foreground)] outline-none transition-colors focus:border-[var(--ring)]"
        >
          <option value="ALL">All Categories</option>
          {Object.entries(CATEGORY_META).map(([key, meta]) => (
            <option key={key} value={key}>
              {meta.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by account"
          value={accountId}
          onChange={(e) => onAccountIdChange(e.target.value)}
          className="rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-xs text-[var(--foreground)] outline-none transition-colors focus:border-[var(--ring)]"
        >
          <option value="ALL">All Accounts</option>
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by month"
          value={month}
          onChange={(e) => onMonthChange(e.target.value)}
          className="rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-xs text-[var(--foreground)] outline-none transition-colors focus:border-[var(--ring)]"
        >
          <option value="ALL">All Months</option>
          {monthOptions.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>
    </section>
  );
}
