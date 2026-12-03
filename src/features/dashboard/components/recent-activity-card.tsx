"use client";

import Link from "next/link";
import type { SupportedCurrency } from "@/shared/config/brand";
import {
  formatMoney,
  formatShortDate,
  getCategoryLabel,
  type NumberFormatMode,
} from "@/shared/lib/format";
import { CardHeader, CardRoot, CardTitle } from "@/shared/ui/card";
import { CategoryIconBadge } from "@/features/transactions/components/category-picker-modal";
import type { DashboardPayload } from "@/features/dashboard/types";

interface RecentActivityCardProps {
  transactions: DashboardPayload["recentTransactions"];
  currency: SupportedCurrency;
  numberMode: NumberFormatMode;
  privacyMode: boolean;
}

export function RecentActivityCard({
  transactions,
  currency,
  numberMode,
  privacyMode,
}: RecentActivityCardProps) {
  return (
    <CardRoot className="rounded-2xl">
      <CardHeader className="mb-3 items-center">
        <CardTitle className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)] font-sans">
          Recent Activity
        </CardTitle>
        <Link
          href="/transactions"
          className="text-xs font-medium text-[var(--primary)] hover:underline"
        >
          All →
        </Link>
      </CardHeader>

      {transactions.length === 0 ? (
        <p className="py-6 text-center text-xs text-[var(--muted-foreground)]">
          No transactions yet. Log your first entry to begin.
        </p>
      ) : (
        <ul className="divide-y divide-[var(--border)]">
          {transactions.map((tx) => {
            const isIn = tx.type === "INCOME";
            const isOut = tx.type === "EXPENSE";
            const signedVal = isIn ? tx.amount : isOut ? -tx.amount : tx.amount;
            return (
              <li
                key={tx.id}
                className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0 text-sm"
              >
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <CategoryIconBadge categoryKey={tx.category} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-[var(--foreground)]">
                      {tx.description}
                    </p>
                    <p className="truncate text-[11px] text-[var(--muted-foreground)]">
                      {getCategoryLabel(tx.category)} · {tx.accountName} ·{" "}
                      {formatShortDate(tx.date)}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 text-xs font-semibold tabular-nums ${
                    isIn
                      ? "text-[var(--primary)]"
                      : isOut
                        ? "text-[var(--foreground)]"
                        : "text-[var(--chart-1)]"
                  }`}
                >
                  {formatMoney(signedVal, {
                    currency,
                    mode: numberMode,
                    signed: isIn,
                    masked: privacyMode,
                  })}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </CardRoot>
  );
}
