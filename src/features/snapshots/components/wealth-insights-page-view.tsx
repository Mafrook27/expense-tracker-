"use client";

import React, { useCallback, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { WEALTH_TABS } from "@/shared/config/navigation";
import { formatMoney, formatShortDate } from "@/shared/lib/format";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { AppShell, type QuickAddKind } from "@/shared/ui/app-shell";
import { CardHeader, CardRoot, CardTitle } from "@/shared/ui/card";
import { ChartSkeleton } from "@/shared/ui/chart-skeleton";
import { SectionTabs } from "@/shared/ui/section-tabs";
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
    loading: () => <ChartSkeleton className="mt-4 h-56" />,
  }
);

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
    } else if (kind === "expense") router.push("/transactions?new=EXPENSE");
    else if (kind === "income") router.push("/transactions?new=INCOME");
    else if (kind === "asset") router.push("/assets?new=1");
    else if (kind === "liability") router.push("/liabilities?new=1");
    else if (kind === "account") router.push("/accounts?new=1");
  };

  const positiveGain = data.portfolioGain >= 0;

  return (
    <AppShell onQuickAdd={handleQuickAdd} onDataReset={reload}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl text-[var(--foreground)]">Insights</h1>
            <p className="text-xs text-[var(--muted-foreground)]">
              Gains, asset classes, and net worth snapshot history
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
              className="inline-flex items-center gap-1.5 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--secondary)]"
            >
              <Plus className="h-3.5 w-3.5" />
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
              className="inline-flex items-center gap-1.5 rounded-[var(--radius)] bg-[var(--primary)] px-3.5 py-2 text-xs font-medium text-[var(--primary-foreground)] hover:opacity-90"
            >
              <Camera className="h-3.5 w-3.5" />
              Take Snapshot
            </button>
          </div>
        </div>

        <SectionTabs tabs={WEALTH_TABS} />

        {/* Sub-view Pill Switcher: Investments | Snapshots */}
        <div className="inline-flex rounded-[var(--radius)] bg-[var(--secondary)] p-1">
          <button
            type="button"
            onClick={() => setActiveTab("investments")}
            className={`rounded-[calc(var(--radius)-2px)] px-3.5 py-1.5 text-xs font-medium transition-colors ${
              activeTab === "investments"
                ? "bg-[var(--card)] text-[var(--foreground)] shadow-xs"
                : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            }`}
          >
            Investments
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("snapshots")}
            className={`rounded-[calc(var(--radius)-2px)] px-3.5 py-1.5 text-xs font-medium transition-colors ${
              activeTab === "snapshots"
                ? "bg-[var(--card)] text-[var(--foreground)] shadow-xs"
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
                Portfolio Current Value
              </p>
              <div className="mt-2 flex flex-wrap items-baseline justify-between gap-4">
                <p className="font-display text-3xl tabular-nums text-[var(--foreground)]">
                  {formatMoney(data.portfolioCurrentValue, {
                    currency,
                    mode: numberMode,
                    masked: privacyMode,
                  })}
                </p>
                <div className="flex items-center gap-5 text-xs tabular-nums">
                  <span className="text-[var(--muted-foreground)]">
                    Invested{" "}
                    <strong className="font-semibold text-[var(--foreground)]">
                      {formatMoney(data.portfolioInvested, {
                        currency,
                        mode: numberMode,
                        masked: privacyMode,
                      })}
                    </strong>
                  </span>
                  <span
                    className={`font-semibold ${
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
                  </span>
                </div>
              </div>
            </CardRoot>

            <CardRoot>
              <CardHeader className="items-center">
                <CardTitle>By Asset Class</CardTitle>
                <Link
                  href="/assets"
                  className="text-xs font-medium text-[var(--primary)] hover:underline"
                >
                  Inspect assets →
                </Link>
              </CardHeader>

              <div className="mt-4 space-y-2.5">
                {data.byAssetClass.map((cls) => {
                  const pos = cls.gainPct >= 0;
                  return (
                    <Link
                      key={cls.category}
                      href={`/assets?category=${cls.category}`}
                      className="block rounded-[var(--radius)] border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 hover:border-[var(--primary)]/40"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[var(--foreground)]">
                          {cls.label}{" "}
                          <span className="font-normal text-[var(--muted-foreground)]">
                            ({cls.sharePct.toFixed(0)}%)
                          </span>
                        </span>
                        <span className="tabular-nums">
                          <strong className="font-semibold text-[var(--foreground)]">
                            {formatMoney(cls.currentValue, {
                              currency,
                              mode: numberMode,
                              masked: privacyMode,
                            })}
                          </strong>{" "}
                          <span
                            className={
                              pos ? "text-[var(--primary)]" : "text-[var(--destructive)]"
                            }
                          >
                            {pos ? "+" : ""}
                            {cls.gainPct.toFixed(1)}%
                          </span>
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--secondary)]">
                        <div
                          style={{ width: `${Math.min(100, cls.sharePct)}%` }}
                          className="h-full bg-[var(--primary)]"
                        />
                      </div>
                    </Link>
                  );
                })}
              </div>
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
                        (+{h.gainPct.toFixed(1)}%)
                      </span>
                    </li>
                  ))}
                </ul>
              </CardRoot>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <CardRoot className="p-4">
                <p className="text-[11px] uppercase tracking-wider text-[var(--muted-foreground)]">
                  Current Net Worth
                </p>
                <p className="mt-1 font-display text-2xl tabular-nums text-[var(--foreground)]">
                  {formatMoney(data.currentNetWorth, {
                    currency,
                    mode: numberMode,
                    masked: privacyMode,
                  })}
                </p>
              </CardRoot>
              <CardRoot className="p-4">
                <p className="text-[11px] uppercase tracking-wider text-[var(--muted-foreground)]">
                  Total Assets
                </p>
                <p className="mt-1 font-display text-2xl tabular-nums text-[var(--primary)]">
                  {formatMoney(data.currentTotalAssets, {
                    currency,
                    mode: numberMode,
                    masked: privacyMode,
                  })}
                </p>
              </CardRoot>
              <CardRoot className="p-4">
                <p className="text-[11px] uppercase tracking-wider text-[var(--muted-foreground)]">
                  Total Liabilities
                </p>
                <p className="mt-1 font-display text-2xl tabular-nums text-[var(--destructive)]">
                  {formatMoney(data.currentTotalLiabilities, {
                    currency,
                    mode: numberMode,
                    masked: privacyMode,
                  })}
                </p>
              </CardRoot>
            </div>

            <CardRoot>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle>Net Worth History</CardTitle>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Growth{" "}
                    <span className="tabular-nums font-medium text-[var(--primary)]">
                      {formatMoney(data.snapshotStats.growth, {
                        currency,
                        mode: numberMode,
                        signed: true,
                        masked: privacyMode,
                      })}{" "}
                      (+{data.snapshotStats.growthPct.toFixed(1)}%)
                    </span>
                    {data.snapshotStats.bestMonthLabel
                      ? ` · Best month: ${data.snapshotStats.bestMonthLabel}`
                      : ""}
                  </p>
                </div>

                <div className="inline-flex rounded-[var(--radius)] bg-[var(--secondary)] p-1 text-xs">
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
                      className={`rounded-[calc(var(--radius)-2px)] px-2.5 py-1 font-medium ${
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

              <SnapshotHistoryChart
                snapshots={data.snapshots}
                metric={metric}
                currency={currency}
                numberMode={numberMode}
                privacyMode={privacyMode}
              />
            </CardRoot>

            <CardRoot>
              <CardTitle>Snapshot History</CardTitle>
              <ul className="mt-3 divide-y divide-[var(--border)]">
                {[...data.snapshots].reverse().map((snap) => {
                  const posDelta = (snap.delta ?? 0) >= 0;
                  return (
                    <li
                      key={snap.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="font-medium tabular-nums text-[var(--foreground)]">
                          {formatShortDate(snap.date)}
                        </span>
                        {snap.label ? (
                          <span className="rounded bg-[var(--accent)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-foreground)]">
                            {snap.label}
                          </span>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="text-right tabular-nums">
                          <span className="font-semibold text-[var(--foreground)]">
                            {formatMoney(snap.netWorth, {
                              currency,
                              mode: numberMode,
                              masked: privacyMode,
                            })}
                          </span>
                          {snap.deltaPct !== null ? (
                            <span
                              className={`ml-2 text-xs font-medium ${
                                posDelta
                                  ? "text-[var(--primary)]"
                                  : "text-[var(--destructive)]"
                              }`}
                            >
                              {posDelta ? "▲" : "▼"}{" "}
                              {Math.abs(snap.deltaPct).toFixed(1)}%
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
                            className="rounded p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--secondary)]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete snapshot ${snap.date}`}
                            onClick={() => handleDeleteSnapshot(snap)}
                            className="rounded p-1.5 text-[var(--muted-foreground)] hover:text-[var(--destructive)]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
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
