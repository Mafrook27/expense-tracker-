"use client";

import React, { useCallback, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  HiOutlineExclamationTriangle,
  HiOutlineLightBulb,
  HiOutlinePlus,
  HiOutlineSparkles,
  HiOutlineTrash,
} from "react-icons/hi2";
import { toast } from "sonner";
import { WEALTH_TABS } from "@/shared/config/navigation";
import { ASSET_CATEGORY_LABELS, formatMoney } from "@/shared/lib/format";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { AppShell, type QuickAddKind } from "@/shared/ui/app-shell";
import { CardHeader, CardRoot, CardTitle } from "@/shared/ui/card";
import { SectionTabs } from "@/shared/ui/section-tabs";
import { SkeletonBlock } from "@/shared/ui/skeleton";
import type { AllocationPayload } from "@/features/allocation/types";

const AllocationDonutChart = dynamic(
  () => import("@/features/allocation/components/allocation-donut-chart"),
  {
    ssr: false,
    loading: () => <SkeletonBlock className="h-40 w-40 rounded-full" />,
  }
);

type AllocationTab = "allocation" | "geography" | "sip";

export function AllocationPageView({
  initialData,
}: {
  initialData: AllocationPayload;
}) {
  const router = useRouter();
  const {
    state: { currency, numberMode, privacyMode },
  } = usePreferences();

  const [data, setData] = useState<AllocationPayload>(initialData);
  const [subTab, setSubTab] = useState<AllocationTab>("allocation");
  const [geoMode, setGeoMode] = useState<"all" | "equity">("all");
  const [editingTargets, setEditingTargets] = useState(false);
  const [targetDrafts, setTargetDrafts] = useState<Record<string, string>>(() =>
    Object.fromEntries(initialData.rows.map((r) => [r.category, String(r.targetPct)]))
  );
  const [savingTargets, setSavingTargets] = useState(false);

  const [budgetFormOpen, setBudgetFormOpen] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState(
    initialData.monthlySipBudget > 0 ? String(initialData.monthlySipBudget) : "25000"
  );
  const [sipModalOpen, setSipModalOpen] = useState(false);
  const [sipName, setSipName] = useState("");
  const [sipCategory, setSipCategory] = useState("EQUITY");
  const [sipPct, setSipPct] = useState("50");

  const reload = useCallback(async () => {
    const res = await fetch("/api/allocation", { cache: "no-store" });
    if (!res.ok) return;
    const next: AllocationPayload = await res.json();
    setData(next);
    setTargetDrafts(
      Object.fromEntries(next.rows.map((r) => [r.category, String(r.targetPct)]))
    );
  }, []);

  const handleSaveTargets = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTargets(true);
    try {
      const payload = data.rows.map((r) => ({
        category: r.category,
        targetPct: Number(targetDrafts[r.category] ?? r.targetPct) || 0,
      }));
      const res = await fetch("/api/allocation", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targets: payload }),
      });
      if (!res.ok) throw new Error("Save failed");
      const next: AllocationPayload = await res.json();
      setData(next);
      setEditingTargets(false);
      toast.success("Target weights updated");
    } catch {
      toast.error("Could not save allocation targets");
    } finally {
      setSavingTargets(false);
    }
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(budgetDraft);
    if (!Number.isFinite(numeric) || numeric < 0) return;
    const res = await fetch("/api/allocation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "setBudget", monthlyBudget: numeric }),
    });
    if (res.ok) {
      const next: AllocationPayload = await res.json();
      setData(next);
      setBudgetFormOpen(false);
      toast.success("Monthly SIP budget saved");
    }
  };

  const handleAddInstrument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sipName.trim()) {
      toast.error("Enter an instrument name");
      return;
    }
    const pct = Number(sipPct) || 0;
    const budget = Number(budgetDraft) || data.monthlySipBudget;
    const res = await fetch("/api/allocation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "addSip",
        name: sipName.trim(),
        category: sipCategory,
        allocationPct: pct,
        monthlyAmount: budget > 0 ? Math.round((budget * pct) / 100) : 0,
        monthlyBudget: budget,
      }),
    });
    if (res.ok) {
      const next: AllocationPayload = await res.json();
      setData(next);
      setSipName("");
      setSipModalOpen(false);
      toast.success("SIP instrument added");
    } else {
      toast.error("Could not add instrument");
    }
  };

  const handleDeleteSip = async (id: string) => {
    const res = await fetch(`/api/allocation?sipId=${id}`, { method: "DELETE" });
    if (res.ok) {
      const next: AllocationPayload = await res.json();
      setData(next);
      toast.success("Instrument removed");
    }
  };

  const handleQuickAdd = (kind: QuickAddKind) => {
    if (kind === "expense") router.push("/transactions/new?type=EXPENSE");
    else if (kind === "income") router.push("/transactions/new?type=INCOME");
    else if (kind === "asset") router.push("/assets/new");
    else if (kind === "liability") router.push("/liabilities/new");
    else if (kind === "account") router.push("/accounts?new=1");
    else if (kind === "snapshot") router.push("/wealth-insights?tab=snapshots&new=1");
  };

  const geoSlices = geoMode === "equity" ? data.geographyEquity : data.geographyAll;
  const activeMix = data.rows.filter((r) => r.actualValue > 0);
  const draftSum = data.rows.reduce(
    (s, r) => s + (Number(targetDrafts[r.category] ?? 0) || 0),
    0
  );

  return (
    <AppShell onQuickAdd={handleQuickAdd} onDataReset={reload}>
      <div className="space-y-5">
        <div>
          <h1 className="font-display text-3xl text-[var(--foreground)]">Allocation</h1>
          <p className="text-xs text-[var(--muted-foreground)]">
            Asset allocation &amp; rebalancing
          </p>
        </div>

        <SectionTabs tabs={WEALTH_TABS} />

        {/* Pill sub-tabs */}
        <div className="inline-flex rounded-xl bg-[var(--secondary)] p-1">
          {(
            [
              { id: "allocation", label: "Asset Allocation" },
              { id: "geography", label: "Geography" },
              { id: "sip", label: "Monthly SIP Plan" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                subTab === t.id
                  ? "bg-[var(--primary)] text-[var(--primary-foreground)] shadow-xs"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {subTab === "allocation" ? (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <CardRoot className="lg:col-span-8">
              <CardHeader className="items-center">
                <CardTitle>Current Allocation</CardTitle>
                <button
                  type="button"
                  onClick={() => setEditingTargets((prev) => !prev)}
                  className="rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--secondary)]"
                >
                  {editingTargets ? "Cancel edit" : "Edit targets"}
                </button>
              </CardHeader>

              {data.offTargetCount > 0 ? (
                <div className="mt-3 flex items-center gap-2 rounded-xl border border-[var(--terracotta)]/25 bg-[var(--terracotta-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--terracotta)]">
                  <HiOutlineExclamationTriangle className="h-4 w-4 shrink-0" />
                  <span>
                    Needs rebalancing. {data.offTargetCount} categor
                    {data.offTargetCount === 1 ? "y is" : "ies are"} off by over 5%.
                  </span>
                </div>
              ) : null}

              <div className="mt-5 flex flex-wrap items-center gap-6">
                <AllocationDonutChart
                  rows={data.rows}
                  totalValue={data.totalAssetValue}
                  currency={currency}
                  numberMode={numberMode}
                  privacyMode={privacyMode}
                />

                <div className="min-w-[200px] flex-1 space-y-2 text-xs">
                  {activeMix.length === 0 ? (
                    <p className="text-[var(--muted-foreground)]">
                      No assets or account balances recorded yet.
                    </p>
                  ) : (
                    activeMix.map((r) => (
                      <div
                        key={r.category}
                        className="flex items-center justify-between gap-4"
                      >
                        <span className="flex items-center gap-2 font-medium text-[var(--foreground)]">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: r.color }}
                          />
                          {r.label}
                        </span>
                        <span className="tabular-nums text-[var(--muted-foreground)]">
                          <strong className="mr-2 font-semibold text-[var(--foreground)]">
                            {r.actualPct.toFixed(1)}%
                          </strong>
                          {formatMoney(r.actualValue, {
                            currency,
                            mode: numberMode,
                            masked: privacyMode,
                          })}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Target vs Actual table */}
              <form onSubmit={handleSaveTargets} className="mt-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[var(--foreground)]">
                    Target vs Actual
                  </h3>
                  {editingTargets ? (
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] tabular-nums text-[var(--muted-foreground)]">
                        Sum: {draftSum.toFixed(0)}%
                      </span>
                      <button
                        type="submit"
                        disabled={savingTargets}
                        className="rounded-lg bg-[var(--primary)] px-3 py-1 text-xs font-medium text-[var(--primary-foreground)] disabled:opacity-60"
                      >
                        {savingTargets ? "Saving..." : "Save Targets"}
                      </button>
                    </div>
                  ) : null}
                </div>

                <div className="mt-2 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border)] text-[11px] font-medium text-[var(--muted-foreground)]">
                        <th className="py-2 pr-3">Category</th>
                        <th className="px-2 py-2 text-right">Actual</th>
                        <th className="px-2 py-2 text-right">Cur Val</th>
                        <th className="px-2 py-2 text-right">Target</th>
                        <th className="px-2 py-2 text-right">Tgt Val</th>
                        <th className="px-2 py-2 text-right">Gap</th>
                        <th className="py-2 pl-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {data.rows.map((r) => {
                        const isOver = r.gapPct > 5;
                        const isUnder = r.gapPct < -5;
                        return (
                          <tr key={r.category} className="hover:bg-[var(--background)]/70">
                            <td className="py-2.5 pr-3">
                              <Link
                                href={`/assets?category=${r.category}`}
                                className="flex items-center gap-2 font-medium text-[var(--foreground)] hover:text-[var(--primary)]"
                              >
                                <span
                                  className="h-2.5 w-2.5 rounded-xs"
                                  style={{ backgroundColor: r.color }}
                                />
                                {r.label}
                              </Link>
                            </td>
                            <td className="px-2 py-2.5 text-right font-semibold tabular-nums">
                              {r.actualPct.toFixed(1)}%
                            </td>
                            <td className="px-2 py-2.5 text-right tabular-nums text-[var(--muted-foreground)]">
                              {formatMoney(r.actualValue, {
                                currency,
                                mode: numberMode,
                                masked: privacyMode,
                              })}
                            </td>
                            <td className="px-2 py-2.5 text-right tabular-nums">
                              {editingTargets ? (
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  step="1"
                                  value={targetDrafts[r.category] ?? "0"}
                                  onChange={(e) =>
                                    setTargetDrafts((prev) => ({
                                      ...prev,
                                      [r.category]: e.target.value,
                                    }))
                                  }
                                  className="w-14 rounded border border-[var(--border)] bg-[var(--background)] px-1.5 py-0.5 text-right text-xs"
                                />
                              ) : (
                                `${r.targetPct}%`
                              )}
                            </td>
                            <td className="px-2 py-2.5 text-right tabular-nums text-[var(--muted-foreground)]">
                              {formatMoney(r.targetValue, {
                                currency,
                                mode: numberMode,
                                masked: privacyMode,
                              })}
                            </td>
                            <td className="px-2 py-2.5 text-right tabular-nums">
                              <span
                                className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                  isOver || isUnder
                                    ? "bg-[var(--terracotta-soft)] text-[var(--terracotta)]"
                                    : "bg-[var(--accent)] text-[var(--accent-foreground)]"
                                }`}
                              >
                                {r.gapPct >= 0 ? "+" : ""}
                                {r.gapPct.toFixed(1)}%
                              </span>
                            </td>
                            <td className="py-2.5 pl-3 text-right font-medium tabular-nums">
                              {Math.abs(r.actionDelta) < 100 ? (
                                <span className="text-[var(--muted-foreground)]">On target</span>
                              ) : r.actionDelta > 0 ? (
                                <span className="text-[var(--chart-1)]">
                                  Add{" "}
                                  {formatMoney(r.actionDelta, {
                                    currency,
                                    mode: numberMode,
                                    masked: privacyMode,
                                  })}
                                </span>
                              ) : (
                                <span className="text-[var(--terracotta)]">
                                  Reduce{" "}
                                  {formatMoney(Math.abs(r.actionDelta), {
                                    currency,
                                    mode: numberMode,
                                    masked: privacyMode,
                                  })}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </form>
            </CardRoot>

            {/* Right Insights Stack */}
            <CardRoot className="lg:col-span-4">
              <div className="flex items-center gap-2">
                <HiOutlineSparkles className="h-4 w-4 text-[var(--primary)]" />
                <CardTitle>Insights</CardTitle>
              </div>
              <div className="mt-4 space-y-3">
                {data.insights.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--background)] p-4 text-xs text-[var(--muted-foreground)]">
                    Add assets or account balances to generate rebalancing recommendations.
                  </p>
                ) : (
                  data.insights.map((ins) => (
                    <div
                      key={ins.id}
                      className={`rounded-xl border border-[var(--border)] bg-[var(--background)]/80 p-3.5 pl-3 border-l-3 ${
                        ins.severity === "warning"
                          ? "border-l-[var(--terracotta)]"
                          : "border-l-[var(--chart-1)]"
                      }`}
                    >
                      <div className="flex items-center gap-2 text-xs font-semibold text-[var(--foreground)]">
                        {ins.severity === "warning" ? (
                          <HiOutlineExclamationTriangle className="h-4 w-4 shrink-0 text-[var(--terracotta)]" />
                        ) : (
                          <HiOutlineLightBulb className="h-4 w-4 shrink-0 text-[var(--chart-1)]" />
                        )}
                        {ins.title}
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-[var(--muted-foreground)]">
                        {ins.description}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </CardRoot>
          </div>
        ) : null}

        {subTab === "geography" ? (
          <div className="space-y-4">
            <CardRoot>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <CardTitle>India vs International</CardTitle>
                <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--background)] p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setGeoMode("all")}
                    className={`rounded-md px-2.5 py-1 font-medium ${
                      geoMode === "all"
                        ? "bg-[var(--card)] text-[var(--foreground)] shadow-2xs"
                        : "text-[var(--muted-foreground)]"
                    }`}
                  >
                    All assets
                  </button>
                  <button
                    type="button"
                    onClick={() => setGeoMode("equity")}
                    className={`rounded-md px-2.5 py-1 font-medium ${
                      geoMode === "equity"
                        ? "bg-[var(--card)] text-[var(--foreground)] shadow-2xs"
                        : "text-[var(--muted-foreground)]"
                    }`}
                  >
                    Equity only
                  </button>
                </div>
              </div>

              {geoSlices.length === 0 ? (
                <p className="py-6 text-xs text-[var(--muted-foreground)]">
                  No holdings available for this filter yet.
                </p>
              ) : (
                <div className="mt-4 space-y-4">
                  <div className="flex h-3 w-full overflow-hidden rounded-full bg-[var(--secondary)]">
                    {geoSlices.map((g, i) => (
                      <div
                        key={g.region}
                        style={{
                          width: `${Math.max(2, g.pct)}%`,
                          backgroundColor:
                            i === 0 ? "#2563EB" : i === 1 ? "#246141" : "#C2593F",
                        }}
                      />
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-5">
                    {geoSlices.map((g, i) => (
                      <div key={g.region} className="space-y-0.5">
                        <div className="flex items-center gap-1.5 text-lg font-bold tabular-nums text-[var(--foreground)]">
                          <span
                            className="h-2.5 w-2.5 rounded-xs"
                            style={{
                              backgroundColor:
                                i === 0 ? "#2563EB" : i === 1 ? "#246141" : "#C2593F",
                            }}
                          />
                          {g.pct.toFixed(1)}%
                        </div>
                        <p className="text-[11px] tabular-nums text-[var(--muted-foreground)]">
                          {g.region} ·{" "}
                          {formatMoney(g.value, {
                            currency,
                            mode: numberMode,
                            masked: privacyMode,
                          })}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardRoot>

            {geoSlices.length <= 1 ? (
              <CardRoot>
                <p className="text-xs font-semibold text-[var(--foreground)]">
                  All in {geoSlices[0]?.region ?? "India"}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--muted-foreground)]">
                  Every holding is currently tagged {geoSlices[0]?.region ?? "India"}. Add a holding in another country or currency to see regional diversification here.
                </p>
              </CardRoot>
            ) : null}
          </div>
        ) : null}

        {subTab === "sip" ? (
          <CardRoot>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle>Monthly Investment Plan</CardTitle>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Track how much you invest monthly across mutual funds, stocks, and assets
                </p>
              </div>
              {data.monthlySipBudget > 0 ? (
                <button
                  type="button"
                  onClick={() => setBudgetFormOpen((prev) => !prev)}
                  className="chip-pill hover:border-[var(--primary)]/40"
                >
                  Monthly Budget:{" "}
                  <strong className="tabular-nums">
                    {formatMoney(data.monthlySipBudget, {
                      currency,
                      mode: numberMode,
                      masked: privacyMode,
                    })}
                  </strong>
                </button>
              ) : null}
            </div>

            {data.monthlySipBudget === 0 || budgetFormOpen ? (
              <div className="mt-4 rounded-xl border border-[var(--primary)]/25 bg-[var(--accent)]/60 p-4">
                <p className="text-xs font-semibold text-[var(--foreground)]">
                  Set a monthly budget
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--muted-foreground)]">
                  Enter a total monthly investment budget and split instruments by percentage (e.g., Nifty 50 Index at 50%).
                </p>
                <form
                  onSubmit={handleSaveBudget}
                  className="mt-3 flex flex-wrap items-center gap-2"
                >
                  <input
                    type="number"
                    min="0"
                    step="500"
                    value={budgetDraft}
                    onChange={(e) => setBudgetDraft(e.target.value)}
                    placeholder="25000"
                    className="w-40 rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-xs text-[var(--foreground)]"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-[var(--primary)] px-3.5 py-1.5 text-xs font-medium text-[var(--primary-foreground)]"
                  >
                    Save budget
                  </button>
                  {budgetFormOpen ? (
                    <button
                      type="button"
                      onClick={() => setBudgetFormOpen(false)}
                      className="text-xs text-[var(--muted-foreground)] hover:underline"
                    >
                      Cancel
                    </button>
                  ) : null}
                </form>
              </div>
            ) : null}

            {data.sipPlans.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm font-semibold text-[var(--foreground)]">
                  No monthly SIP plan yet
                </p>
                <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                  Add your SIP instruments to track where your monthly investments go.
                </p>
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-[var(--border)]">
                {data.sipPlans.map((sip) => (
                  <li
                    key={sip.id}
                    className="flex items-center justify-between gap-3 py-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[var(--foreground)]">{sip.name}</p>
                      <p className="text-[11px] text-[var(--muted-foreground)]">
                        {ASSET_CATEGORY_LABELS[sip.category] ?? sip.category} ·{" "}
                        {sip.allocationPct}% allocation
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold tabular-nums text-[var(--primary)]">
                        {formatMoney(sip.monthlyAmount, {
                          currency,
                          mode: numberMode,
                          masked: privacyMode,
                        })}
                        /mo
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteSip(sip.id)}
                        aria-label={`Remove ${sip.name}`}
                        className="rounded-lg p-1.5 text-[var(--muted-foreground)] hover:text-[var(--destructive)]"
                      >
                        <HiOutlineTrash className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {sipModalOpen ? (
              <form
                onSubmit={handleAddInstrument}
                className="mt-4 space-y-3 rounded-xl border border-[var(--border)] bg-[var(--background)] p-4"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="text-[11px] font-medium text-[var(--muted-foreground)]">
                      Instrument Name
                    </label>
                    <input
                      value={sipName}
                      onChange={(e) => setSipName(e.target.value)}
                      placeholder="e.g. Nifty 50 Index Fund"
                      className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-[var(--muted-foreground)]">
                      Asset Class
                    </label>
                    <select
                      value={sipCategory}
                      onChange={(e) => setSipCategory(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-xs"
                    >
                      {Object.entries(ASSET_CATEGORY_LABELS).map(([k, lbl]) => (
                        <option key={k} value={k}>
                          {lbl}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-[var(--muted-foreground)]">
                      Share (%)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={sipPct}
                      onChange={(e) => setSipPct(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-xs"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="rounded-lg bg-[var(--primary)] px-3.5 py-1.5 text-xs font-medium text-[var(--primary-foreground)]"
                  >
                    Add Instrument
                  </button>
                  <button
                    type="button"
                    onClick={() => setSipModalOpen(false)}
                    className="text-xs text-[var(--muted-foreground)] hover:underline"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setSipModalOpen(true)}
                className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--border)] bg-[var(--background)] py-2.5 text-xs font-medium text-[var(--foreground)] hover:border-[var(--primary)]/50 hover:bg-[var(--secondary)]"
              >
                <HiOutlinePlus className="h-3.5 w-3.5" />
                Add Instrument
              </button>
            )}
          </CardRoot>
        ) : null}
      </div>
    </AppShell>
  );
}
