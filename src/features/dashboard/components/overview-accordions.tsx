"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight, Scale, Target, TrendingUp } from "lucide-react";
import type { SupportedCurrency } from "@/shared/config/brand";
import { formatMoney, type NumberFormatMode } from "@/shared/lib/format";
import type { DashboardPayload } from "@/features/dashboard/types";

interface OverviewAccordionsProps {
  data: DashboardPayload;
  currency: SupportedCurrency;
  numberMode: NumberFormatMode;
  privacyMode: boolean;
}

const ASSET_DOT_COLORS: Record<string, string> = {
  EQUITY: "#1E4D8C",
  REAL_ESTATE: "#B7791F",
  DEBT: "#246141",
  COMMODITIES: "#C2593F",
  CASH_SAVINGS: "#0F766E",
  CRYPTO: "#5B4A8A",
  ALTERNATIVES: "#0369A1",
  OTHER: "#475569",
};

export function OverviewAccordions({
  data,
  currency,
  numberMode,
  privacyMode,
}: OverviewAccordionsProps) {
  const [openSections, setOpenSections] = useState({
    wealth: true,
    investments: false,
    goals: true,
  });
  const [holdingFilter, setHoldingFilter] = useState("ALL");

  const toggle = (key: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const grossTotal = data.totalAssets + data.totalLiabilities;
  const assetsPct = grossTotal > 0 ? Math.round((data.totalAssets / grossTotal) * 100) : 100;
  const liabilitiesPct = grossTotal > 0 ? Math.max(0, 100 - assetsPct) : 0;

  const holdingCategories = useMemo(() => {
    const map = new Map<string, string>();
    for (const h of data.investments.holdings) {
      if (!map.has(h.category)) map.set(h.category, h.categoryLabel);
    }
    return Array.from(map.entries());
  }, [data.investments.holdings]);

  const visibleHoldings = useMemo(() => {
    if (holdingFilter === "ALL") return data.investments.holdings.slice(0, 4);
    return data.investments.holdings
      .filter((h) => h.category === holdingFilter)
      .slice(0, 4);
  }, [data.investments.holdings, holdingFilter]);

  const positiveInv = data.investments.gain >= 0;

  return (
    <div className="space-y-3.5">
      {/* 1. Collapsible Wealth Accordion */}
      <section className="surface-clay overflow-hidden rounded-2xl">
        <button
          type="button"
          onClick={() => toggle("wealth")}
          aria-expanded={openSections.wealth}
          className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-[var(--background)]/55"
        >
          <div className="flex items-center gap-2.5">
            {openSections.wealth ? (
              <ChevronDown className="h-4 w-4 text-[var(--muted-foreground)]" />
            ) : (
              <ChevronRight className="h-4 w-4 text-[var(--muted-foreground)]" />
            )}
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-foreground)]">
              <Scale className="h-3.5 w-3.5" />
            </span>
            <span className="text-sm font-semibold text-[var(--foreground)]">
              Wealth
            </span>
          </div>

          <span className="text-xs font-semibold tabular-nums text-[var(--muted-foreground)]">
            {formatMoney(data.netWorth, {
              currency,
              mode: numberMode,
              masked: privacyMode,
            })}
          </span>
        </button>

        {openSections.wealth ? (
          <div className="space-y-4 border-t border-[var(--border)] px-5 py-4">
            {/* Full-width Assets vs Liabilities ratio bar */}
            <div>
              <div className="flex h-2 w-full overflow-hidden rounded-full bg-[var(--secondary)]">
                <div
                  style={{ width: `${assetsPct}%` }}
                  className="h-full bg-[var(--primary)] transition-all duration-300"
                />
                {liabilitiesPct > 0 ? (
                  <div
                    style={{ width: `${liabilitiesPct}%` }}
                    className="h-full bg-[var(--destructive)] transition-all duration-300"
                  />
                ) : null}
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider tabular-nums">
                <span className="text-[var(--primary)]">{assetsPct}% Assets</span>
                <span className="text-[var(--destructive)]">
                  {liabilitiesPct}% Liabilities
                </span>
              </div>
            </div>

            {/* Dual Assets / Liabilities Tinted Cards */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-[var(--primary)]/20 bg-[var(--accent)]/45 p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--primary)]">
                      Assets
                    </span>
                    <span className="rounded-full bg-[var(--card)]/80 px-2 py-0.5 text-[10px] font-medium tabular-nums text-[var(--muted-foreground)]">
                      {data.counts.assets}
                    </span>
                  </div>
                  <span className="text-lg font-semibold tabular-nums text-[var(--foreground)]">
                    {formatMoney(data.totalAssets, {
                      currency,
                      mode: numberMode,
                      masked: privacyMode,
                    })}
                  </span>
                </div>

                {data.assetBreakdown.length === 0 ? (
                  <div className="py-5 text-center text-xs text-[var(--muted-foreground)]">
                    No assets recorded yet.{" "}
                    <Link href="/assets?new=1" className="text-[var(--primary)] underline">
                      Add asset →
                    </Link>
                  </div>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    {data.assetBreakdown.slice(0, 4).map((row) => {
                      const pct =
                        data.totalAssets > 0 ? (row.amount / data.totalAssets) * 100 : 0;
                      const dotColor = ASSET_DOT_COLORS[row.category] ?? "#246141";
                      return (
                        <div key={row.category}>
                          <div className="flex items-center justify-between text-xs">
                            <span className="inline-flex items-center gap-2 font-medium text-[var(--foreground)]">
                              <span
                                style={{ backgroundColor: dotColor }}
                                className="h-2 w-2 rounded-full"
                              />
                              {row.label}
                            </span>
                            <span className="font-semibold tabular-nums text-[var(--foreground)]">
                              {formatMoney(row.amount, {
                                currency,
                                mode: numberMode,
                                masked: privacyMode,
                              })}
                            </span>
                          </div>
                          <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[var(--card)]/75">
                            <div
                              style={{
                                width: `${Math.min(100, Math.max(4, pct))}%`,
                                backgroundColor: dotColor,
                              }}
                              className="h-full rounded-full"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-[var(--terracotta)]/20 bg-[var(--terracotta-soft)]/50 p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--destructive)]">
                      Liabilities
                    </span>
                    <span className="rounded-full bg-[var(--card)]/80 px-2 py-0.5 text-[10px] font-medium tabular-nums text-[var(--muted-foreground)]">
                      {data.counts.liabilities}
                    </span>
                  </div>
                  <span className="text-lg font-semibold tabular-nums text-[var(--destructive)]">
                    {formatMoney(data.totalLiabilities, {
                      currency,
                      mode: numberMode,
                      masked: privacyMode,
                    })}
                  </span>
                </div>

                {data.liabilityBreakdown.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-6 text-center">
                    <p className="text-xs text-[var(--muted-foreground)]">
                      No debts tracked
                    </p>
                    <Link
                      href="/liabilities?new=1"
                      className="mt-1 text-xs font-medium text-[var(--primary)] hover:underline"
                    >
                      Add liability →
                    </Link>
                  </div>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    {data.liabilityBreakdown.slice(0, 4).map((row) => {
                      const pct =
                        data.totalLiabilities > 0
                          ? (row.amount / data.totalLiabilities) * 100
                          : 0;
                      return (
                        <div key={row.type}>
                          <div className="flex items-center justify-between text-xs">
                            <span className="inline-flex items-center gap-2 font-medium text-[var(--foreground)]">
                              <span className="h-2 w-2 rounded-full bg-[var(--terracotta)]" />
                              {row.label}
                            </span>
                            <span className="font-semibold tabular-nums text-[var(--foreground)]">
                              {formatMoney(row.amount, {
                                currency,
                                mode: numberMode,
                                masked: privacyMode,
                              })}
                            </span>
                          </div>
                          <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[var(--card)]/75">
                            <div
                              style={{
                                width: `${Math.min(100, Math.max(4, pct))}%`,
                              }}
                              className="h-full rounded-full bg-[var(--terracotta)]"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[var(--muted-foreground)]">
              <Link href="/accounts" className="hover:text-[var(--foreground)]">
                Accounts →
              </Link>
              <Link href="/assets" className="hover:text-[var(--foreground)]">
                All assets →
              </Link>
              <Link href="/liabilities" className="hover:text-[var(--foreground)]">
                All liabilities →
              </Link>
            </div>
          </div>
        ) : null}
      </section>

      {/* 2. Collapsible Investments Accordion */}
      <section className="surface-clay overflow-hidden rounded-2xl">
        <button
          type="button"
          onClick={() => toggle("investments")}
          aria-expanded={openSections.investments}
          className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-[var(--background)]/55"
        >
          <div className="flex items-center gap-2.5">
            {openSections.investments ? (
              <ChevronDown className="h-4 w-4 text-[var(--muted-foreground)]" />
            ) : (
              <ChevronRight className="h-4 w-4 text-[var(--muted-foreground)]" />
            )}
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-blue-500/12 text-[#1E4D8C] dark:text-[#5A8FD6]">
              <TrendingUp className="h-3.5 w-3.5" />
            </span>
            <span className="text-sm font-semibold text-[var(--foreground)]">
              Investments
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold tabular-nums">
            <span
              className={
                positiveInv ? "text-[var(--primary)]" : "text-[var(--destructive)]"
              }
            >
              {formatMoney(data.investments.gain, {
                currency,
                mode: numberMode,
                signed: true,
                masked: privacyMode,
              })}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] ${
                positiveInv
                  ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                  : "bg-red-500/12 text-[var(--destructive)]"
              }`}
            >
              {positiveInv ? "↗ +" : "↘ "}
              {data.investments.gainPct.toFixed(1)}%
            </span>
          </div>
        </button>

        {openSections.investments ? (
          <div className="space-y-4 border-t border-[var(--border)] px-5 py-4">
            {/* Performance Hero */}
            <div
              className={`rounded-2xl border p-4 ${
                positiveInv
                  ? "border-[var(--primary)]/25 bg-[var(--accent)]/45"
                  : "border-[var(--terracotta)]/25 bg-[var(--terracotta-soft)]/50"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--primary)]">
                  Performance
                </span>
                <Link
                  href="/wealth-insights"
                  className="text-xs font-medium text-[var(--primary)] hover:underline"
                >
                  Details →
                </Link>
              </div>

              <div className="mt-2 flex flex-wrap items-baseline gap-2 tabular-nums">
                <span
                  className={`font-display text-2xl ${
                    positiveInv ? "text-[var(--primary)]" : "text-[var(--destructive)]"
                  }`}
                >
                  {formatMoney(data.investments.gain, {
                    currency,
                    mode: numberMode,
                    signed: true,
                    masked: privacyMode,
                  })}
                </span>
                <span
                  className={`text-xs font-semibold ${
                    positiveInv ? "text-[var(--primary)]" : "text-[var(--destructive)]"
                  }`}
                >
                  ({positiveInv ? "+" : ""}
                  {data.investments.gainPct.toFixed(1)}%)
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3 border-t border-[var(--border)]/70 pt-3 text-xs tabular-nums">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                    Invested
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-[var(--foreground)]">
                    {formatMoney(data.investments.investedTotal, {
                      currency,
                      mode: numberMode,
                      masked: privacyMode,
                    })}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                    Current Value
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-[var(--foreground)]">
                    {formatMoney(data.investments.currentTotal, {
                      currency,
                      mode: numberMode,
                      masked: privacyMode,
                    })}
                  </p>
                </div>
              </div>
            </div>

            {/* Top Holdings */}
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)]/55 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Top Holdings
                </span>
                <Link
                  href="/assets"
                  className="text-xs font-medium text-[var(--primary)] hover:underline"
                >
                  All assets →
                </Link>
              </div>

              {data.investments.holdings.length === 0 ? (
                <p className="py-4 text-center text-xs text-[var(--muted-foreground)]">
                  No investment holdings recorded yet.
                </p>
              ) : (
                <>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setHoldingFilter("ALL")}
                      className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                        holdingFilter === "ALL"
                          ? "bg-[var(--foreground)] text-[var(--card)]"
                          : "bg-[var(--secondary)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                      }`}
                    >
                      All
                    </button>
                    {holdingCategories.map(([catKey, label]) => (
                      <button
                        key={catKey}
                        type="button"
                        onClick={() => setHoldingFilter(catKey)}
                        className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                          holdingFilter === catKey
                            ? "bg-[var(--foreground)] text-[var(--card)]"
                            : "bg-[var(--secondary)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {visibleHoldings.map((h) => {
                      const pos = h.gainPct >= 0;
                      return (
                        <div
                          key={h.id}
                          className="rounded-xl border border-[var(--border)] bg-[var(--card)] px-3.5 py-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="truncate text-xs font-semibold text-[var(--foreground)]">
                              {h.name}
                            </p>
                            <span
                              className={`shrink-0 text-[11px] font-medium tabular-nums ${
                                pos
                                  ? "text-[var(--primary)]"
                                  : "text-[var(--destructive)]"
                              }`}
                            >
                              {pos ? "+" : ""}
                              {h.gainPct.toFixed(1)}%
                            </span>
                          </div>
                          <p className="mt-1 text-sm font-semibold tabular-nums text-[var(--foreground)]">
                            {formatMoney(h.currentValue, {
                              currency,
                              mode: numberMode,
                              masked: privacyMode,
                            })}
                          </p>
                          <span className="mt-1.5 inline-block rounded-md bg-[var(--secondary)] px-2 py-0.5 text-[10px] font-medium text-[var(--muted-foreground)]">
                            {h.subType}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>
        ) : null}
      </section>

      {/* 3. Collapsible Goals Accordion */}
      <section className="surface-clay overflow-hidden rounded-2xl">
        <button
          type="button"
          onClick={() => toggle("goals")}
          aria-expanded={openSections.goals}
          className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-[var(--background)]/55"
        >
          <div className="flex items-center gap-2.5">
            {openSections.goals ? (
              <ChevronDown className="h-4 w-4 text-[var(--muted-foreground)]" />
            ) : (
              <ChevronRight className="h-4 w-4 text-[var(--muted-foreground)]" />
            )}
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[var(--terracotta-soft)] text-[var(--terracotta)]">
              <Target className="h-3.5 w-3.5" />
            </span>
            <span className="text-sm font-semibold text-[var(--foreground)]">
              Goals
            </span>
            <span className="rounded-full bg-[var(--secondary)] px-2 py-0.5 text-[10px] font-semibold tabular-nums text-[var(--muted-foreground)]">
              {data.goals.length}
            </span>
          </div>

          {data.goals.length > 0 ? (
            data.goalsOffTrackCount > 0 ? (
              <span className="rounded-full border border-amber-500/25 bg-amber-500/12 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#953D00] dark:text-[#FCBB00]">
                {data.goalsOffTrackCount} Off-Track
              </span>
            ) : (
              <span className="rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--accent-foreground)]">
                On Track
              </span>
            )
          ) : null}
        </button>

        {openSections.goals ? (
          <div className="space-y-4 border-t border-[var(--border)] px-5 py-4">
            {data.goals.length === 0 ? (
              <div className="py-4 text-center text-xs text-[var(--muted-foreground)]">
                No financial goals added yet.{" "}
                <Link href="/goals" className="font-medium text-[var(--primary)] underline">
                  Create first goal →
                </Link>
              </div>
            ) : (
              <div className="space-y-3.5">
                {data.goals.slice(0, 4).map((goal) => {
                  const statusLabel =
                    goal.status === "ACHIEVED"
                      ? "Achieved"
                      : goal.status === "BEHIND"
                        ? "Off track"
                        : "On track";

                  return (
                    <div key={goal.id} className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[var(--foreground)]">
                            {goal.name}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              goal.status === "ACHIEVED"
                                ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                                : goal.status === "BEHIND"
                                  ? "bg-amber-500/15 text-[#953D00] dark:text-[#FCBB00]"
                                  : "bg-blue-500/12 text-[#1E4D8C] dark:text-[#5A8FD6]"
                            }`}
                          >
                            {statusLabel}
                          </span>
                        </div>
                        <span className="font-medium tabular-nums text-[var(--muted-foreground)]">
                          {formatMoney(goal.targetAmount, {
                            currency,
                            mode: numberMode,
                            masked: privacyMode,
                          })}{" "}
                          by {goal.targetDate}
                        </span>
                      </div>

                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--secondary)]">
                        <div
                          style={{ width: `${goal.progressPct}%` }}
                          className={`h-full rounded-full transition-all duration-300 ${
                            goal.status === "BEHIND"
                              ? "bg-[#953D00] dark:bg-[#FCBB00]"
                              : "bg-[var(--primary)]"
                          }`}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11px] tabular-nums text-[var(--muted-foreground)]">
                        <span>{goal.progressPct.toFixed(0)}% complete</span>
                        <span>
                          {goal.status === "ACHIEVED"
                            ? "Target funded"
                            : `invest ${formatMoney(goal.requiredMonthly, {
                                currency,
                                mode: numberMode,
                                masked: privacyMode,
                              })}/mo`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex justify-end border-t border-[var(--border)] pt-2.5">
              <Link
                href="/goals"
                className="text-xs font-medium text-[var(--primary)] hover:underline"
              >
                Manage →
              </Link>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
