"use client";

import Link from "next/link";
import type { SupportedCurrency } from "@/shared/config/brand";
import {
  formatMoney,
  formatShortDate,
  getCategoryColor,
  getCategoryLabel,
  type NumberFormatMode,
} from "@/shared/lib/format";
import { CardHeader, CardRoot, CardTitle } from "@/shared/ui/card";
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
    <CardRoot>
      <CardHeader className="mb-3 items-center">
        <CardTitle>Recent Activity</CardTitle>
        <Link
          href="/transactions"
          className="text-xs font-medium text-[var(--primary)] hover:underline"
        >
          All →
        </Link>
      </CardHeader>

      {transactions.length === 0 ? (
        <p className="py-6 text-center text-sm text-[var(--muted-foreground)]">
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
                className="flex items-center justify-between gap-3 py-2.5 text-sm"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: getCategoryColor(tx.category) }}
                    />
                    <p className="truncate font-medium text-[var(--foreground)]">
                      {tx.description}
                    </p>
                  </div>
                  <p className="mt-0.5 pl-4 text-xs text-[var(--muted-foreground)]">
                    {getCategoryLabel(tx.category)} · {tx.accountName} ·{" "}
                    {formatShortDate(tx.date)}
                  </p>
                </div>
                <span
                  className={`shrink-0 font-medium tabular-nums ${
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
