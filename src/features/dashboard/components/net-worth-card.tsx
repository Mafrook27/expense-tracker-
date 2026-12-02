"use client";

import dynamic from "next/dynamic";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import type { SupportedCurrency } from "@/shared/config/brand";
import {
  convertFromInr,
  formatMoney,
  formatMonthLabel,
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
}

export function NetWorthCard({
  netWorth,
  netWorthDelta,
  netWorthDeltaPct,
  snapshots,
  counts,
  currency,
  numberMode,
}: NetWorthCardProps) {
  const positiveDelta = netWorthDelta >= 0;
  const chartSeries = snapshots.map((s) => ({
    label: formatMonthLabel(s.date),
    rawDate: s.date,
    value: Math.round(convertFromInr(s.netWorth, currency)),
    inrValue: s.netWorth,
  }));

  return (
    <CardRoot>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--muted-foreground)]">
            Net Worth · {currency}
          </p>
          <div className="mt-1 flex flex-wrap items-baseline gap-3">
            <h1 className="font-display text-4xl tracking-tight tabular-nums text-[var(--foreground)]">
              {formatMoney(netWorth, { currency, mode: numberMode })}
            </h1>
            <span
              className={`inline-flex items-center gap-1 rounded-[var(--radius)] px-2 py-0.5 text-xs font-medium tabular-nums ${
                positiveDelta
                  ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                  : "bg-red-500/10 text-[var(--destructive)]"
              }`}
            >
              {positiveDelta ? (
                <ArrowUpRight className="h-3.5 w-3.5" />
              ) : (
                <ArrowDownRight className="h-3.5 w-3.5" />
              )}
              {formatMoney(netWorthDelta, {
                currency,
                mode: numberMode,
                signed: true,
              })}{" "}
              ({positiveDelta ? "+" : ""}
              {netWorthDeltaPct.toFixed(1)}%) vs last snapshot
            </span>
          </div>
        </div>

        <div className="text-right text-xs text-[var(--muted-foreground)]">
          <p>
            {counts.accounts} accounts · {counts.assets} assets
          </p>
          <p className="mt-0.5">{counts.transactions} ledger entries</p>
        </div>
      </div>

      <NetWorthChart
        series={chartSeries}
        currency={currency}
        numberMode={numberMode}
      />
    </CardRoot>
  );
}
