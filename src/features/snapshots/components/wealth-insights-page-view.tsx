"use client";

import React, { useCallback, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  HiOutlineCamera,
  HiOutlineChevronRight,
  HiOutlinePencil,
  HiOutlinePlus,
  HiOutlineTrash,
} from "react-icons/hi2";
import { toast } from "sonner";
import { WEALTH_TABS } from "@/shared/config/navigation";
import { formatMoney, formatShortDate } from "@/shared/lib/format";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { AppShell, type QuickAddKind } from "@/shared/ui/app-shell";
import { CardHeader, CardRoot, CardTitle } from "@/shared/ui/card";
import { SectionTabs } from "@/shared/ui/section-tabs";
import { SkeletonBlock } from "@/shared/ui/skeleton";
import type { SnapshotChartMetric } from "@/features/snapshots/components/snapshot-history-chart";
import { SnapshotModal } from "@/features/snapshots/components/snapshot-modal";
import type {
  PortfolioInsightsPayload,
  SnapshotItem,
} from "@/features/snapshots/types";

const SnapshotHistoryChart = dynamic(
  () => import("@/features/snapshots/components/snapshot-history-chart"),
  {
    ssr: false,
    loading: () => <SkeletonBlock className="mt-4 h-60 w-full rounded-lg" />,
  }
);

const CLASS_SEGMENT_COLORS = [
  "#334155",
  "#2563EB",
  "#246141",
  "#D97706",
  "#7C3AED",
  "#C2593F",
  "#64748B",
];

interface WealthInsightsPageViewProps {
  initialData: PortfolioInsightsPayload;
  initialTab?: "investments" | "snapshots";
  initialOpenNew?: boolean;
}

export function WealthInsightsPageView({
  initialData,
  initialTab = "investments",
  initialOpenNew = false,
}: WealthInsightsPageViewProps) {
  const router = useRouter();
  const {
    state: { currency, numberMode, privacyMode },
  } = usePreferences();

  const [data, setData] = useState<PortfolioInsightsPayload>(initialData);
  const [activeTab, setActiveTab] = useState<"investments" | "snapshots">(initialTab);
  const [metric, setMetric] = useState<SnapshotChartMetric>("netWorth");

  const [modalOpen, setModalOpen] = useState(initialOpenNew);
  const [modalMode, setModalMode] = useState<"live" | "manual" | "edit">("live");
  const [editing, setEditing] = useState<SnapshotItem | null>(null);

  const reload = useCallback(async () => {
    const res = await fetch("/api/snapshots", { cache: "no-store" });
    if (!res.ok) return;
    const json = await res.json();
    setData(json);
  }, []);

  const handleDeleteSnapshot = async (snap: SnapshotItem) => {
    try {
      const res = await fetch(`/api/snapshots/${snap.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      toast.success("Snapshot removed");
      await reload();
    } catch {
      toast.error("Could not delete snapshot");
    }
  };

  const handleQuickAdd = (kind: QuickAddKind) => {
    if (kind === "snapshot") {
      setActiveTab("snapshots");
      setEditing(null);
      setModalMode("live");
      setModalOpen(true);
    } else if (kind === "expense") router.push("/transactions/new?type=EXPENSE");
    else if (kind === "income") router.push("/transactions/new?type=INCOME");
    else if (kind === "asset") router.push("/assets/new");
    else if (kind === "liability") router.push("/liabilities/new");
    else if (kind === "account") router.push("/accounts?new=1");
  };

  const positiveGain = data.portfolioGain >= 0;
  const firstSnapshotDate = data.snapshots[0]?.date;

  return (
    <AppShell onQuickAdd={handleQuickAdd} onDataReset={reload}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl text-[var(--foreground)]">Insights</h1>
            <p className="text-xs text-[var(--muted-foreground)]">
              {activeTab === "snapshots"
                ? `${data.snapshotStats.count} snapshot${data.snapshotStats.count === 1 ? "" : "s"}${firstSnapshotDate ? ` · Tracking since ${formatShortDate(firstSnapshotDate)}` : ""}`
                : "Gains, asset classes and biggest holdings"}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveTab("snapshots");
                setEditing(null);
                setModalMode("manual");
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3.5 py-2 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--secondary)]"
            >
              <HiOutlinePlus className="h-3.5 w-3.5" />
              Add Past Entry
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("snapshots");
                setEditing(null);
                setModalMode("live");
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-3.5 py-2 text-xs font-medium text-[var(--primary-foreground)] hover:opacity-95"
            >
              <HiOutlineCamera className="h-3.5 w-3.5" />
              Take New Snapshot
            </button>
          </div>
        </div>

        <SectionTabs tabs={WEALTH_TABS} />

        {/* Sub-view Pill Switcher: Investments | Snapshots */}
        <div className="inline-flex rounded-xl bg-[var(--secondary)] p-1">
          <button
            type="button"
            onClick={() => setActiveTab("investments")}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
              activeTab === "investments"
                ? "bg-[var(--primary)] text-[var(--primary-foreground)] shadow-xs"
                : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            }`}
          >
            Investments
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("snapshots")}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
              activeTab === "snapshots"
                ? "bg-[var(--primary)] text-[var(--primary-foreground)] shadow-xs"
                : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            }`}
          >
            Snapshots ({data.snapshotStats.count})
          </button>
        </div>

        {activeTab === "investments" ? (
          <div className="space-y-5">
            <CardRoot>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                Current Value
              </p>
              <p className="mt-1.5 font-display text-3xl tabular-nums text-[var(--foreground)]">
                {formatMoney(data.portfolioCurrentValue, {
                  currency,
                  mode: numberMode,
                  masked: privacyMode,
                })}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--muted-foreground)]">
                Values reflect saved holdings across your ledger
              </p>

              <div className="mt-4 grid grid-cols-2 gap-4 border-t border-[var(--border)] pt-3.5 text-xs tabular-nums">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                    Invested
                  </p>
                  <p className="mt-1 text-base font-semibold text-[var(--foreground)]">
                    {formatMoney(data.portfolioInvested, {
                      currency,
                      mode: numberMode,
                      masked: privacyMode,
                    })}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                    Overall Gain
                  </p>
                  <p
                    className={`mt-1 text-base font-semibold ${
                      positiveGain ? "text-[var(--primary)]" : "text-[var(--destructive)]"
                    }`}
                  >
                    {formatMoney(data.portfolioGain, {
                      currency,
                      mode: numberMode,
                      signed: true,
                      masked: privacyMode,
                    })}{" "}
                    ({positiveGain ? "+" : ""}
                    {data.portfolioGainPct.toFixed(1)}%)
                  </p>
                </div>
              </div>
            </CardRoot>

            <CardRoot>
              <CardTitle className="text-sm font-semibold">Monthly investments</CardTitle>
              <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                Record a buy on a holding, or add a transaction in the Investment category, to track how much you deploy each month.
              </p>
              <Link
                href="/transactions?type=INVESTMENT"
                className="mt-2.5 inline-block text-xs font-medium text-[var(--primary)] hover:underline"
              >
                Go to transactions →
              </Link>
            </CardRoot>

            <CardRoot>
              <CardHeader className="items-center">
                <CardTitle>By asset class</CardTitle>
                <Link
                  href="/allocation"
                  className="text-xs font-medium text-[var(--primary)] hover:underline"
                >
                  See allocation →
                </Link>
              </CardHeader>

              {data.byAssetClass.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--muted-foreground)]">
                  No asset holdings recorded yet.
                </p>
              ) : (
                <>
                  {/* Multi-segment horizontal composition bar */}
                  <div className="mt-4 flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--secondary)]">
                    {data.byAssetClass.map((cls, i) => (
                      <div
                        key={cls.category}
                        style={{
                          width: `${Math.max(2, cls.sharePct)}%`,
                          backgroundColor:
                            CLASS_SEGMENT_COLORS[i % CLASS_SEGMENT_COLORS.length],
                        }}
                        title={`${cls.label}: ${cls.sharePct.toFixed(1)}%`}
                      />
                    ))}
                  </div>

                  <div className="mt-4 divide-y divide-[var(--border)]">
                    {data.byAssetClass.map((cls, i) => {
                      const pos = cls.gainPct >= 0;
                      const dotColor =
                        CLASS_SEGMENT_COLORS[i % CLASS_SEGMENT_COLORS.length];
                      return (
                        <Link
                          key={cls.category}
                          href={`/assets?category=${cls.category}`}
                          className="flex items-center justify-between gap-3 py-3 text-xs transition-colors hover:bg-[var(--background)]/70"
                        >
                          <div className="flex items-start gap-2.5">
                            <span
                              className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: dotColor }}
                            />
                            <div>
                              <p className="font-semibold text-[var(--foreground)]">
                                {cls.label}{" "}
                                <span className="font-normal text-[var(--muted-foreground)]">
                                  {cls.sharePct.toFixed(0)}%
                                </span>
                              </p>
                              <p className="mt-0.5 text-[11px] tabular-nums text-[var(--muted-foreground)]">
                                Invested{" "}
                                {formatMoney(cls.investedAmount, {
                                  currency,
                                  mode: numberMode,
                                  masked: privacyMode,
                                })}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 text-right tabular-nums">
                            <div>
                              <p className="font-semibold text-[var(--foreground)]">
                                {formatMoney(cls.currentValue, {
                                  currency,
                                  mode: numberMode,
                                  masked: privacyMode,
                                })}
                              </p>
                              <p
                                className={`text-[11px] font-medium ${
                                  pos ? "text-[var(--primary)]" : "text-[var(--destructive)]"
                                }`}
                              >
                                {formatMoney(cls.gain, {
                                  currency,
                                  mode: numberMode,
                                  signed: true,
                                  masked: privacyMode,
                                })}{" "}
                                ({pos ? "+" : ""}
                                {cls.gainPct.toFixed(1)}%)
                              </p>
                            </div>
                            <HiOutlineChevronRight className="h-3.5 w-3.5 text-[var(--muted-foreground)]" />
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </>
              )}
            </CardRoot>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <CardRoot>
                <CardTitle>Biggest Holdings</CardTitle>
                <ul className="mt-3 divide-y divide-[var(--border)] text-xs">
                  {data.biggestHoldings.map((h) => (
                    <li
                      key={h.id}
                      className="flex items-center justify-between gap-2 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[var(--foreground)]">
                          {h.name}
                        </p>
                        <p className="text-[11px] text-[var(--muted-foreground)]">
                          {h.subType}
                        </p>
                      </div>
                      <div className="shrink-0 text-right tabular-nums">
                        <p className="font-semibold text-[var(--foreground)]">
                          {formatMoney(h.currentValue, {
                            currency,
                            mode: numberMode,
                            masked: privacyMode,
                          })}
                        </p>
                        <p className="text-[11px] text-[var(--muted-foreground)]">
                          {h.sharePct.toFixed(1)}%
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </CardRoot>

              <CardRoot>
                <CardTitle>Best Performers</CardTitle>
                <ul className="mt-3 divide-y divide-[var(--border)] text-xs">
                  {data.bestPerformers.map((h) => (
                    <li
                      key={h.id}
                      className="flex items-center justify-between gap-2 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[var(--foreground)]">
                          {h.name}
                        </p>
                        <p className="text-[11px] text-[var(--muted-foreground)]">
                          Invested{" "}
                          {formatMoney(h.investedAmount, {
                            currency,
                            mode: numberMode,
                            masked: privacyMode,
                          })}
                        </p>
                      </div>
                      <span className="shrink-0 font-semibold tabular-nums text-[var(--primary)]">
                        {formatMoney(h.gain, {
                          currency,
                          mode: numberMode,
                          signed: true,
                          masked: privacyMode,
                        })}{" "}
                        ({h.gainPct >= 0 ? "+" : ""}
                        {h.gainPct.toFixed(1)}%)
                      </span>
                    </li>
                  ))}
                </ul>
              </CardRoot>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <CardRoot className="lg:col-span-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle>Net Worth History</CardTitle>
                    <p className="text-xs text-[var(--muted-foreground)]">
                      Values in {currency}
                    </p>
                  </div>

                  <div className="inline-flex rounded-xl bg-[var(--secondary)] p-1 text-xs">
                    {(
                      [
                        { id: "netWorth", label: "Net Worth" },
                        { id: "totalAssets", label: "Assets" },
                        { id: "totalLiabilities", label: "Liabilities" },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMetric(m.id)}
                        className={`rounded-lg px-2.5 py-1 font-medium transition-colors ${
                          metric === m.id
                            ? "bg-[var(--card)] text-[var(--foreground)] shadow-xs"
                            : "text-[var(--muted-foreground)]"
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {data.snapshots.length === 0 ? (
                  <div className="mt-4 flex h-60 items-center justify-center rounded-xl border border-dashed border-[var(--border)] bg-[var(--background)] px-4 text-center text-xs text-[var(--muted-foreground)]">
                    No snapshots recorded yet. Click &ldquo;Take New Snapshot&rdquo; to establish your baseline.
                  </div>
                ) : (
                  <SnapshotHistoryChart
                    snapshots={data.snapshots}
                    metric={metric}
                    currency={currency}
                    numberMode={numberMode}
                    privacyMode={privacyMode}
                  />
                )}
              </CardRoot>

              {/* Right 3 stacked KPI cards */}
              <div className="space-y-4 lg:col-span-4">
                <CardRoot className="p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                    Growth
                  </p>
                  {data.snapshots.length < 2 ? (
                    <>
                      <p className="mt-1.5 font-display text-2xl text-[var(--foreground)]">—</p>
                      <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                        Need more snapshots
                      </p>
                    </>
                  ) : (
                    <>
                      <p
                        className={`mt-1.5 font-display text-2xl tabular-nums ${
                          data.snapshotStats.growth >= 0
                            ? "text-[var(--primary)]"
                            : "text-[var(--destructive)]"
                        }`}
                      >
                        {formatMoney(data.snapshotStats.growth, {
                          currency,
                          mode: numberMode,
                          signed: true,
                          masked: privacyMode,
                        })}
                      </p>
                      <p className="mt-0.5 text-xs tabular-nums text-[var(--muted-foreground)]">
                        {data.snapshotStats.growthPct >= 0 ? "+" : ""}
                        {data.snapshotStats.growthPct.toFixed(1)}% overall
                      </p>
                    </>
                  )}
                </CardRoot>

                <CardRoot className="p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                    Best Month
                  </p>
                  {data.snapshots.length < 2 || !data.snapshotStats.bestMonthLabel ? (
                    <>
                      <p className="mt-1.5 font-display text-2xl text-[var(--foreground)]">—</p>
                      <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                        Need more snapshots
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="mt-1.5 font-display text-2xl text-[var(--foreground)]">
                        {data.snapshotStats.bestMonthLabel}
                      </p>
                      <p className="mt-0.5 text-xs tabular-nums text-[var(--primary)]">
                        {formatMoney(data.snapshotStats.bestMonthGain, {
                          currency,
                          mode: numberMode,
                          signed: true,
                          masked: privacyMode,
                        })}
                      </p>
                    </>
                  )}
                </CardRoot>

                <CardRoot className="p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                    Avg / Snapshot
                  </p>
                  {data.snapshots.length < 2 ? (
                    <>
                      <p className="mt-1.5 font-display text-2xl text-[var(--foreground)]">—</p>
                      <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                        Need more snapshots
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="mt-1.5 font-display text-2xl tabular-nums text-[var(--foreground)]">
                        {formatMoney(data.snapshotStats.avgChangePerSnapshot, {
                          currency,
                          mode: numberMode,
                          signed: true,
                          masked: privacyMode,
                        })}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                        Per recorded checkpoint
                      </p>
                    </>
                  )}
                </CardRoot>
              </div>
            </div>

            <CardRoot>
              <CardTitle>Snapshot History</CardTitle>
              <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                Recorded net worth checkpoints
              </p>
              {data.snapshots.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--muted-foreground)]">
                  No snapshots captured yet.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-[var(--border)]">
                  {[...data.snapshots].reverse().map((snap, idx, arr) => {
                    const posDelta = (snap.delta ?? 0) >= 0;
                    const isBaseline = idx === arr.length - 1;
                    return (
                      <li
                        key={snap.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="h-2.5 w-2.5 rounded-full bg-[var(--primary)]" />
                          <span className="font-medium tabular-nums text-[var(--foreground)]">
                            {formatShortDate(snap.date)}
                          </span>
                          {snap.label ? (
                            <span className="chip-pill text-[var(--accent-foreground)]">
                              {snap.label}
                            </span>
                          ) : null}
                        </div>

                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-3 text-right tabular-nums">
                            <span className="font-semibold text-[var(--foreground)]">
                              {formatMoney(snap.netWorth, {
                                currency,
                                mode: numberMode,
                                masked: privacyMode,
                              })}
                            </span>
                            {isBaseline ? (
                              <span className="rounded bg-[var(--secondary)] px-2 py-0.5 text-[10px] font-medium text-[var(--muted-foreground)]">
                                baseline
                              </span>
                            ) : snap.deltaPct !== null ? (
                              <span
                                className={`text-xs font-medium ${
                                  posDelta
                                    ? "text-[var(--primary)]"
                                    : "text-[var(--destructive)]"
                                }`}
                              >
                                {posDelta ? "▲" : "▼"} {Math.abs(snap.deltaPct).toFixed(1)}%
                              </span>
                            ) : null}
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              aria-label={`Edit snapshot ${snap.date}`}
                              onClick={() => {
                                setEditing(snap);
                                setModalMode("edit");
                                setModalOpen(true);
                              }}
                              className="rounded-lg p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--secondary)]"
                            >
                              <HiOutlinePencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete snapshot ${snap.date}`}
                              onClick={() => handleDeleteSnapshot(snap)}
                              className="rounded-lg p-1.5 text-[var(--muted-foreground)] hover:text-[var(--destructive)]"
                            >
                              <HiOutlineTrash className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardRoot>
          </div>
        )}
      </div>

      <SnapshotModal
        open={modalOpen}
        mode={modalMode}
        editing={editing}
        defaultAssets={data.currentTotalAssets}
        defaultLiabilities={data.currentTotalLiabilities}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSaved={reload}
      />
    </AppShell>
  );
}
