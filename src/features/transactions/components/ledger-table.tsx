"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Pencil, Plus, Repeat, Trash2, Wallet } from "lucide-react";
import type { SupportedCurrency } from "@/shared/config/brand";
import {
  formatMoney,
  formatShortDate,
  getCategoryLabel,
  type NumberFormatMode,
} from "@/shared/lib/format";
import { SkeletonBlock } from "@/shared/ui/skeleton";
import { CategoryIconBadge } from "@/features/transactions/components/category-picker-modal";
import type { LedgerTransaction } from "@/features/transactions/types";

interface LedgerTableProps {
  rows: LedgerTransaction[];
  loading: boolean;
  currency: SupportedCurrency;
  numberMode: NumberFormatMode;
  privacyMode: boolean;
  onEdit: (tx: LedgerTransaction) => void;
  onDelete: (tx: LedgerTransaction) => void;
  onAddNew?: () => void;
}

const TYPE_MICRO_LABEL: Record<LedgerTransaction["type"], string> = {
  EXPENSE: "Expense",
  INCOME: "Income",
  INVESTMENT: "Investment",
  TRANSFER: "Transfer",
};

function formatGroupHeading(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return formatShortDate(isoDate);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function LedgerTable({
  rows,
  loading,
  currency,
  numberMode,
  privacyMode,
  onEdit,
  onDelete,
  onAddNew,
}: LedgerTableProps) {
  const dateGroups = useMemo(() => {
    const groups: {
      date: string;
      items: LedgerTransaction[];
      netDelta: number;
    }[] = [];
    const byDate = new Map<string, LedgerTransaction[]>();

    for (const tx of rows) {
      const list = byDate.get(tx.date) ?? [];
      list.push(tx);
      byDate.set(tx.date, list);
    }

    for (const [date, items] of byDate.entries()) {
      const netDelta = items.reduce((sum, tx) => {
        if (tx.type === "INCOME") return sum + tx.amount;
        if (tx.type === "EXPENSE") return sum - tx.amount;
        return sum;
      }, 0);
      groups.push({ date, items, netDelta });
    }
    return groups;
  }, [rows]);

  if (loading && rows.length === 0) {
    return (
      <section className="surface-clay space-y-3 rounded-2xl p-4">
        {[1, 2, 3, 4].map((row) => (
          <div
            key={row}
            className="flex items-center justify-between gap-3 rounded-xl px-2 py-2.5"
          >
            <div className="flex items-center gap-3">
              <SkeletonBlock className="h-8 w-8 rounded-full" />
              <div className="space-y-1.5">
                <SkeletonBlock className="h-3.5 w-44 rounded" />
                <SkeletonBlock className="h-3 w-28 rounded" />
              </div>
            </div>
            <SkeletonBlock className="h-4 w-20 rounded" />
          </div>
        ))}
      </section>
    );
  }

  if (rows.length === 0) {
    return (
      <section className="surface-clay flex flex-col items-center justify-center rounded-2xl px-6 py-12 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--secondary)] text-[var(--muted-foreground)]">
          <Wallet className="h-5 w-5" />
        </span>
        <h2 className="mt-3 font-display text-xl text-[var(--foreground)]">
          No entries found
        </h2>
        <p className="mt-1 max-w-sm text-xs text-[var(--muted-foreground)]">
          Try clearing a filter above or record a fresh expense or income transaction.
        </p>
        {onAddNew ? (
          <button
            type="button"
            onClick={onAddNew}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-medium text-[var(--primary-foreground)] shadow-xs transition-all hover:opacity-95 active:scale-[0.98]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Expense
          </button>
        ) : (
          <Link
            href="/transactions/new?type=EXPENSE"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-medium text-[var(--primary-foreground)] shadow-xs transition-opacity hover:opacity-95"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Expense
          </Link>
        )}
      </section>
    );
  }

  return (
    <div className="space-y-4">
      {dateGroups.map((group) => (
        <section
          key={group.date}
          className="surface-clay overflow-hidden rounded-2xl"
        >
          {/* Date group bar */}
          <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--background)]/70 px-4 py-2.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[var(--foreground)]">
                {formatGroupHeading(group.date)}
              </span>
              <span className="rounded-full bg-[var(--secondary)] px-2 py-0.5 text-[10px] font-medium tabular-nums text-[var(--muted-foreground)]">
                {group.items.length}
              </span>
            </div>

            {group.netDelta !== 0 ? (
              <span
                className={`text-xs font-semibold tabular-nums ${
                  group.netDelta > 0
                    ? "text-[var(--primary)]"
                    : "text-[var(--muted-foreground)]"
                }`}
              >
                {formatMoney(group.netDelta, {
                  currency,
                  mode: numberMode,
                  signed: true,
                  masked: privacyMode,
                })}
              </span>
            ) : null}
          </div>

          {/* Transaction rows */}
          <div className="divide-y divide-[var(--border)]">
            {group.items.map((tx) => {
              const isIn = tx.type === "INCOME";
              const isOut = tx.type === "EXPENSE";
              const signedAmount = isIn ? tx.amount : isOut ? -tx.amount : tx.amount;

              return (
                <div
                  key={tx.id}
                  className="group flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-[var(--background)]/55"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <CategoryIconBadge categoryKey={tx.category} size="md" />

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-semibold text-[var(--foreground)]">
                          {tx.description}
                        </span>
                        {tx.isRecurring ? (
                          <span
                            title="Recurring entry"
                            className="inline-flex items-center gap-0.5 rounded-full bg-[var(--secondary)] px-2 py-0.5 text-[10px] font-medium text-[var(--muted-foreground)]"
                          >
                            <Repeat className="h-2.5 w-2.5" />
                            Recurring
                          </span>
                        ) : null}
                      </div>

                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
                        <span className="font-medium text-[var(--foreground)]/80">
                          {getCategoryLabel(tx.category)}
                        </span>
                        <span>·</span>
                        <span>{tx.accountName}</span>
                        {tx.notes ? (
                          <>
                            <span>·</span>
                            <span className="truncate max-w-[260px]">{tx.notes}</span>
                          </>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <div className="text-right tabular-nums">
                      <p
                        className={`text-sm font-semibold ${
                          isIn
                            ? "text-[var(--primary)]"
                            : isOut
                              ? "text-[var(--destructive)]"
                              : "text-[var(--chart-1)]"
                        }`}
                      >
                        {formatMoney(signedAmount, {
                          currency,
                          mode: numberMode,
                          signed: isIn,
                          masked: privacyMode,
                        })}
                      </p>
                      <p className="text-[10px] font-medium text-[var(--muted-foreground)]">
                        {TYPE_MICRO_LABEL[tx.type]}
                      </p>
                    </div>

                    <div className="flex items-center gap-0.5 opacity-75 transition-opacity group-hover:opacity-100">
                      <button
                        type="button"
                        aria-label={`Edit ${tx.description}`}
                        onClick={() => onEdit(tx)}
                        className="rounded-lg p-1.5 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${tx.description}`}
                        onClick={() => onDelete(tx)}
                        className="rounded-lg p-1.5 text-[var(--muted-foreground)] transition-colors hover:bg-red-500/10 hover:text-[var(--destructive)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
