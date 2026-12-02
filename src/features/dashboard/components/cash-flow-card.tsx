"use client";

import Link from "next/link";
import type { SupportedCurrency } from "@/shared/config/brand";
import { formatMoney, type NumberFormatMode } from "@/shared/lib/format";
import { CardRoot } from "@/shared/ui/card";
import type { DashboardPayload } from "@/features/dashboard/types";

interface CashFlowCardProps {
  currentMonth: string;
  cashFlow: DashboardPayload["cashFlow"];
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
  currency,
  numberMode,
  privacyMode,
}: CashFlowCardProps) {
  const totalVol = cashFlow.inflow + cashFlow.outflow + cashFlow.invested;
  const inPct = totalVol > 0 ? Math.round((cashFlow.inflow / totalVol) * 100) : 0;
  const outPct = totalVol > 0 ? Math.round((cashFlow.outflow / totalVol) * 100) : 0;
  const invPct = totalVol > 0 ? Math.max(0, 100 - inPct - outPct) : 0;

  return (
    <CardRoot>
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
          This Month
        </p>
        <span className="chip-pill tabular-nums text-[var(--terracotta)]">
          {formatMonthPill(currentMonth)}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[var(--border)]/70 bg-[var(--background)]/75 p-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
            In
          </p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-[var(--primary)]">
            {formatMoney(cashFlow.inflow, {
              currency,
              mode: numberMode,
              masked: privacyMode,
            })}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border)]/70 bg-[var(--background)]/75 p-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
            Out
          </p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-[var(--destructive)]">
            {formatMoney(cashFlow.outflow, {
              currency,
              mode: numberMode,
              masked: privacyMode,
            })}
          </p>
          <p className="mt-0.5 text-xs tabular-nums text-[var(--muted-foreground)]">
            +{" "}
            {formatMoney(cashFlow.invested, {
              currency,
              mode: numberMode,
              masked: privacyMode,
            })}{" "}
            invested
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border)]/70 bg-[var(--background)]/75 p-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
            Saved
          </p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-[var(--foreground)]">
            {formatMoney(cashFlow.saved, {
              currency,
              mode: numberMode,
              masked: privacyMode,
            })}
          </p>
          <span className="mt-1 inline-block rounded-full bg-[var(--accent)] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--accent-foreground)]">
            {cashFlow.savingsRatePct.toFixed(0)}% rate
          </span>
        </div>
      </div>

      {totalVol > 0 ? (
        <div className="mt-3.5 flex h-1.5 w-full overflow-hidden rounded-full bg-[var(--secondary)]">
          <div style={{ width: `${inPct}%` }} className="bg-[var(--primary)]" />
          <div style={{ width: `${outPct}%` }} className="bg-[var(--terracotta)]" />
          <div style={{ width: `${invPct}%` }} className="bg-[var(--chart-1)]" />
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-xs font-medium">
        <Link
          href={`/transactions?month=${currentMonth}`}
          className="text-[var(--primary)] hover:underline"
        >
          View ledger →
        </Link>
        <div className="flex items-center gap-4">
          <Link href="/essentials" className="text-[var(--primary)] hover:underline">
            Health check →
          </Link>
          <Link
            href="/wealth-insights"
            className="text-[var(--primary)] hover:underline"
          >
            Insights →
          </Link>
        </div>
      </div>
    </CardRoot>
  );
}
