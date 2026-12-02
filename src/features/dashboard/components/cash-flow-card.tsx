"use client";

import Link from "next/link";
import type { SupportedCurrency } from "@/shared/config/brand";
import { formatMoney, type NumberFormatMode } from "@/shared/lib/format";
import { CardDescription, CardHeader, CardRoot, CardTitle } from "@/shared/ui/card";
import type { DashboardPayload } from "@/features/dashboard/types";

interface CashFlowCardProps {
  currentMonth: string;
  cashFlow: DashboardPayload["cashFlow"];
  currency: SupportedCurrency;
  numberMode: NumberFormatMode;
}

export function CashFlowCard({
  currentMonth,
  cashFlow,
  currency,
  numberMode,
}: CashFlowCardProps) {
  const denominator = Math.max(cashFlow.inflow, 1);
  const outShare = Math.min(100, Math.max(0, (cashFlow.outflow / denominator) * 100));
  const invShare = Math.min(
    100 - outShare,
    Math.max(0, (cashFlow.invested / denominator) * 100)
  );

  return (
    <CardRoot>
      <CardHeader>
        <div>
          <CardTitle>This Month Cash Flow</CardTitle>
          <CardDescription>
            Period {currentMonth} ·{" "}
            <span className="tabular-nums">{cashFlow.savingsRatePct.toFixed(0)}%</span>{" "}
            savings rate before investments
          </CardDescription>
        </div>
        <Link
          href={`/transactions?month=${currentMonth}`}
          className="text-xs font-medium text-[var(--primary)] hover:underline"
        >
          Inspect month →
        </Link>
      </CardHeader>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--background)] p-3">
          <p className="text-[11px] uppercase tracking-wide text-[var(--muted-foreground)]">
            Money In
          </p>
          <p className="mt-1 text-lg font-semibold tabular-nums text-[var(--primary)]">
            {formatMoney(cashFlow.inflow, { currency, mode: numberMode })}
          </p>
        </div>
        <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--background)] p-3">
          <p className="text-[11px] uppercase tracking-wide text-[var(--muted-foreground)]">
            Money Out
          </p>
          <p className="mt-1 text-lg font-semibold tabular-nums text-[var(--destructive)]">
            {formatMoney(cashFlow.outflow, { currency, mode: numberMode })}
          </p>
        </div>
        <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--background)] p-3">
          <p className="text-[11px] uppercase tracking-wide text-[var(--muted-foreground)]">
            Invested
          </p>
          <p className="mt-1 text-lg font-semibold tabular-nums text-[var(--chart-1)]">
            {formatMoney(cashFlow.invested, { currency, mode: numberMode })}
          </p>
        </div>
        <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--background)] p-3">
          <p className="text-[11px] uppercase tracking-wide text-[var(--muted-foreground)]">
            Net Saved
          </p>
          <p className="mt-1 text-lg font-semibold tabular-nums text-[var(--foreground)]">
            {formatMoney(cashFlow.saved, { currency, mode: numberMode })}
          </p>
        </div>
      </div>

      <div className="mt-4">
        <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--secondary)]">
          <div
            style={{ width: `${outShare}%` }}
            className="bg-[var(--destructive)] transition-all"
            title="Expenses share of income"
          />
          <div
            style={{ width: `${invShare}%` }}
            className="bg-[var(--chart-1)] transition-all"
            title="Investments share of income"
          />
          <div className="flex-1 bg-[var(--primary)]" title="Remaining saved cash" />
        </div>
        <div className="mt-2 flex flex-wrap gap-4 text-[11px] text-[var(--muted-foreground)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--destructive)]" />
            Expenses
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--chart-1)]" />
            Invested
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--primary)]" />
            Retained cash
          </span>
        </div>
      </div>
    </CardRoot>
  );
}
