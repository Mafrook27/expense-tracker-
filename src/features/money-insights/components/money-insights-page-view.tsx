"use client";

import React, { useCallback, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { MONEY_TABS } from "@/shared/config/navigation";
import { formatMoney, formatShortDate } from "@/shared/lib/format";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { AppShell } from "@/shared/ui/app-shell";
import { SectionTabs } from "@/shared/ui/section-tabs";
import { ChartCardSkeleton } from "@/shared/ui/skeleton";
import { CategoryIconBadge } from "@/features/transactions/components/category-picker-modal";
import type { MoneyInsightsPayload } from "@/features/money-insights/types";

const CashflowTrendChart = dynamic(
  () => import("@/features/money-insights/components/cashflow-trend-chart"),
  {
    ssr: false,
    loading: () => <ChartCardSkeleton heightClass="h-72" />,
  }
);

export function MoneyInsightsPageView({
  initialData,
}: {
  initialData: MoneyInsightsPayload;
}) {
  const {
    state: { currency, numberMode, privacyMode },
  } = usePreferences();

  const [data, setData] = useState<MoneyInsightsPayload>(initialData);

  const reload = useCallback(async () => {
    const res = await fetch("/api/money-insights", { cache: "no-store" });
    if (!res.ok) return;
    const next: MoneyInsightsPayload = await res.json();
    setData(next);
  }, []);

  return (
    <AppShell onDataReset={reload}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl text-[var(--foreground)]">
              Money Insights
            </h1>
            <p className="text-xs text-[var(--muted-foreground)]">
              6-month income, spending patterns, and recurring cash flow velocity
            </p>
          </div>
          <Link
            href="/transactions"
            className="rounded-xl border border-[var(--border)] bg-[var(--card)] px-3.5 py-2 text-xs font-medium text-[var(--foreground)] shadow-2xs transition-colors hover:bg-[var(--secondary)]"
          >
            View Ledger →
          </Link>
        </div>

        <SectionTabs tabs={MONEY_TABS} />

        {/* Unified 4-Metric Averages Card */}
        <section className="surface-clay rounded-2xl p-5">
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
            Monthly Cash Flow Averages
          </p>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
                Avg Inflow / mo
              </p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-[var(--primary)]">
                {formatMoney(data.summary.avgInflow, {
                  currency,
                  mode: numberMode,
                  masked: privacyMode,
                })}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
                Avg Outflow / mo
              </p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-[var(--terracotta)]">
                {formatMoney(data.summary.avgOutflow, {
                  currency,
                  mode: numberMode,
                  masked: privacyMode,
                })}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
                Avg Savings Rate
              </p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-[var(--foreground)]">
                {data.summary.avgSavingsRate.toFixed(0)}%
              </p>
            </div>

            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
                Recurring Outflow Share
              </p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-[var(--chart-1)]">
                {data.summary.recurringSharePct.toFixed(0)}%
              </p>
            </div>
          </div>
        </section>

        {/* ECharts Cash Flow Trend */}
        <section className="surface-clay rounded-2xl p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl text-[var(--foreground)]">
                6-Month Cash Flow Trend
              </h2>
              <p className="text-xs text-[var(--muted-foreground)]">
                Inflow vs. Outflow vs. Investments with net monthly savings line
              </p>
            </div>
          </div>
          <CashflowTrendChart
            series={data.monthlySeries}
            currency={currency}
            numberMode={numberMode}
          />
        </section>

        {/* Category Breakdown + Top Expenses */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <section className="surface-clay rounded-2xl p-5 lg:col-span-7">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-display text-xl text-[var(--foreground)]">
                Spend Breakdown (6M)
              </h2>
              <span className="chip-pill tabular-nums">
                {formatMoney(data.summary.totalSixMonthOutflow, {
                  currency,
                  mode: numberMode,
                  masked: privacyMode,
                })}
              </span>
            </div>

            {data.categoryBreakdown.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--muted-foreground)]">
                No expense transactions recorded in the last 6 months.
              </p>
            ) : (
              <div className="space-y-3">
                {data.categoryBreakdown.slice(0, 8).map((cat) => (
                  <div key={cat.category} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex min-w-0 items-center gap-2">
                        <CategoryIconBadge categoryKey={cat.category} size="sm" />
                        <span className="truncate font-medium text-[var(--foreground)]">
                          {cat.label}
                        </span>
                        <span className="text-[11px] tabular-nums text-[var(--muted-foreground)]">
                          ({cat.txCount})
                        </span>
                      </div>
                      <div className="shrink-0 tabular-nums">
                        <span className="font-semibold text-[var(--foreground)]">
                          {formatMoney(cat.amount, {
                            currency,
                            mode: numberMode,
                            masked: privacyMode,
                          })}
                        </span>
                        <span className="ml-1.5 text-[11px] text-[var(--muted-foreground)]">
                          {cat.sharePct.toFixed(0)}%
                        </span>
                      </div>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--secondary)]">
                      <div
                        style={{
                          width: `${Math.min(100, Math.max(2, cat.sharePct))}%`,
                          backgroundColor: cat.color,
                        }}
                        className="h-full rounded-full transition-all duration-300"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="surface-clay rounded-2xl p-5 lg:col-span-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-display text-xl text-[var(--foreground)]">
                Largest Outflows (90D)
              </h2>
            </div>

            {data.topExpenses.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--muted-foreground)]">
                No recent outflows in the past 90 days.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {data.topExpenses.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <CategoryIconBadge categoryKey={tx.category} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[var(--foreground)]">
                          {tx.description}
                        </p>
                        <p className="text-[11px] text-[var(--muted-foreground)]">
                          {formatShortDate(tx.date)} · {tx.accountName}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-xs font-semibold tabular-nums text-[var(--destructive)]">
                      {formatMoney(-tx.amount, {
                        currency,
                        mode: numberMode,
                        masked: privacyMode,
                      })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
