"use client";

import { Search } from "lucide-react";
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
  accounts,
  monthOptions,
}: LedgerFiltersProps) {
  return (
    <section className="space-y-3 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-[var(--radius)] bg-[var(--secondary)] p-1">
          {TYPE_TABS.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => onTypeChange(t.value)}
              className={`rounded-[calc(var(--radius)-2px)] px-2.5 py-1 text-xs font-medium transition-colors ${
                type === t.value
                  ? "bg-[var(--card)] text-[var(--foreground)] shadow-xs"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-[var(--muted-foreground)]" />
          <input
            type="search"
            placeholder="Search description or notes..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] py-1.5 pr-3 pl-8 text-xs text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <select
          aria-label="Filter by category"
          value={category}
          onChange={(e) => onCategoryChange(e.target.value)}
          className="rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-2.5 py-1.5 text-xs text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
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
          className="rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-2.5 py-1.5 text-xs text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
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
          className="rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-2.5 py-1.5 text-xs text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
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
