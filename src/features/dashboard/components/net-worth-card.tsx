"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { TrendingDown, TrendingUp } from "lucide-react";
import type { SupportedCurrency } from "@/shared/config/brand";
import {
  convertFromInr,
  formatMoney,
  formatMonthLabel,
  formatShortDate,
  type NumberFormatMode,
} from "@/shared/lib/format";
import { CardRoot } from "@/shared/ui/card";
import { ChartSkeleton } from "@/shared/ui/chart-skeleton";
import type { DashboardPayload } from "@/features/dashboard/types";

const NetWorthChart = dynamic(
  () => import("@/features/dashboard/components/net-worth-chart"),
  {
    ssr: false,
    loading: () => <ChartSkeleton className="mt-4 h-44" />,
  }
);

interface NetWorthCardProps {
  netWorth: number;
  netWorthDelta: number;
  netWorthDeltaPct: number;
  snapshots: DashboardPayload["snapshots"];
  counts: DashboardPayload["counts"];
  currency: SupportedCurrency;
  numberMode: NumberFormatMode;
  privacyMode: boolean;
}

export function NetWorthCard({
  netWorth,
  netWorthDelta,
  netWorthDeltaPct,
  snapshots,
  counts,
  currency,
  numberMode,
  privacyMode,
}: NetWorthCardProps) {
  const positiveDelta = netWorthDelta >= 0;
  const chartSeries = snapshots.map((s) => ({
    label: formatMonthLabel(s.date),
    rawDate: s.date,
    value: Math.round(convertFromInr(s.netWorth, currency)),
    inrValue: s.netWorth,
  }));

  const firstDate = snapshots[0]?.date;
  const lastDate = snapshots[snapshots.length - 1]?.date;

  return (
    <CardRoot>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
            Net Worth · {currency}
          </p>
          <h1 className="mt-1.5 font-display text-4xl tracking-tight tabular-nums text-[var(--foreground)]">
            {formatMoney(netWorth, {
              currency,
              mode: numberMode,
              masked: privacyMode,
            })}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
            {positiveDelta ? (
              <TrendingUp className="h-3.5 w-3.5 text-[var(--primary)]" />
            ) : (
              <TrendingDown className="h-3.5 w-3.5 text-[var(--destructive)]" />
            )}
            <span
              className={`font-semibold tabular-nums ${
                positiveDelta ? "text-[var(--primary)]" : "text-[var(--destructive)]"
              }`}
            >
              {formatMoney(netWorthDelta, {
                currency,
                mode: numberMode,
                signed: true,
                masked: privacyMode,
              })}{" "}
              ({positiveDelta ? "+" : ""}
              {netWorthDeltaPct.toFixed(1)}%)
            </span>
            <span className="text-[var(--muted-foreground)]">vs last snapshot</span>
          </div>
        </div>

        <span className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--background)] px-2.5 py-1 text-[11px] text-[var(--muted-foreground)]">
          {counts.accounts} accounts · {counts.assets} holdings
        </span>
      </div>

      {chartSeries.length === 0 ? (
        <div className="mt-4 flex h-44 items-center justify-center rounded-[var(--radius)] border border-dashed border-[var(--border)] bg-[var(--background)] px-4 text-center text-xs text-[var(--muted-foreground)]">
          No snapshots recorded yet. Add your accounts or assets, then record a snapshot to track net worth over time.
        </div>
      ) : (
        <NetWorthChart
          series={chartSeries}
          currency={currency}
          numberMode={numberMode}
        />
      )}

      <div className="mt-2 flex items-center justify-between text-[11px] uppercase tracking-wide text-[var(--muted-foreground)]">
        <span>{firstDate ? formatShortDate(firstDate) : ""}</span>
        <span>{lastDate ? formatShortDate(lastDate) : ""}</span>
      </div>

      <div className="mt-2 flex justify-end border-t border-[var(--border)] pt-2.5">
        <Link
          href="/wealth-insights?tab=snapshots"
          className="text-xs font-medium text-[var(--primary)] hover:underline"
        >
          View history →
        </Link>
      </div>
    </CardRoot>
  );
}
