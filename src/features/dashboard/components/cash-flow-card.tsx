"use client";

import Link from "next/link";
import type { SupportedCurrency } from "@/shared/config/brand";
import { formatMoney, type NumberFormatMode } from "@/shared/lib/format";
import { CardRoot } from "@/shared/ui/card";
import type { DashboardPayload } from "@/features/dashboard/types";

interface CashFlowCardProps {
  currentMonth: string;
  cashFlow: DashboardPayload["cashFlow"];
  hasBudgets?: boolean;
  currency: SupportedCurrency;
  numberMode: NumberFormatMode;
  privacyMode: boolean;
}

function formatMonthPill(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return ym;
  return new Date(Date.UTC(y, m - 1, 1))
    .toLocaleDateString("en-IN", {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    })
    .toUpperCase();
}

export function CashFlowCard({
  currentMonth,
  cashFlow,
  hasBudgets = true,
  currency,
  numberMode,
  privacyMode,
}: CashFlowCardProps) {
  const totalVol = cashFlow.inflow + cashFlow.outflow + cashFlow.invested;
  const inPct = totalVol > 0 ? Math.round((cashFlow.inflow / totalVol) * 100) : 0;
  const outPct = totalVol > 0 ? Math.round((cashFlow.outflow / totalVol) * 100) : 0;
  const invPct = totalVol > 0 ? Math.max(0, 100 - inPct - outPct) : 0;
  const isOverspent = cashFlow.saved < 0;

  return (
    <CardRoot className="rounded-2xl">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
          This Month
        </p>
        <span className="chip-pill tabular-nums text-[var(--terracotta)]">
          {formatMonthPill(currentMonth)}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
            In
          </p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-[var(--primary)]">
            {formatMoney(cashFlow.inflow, {
              currency,
              mode: numberMode,
              masked: privacyMode,
            })}
          </p>
        </div>

        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
            Out
          </p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-[var(--destructive)]">
            {formatMoney(cashFlow.outflow, {
              currency,
              mode: numberMode,
              masked: privacyMode,
            })}
          </p>
          {cashFlow.invested > 0 ? (
            <p className="mt-0.5 text-[11px] tabular-nums text-[var(--muted-foreground)]">
              +{" "}
              {formatMoney(cashFlow.invested, {
                currency,
                mode: numberMode,
                masked: privacyMode,
              })}{" "}
              sip
            </p>
          ) : null}
        </div>

        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
            {isOverspent ? "Overspent" : "Saved"}
          </p>
          <p
            className={`mt-1 text-xl font-semibold tabular-nums ${
              isOverspent ? "text-[var(--destructive)]" : "text-[var(--foreground)]"
            }`}
          >
            {formatMoney(Math.abs(cashFlow.saved), {
              currency,
              mode: numberMode,
              masked: privacyMode,
            })}
          </p>
          {!isOverspent && cashFlow.inflow > 0 ? (
            <span className="mt-1 inline-block rounded-full bg-[var(--accent)] px-2 py-0.5 text-[10px] font-semibold tabular-nums text-[var(--accent-foreground)]">
              {cashFlow.savingsRatePct.toFixed(0)}% rate
            </span>
          ) : null}
        </div>
      </div>

      {totalVol > 0 ? (
        <div className="mt-4 flex h-1.5 w-full overflow-hidden rounded-full bg-[var(--secondary)]">
          <div style={{ width: `${inPct}%` }} className="bg-[var(--primary)]" />
          <div style={{ width: `${outPct}%` }} className="bg-[var(--terracotta)]" />
          <div style={{ width: `${invPct}%` }} className="bg-[var(--chart-1)]" />
        </div>
      ) : null}

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-xs font-medium">
        <Link href="/budget" className="text-[var(--primary)] hover:underline">
          {hasBudgets ? "Budgets →" : "Set a budget →"}
        </Link>
        <Link
          href="/money/insights"
          className="text-[var(--primary)] hover:underline"
        >
          Insights →
        </Link>
      </div>
    </CardRoot>
  );
}
