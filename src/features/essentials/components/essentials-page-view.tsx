"use client";

import React, { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronRight,
  HeartPulse,
  PiggyBank,
  Shield,
  Umbrella,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { ESSENTIALS_TABS } from "@/shared/config/navigation";
import { formatMoney } from "@/shared/lib/format";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { AppShell, type QuickAddKind } from "@/shared/ui/app-shell";
import { CardRoot } from "@/shared/ui/card";
import { SectionTabs } from "@/shared/ui/section-tabs";
import type {
  EssentialsHealthPayload,
  HealthStatus,
} from "@/features/essentials/types";

function StatusPill({ status }: { status: HealthStatus }) {
  const styles =
    status === "Strong"
      ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
      : status === "OK"
        ? "bg-amber-500/12 text-[#953D00] dark:text-[#FCBB00]"
        : "bg-red-500/12 text-[var(--destructive)]";

  const dotColor =
    status === "Strong"
      ? "bg-[var(--primary)]"
      : status === "OK"
        ? "bg-[#B7791F]"
        : "bg-[var(--destructive)]";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${styles}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
      {status}
    </span>
  );
}

export function EssentialsPageView({
  initialData,
}: {
  initialData: EssentialsHealthPayload;
}) {
  const router = useRouter();
  const {
    state: { currency, numberMode, privacyMode },
  } = usePreferences();

  const [data, setData] = useState<EssentialsHealthPayload>(initialData);
  const [profileOpen, setProfileOpen] = useState(false);
  const [fiExpanded, setFiExpanded] = useState(false);

  const [monthlyIncome, setMonthlyIncome] = useState(
    String(initialData.profile.monthlyIncome)
  );
  const [monthlyExpense, setMonthlyExpense] = useState(
    String(initialData.profile.monthlyExpense)
  );
  const [termCover, setTermCover] = useState(
    String(initialData.profile.termInsuranceCover)
  );
  const [healthCover, setHealthCover] = useState(
    String(initialData.profile.healthInsuranceCover)
  );
  const [dependents, setDependents] = useState(
    String(initialData.profile.dependents)
  );
  const [saving, setSaving] = useState(false);

  const reload = useCallback(async () => {
    const res = await fetch("/api/essentials", { cache: "no-store" });
    if (!res.ok) return;
    const next: EssentialsHealthPayload = await res.json();
    setData(next);
    setMonthlyIncome(String(next.profile.monthlyIncome));
    setMonthlyExpense(String(next.profile.monthlyExpense));
    setTermCover(String(next.profile.termInsuranceCover));
    setHealthCover(String(next.profile.healthInsuranceCover));
    setDependents(String(next.profile.dependents));
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/essentials", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          monthlyIncome: Number(monthlyIncome),
          monthlyExpense: Number(monthlyExpense),
          termInsuranceCover: Number(termCover),
          healthInsuranceCover: Number(healthCover),
          dependents: Number(dependents),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Update failed");
      setData(json);
      toast.success("Financial profile updated");
      setProfileOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save profile");
    } finally {
      setSaving(false);
    }
  };

  const handleQuickAdd = (kind: QuickAddKind) => {
    if (kind === "expense") router.push("/transactions?new=EXPENSE");
    else if (kind === "income") router.push("/transactions?new=INCOME");
    else if (kind === "asset") router.push("/assets?new=1");
    else if (kind === "liability") router.push("/liabilities?new=1");
    else if (kind === "account") router.push("/accounts?new=1");
    else if (kind === "snapshot") router.push("/wealth-insights?tab=snapshots&new=1");
  };

  const scorePct = Math.min(100, Math.max(0, (data.overallScore / 10) * 100));
  const runwayBarPct = Math.min(
    100,
    Math.max(0, (data.emergencyFund.runwayMonths / 12) * 100)
  );
  const savingsBarPct = Math.min(
    100,
    Math.max(0, (data.savingsRate.ratePct / 80) * 100)
  );

  return (
    <AppShell onQuickAdd={handleQuickAdd} onDataReset={reload}>
      <div className="space-y-5">
        <div>
          <h1 className="font-display text-3xl text-[var(--foreground)]">
            Essentials
          </h1>
          <p className="text-xs text-[var(--muted-foreground)]">
            Financial health check
          </p>
        </div>

        <SectionTabs tabs={ESSENTIALS_TABS} />

        {/* Collapsible Financial Profile Accordion */}
        <section className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)]">
          <button
            type="button"
            onClick={() => setProfileOpen((p) => !p)}
            aria-expanded={profileOpen}
            className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-[var(--background)]/60"
          >
            <span className="inline-flex items-center gap-2 text-sm font-medium text-[var(--foreground)]">
              <UserCheck className="h-4 w-4 text-[var(--muted-foreground)]" />
              Financial Profile
            </span>
            {profileOpen ? (
              <ChevronDown className="h-4 w-4 text-[var(--muted-foreground)]" />
            ) : (
              <ChevronRight className="h-4 w-4 text-[var(--muted-foreground)]" />
            )}
          </button>

          {profileOpen ? (
            <form
              onSubmit={handleSaveProfile}
              className="grid grid-cols-1 gap-3 border-t border-[var(--border)] p-4 sm:grid-cols-2 lg:grid-cols-5"
            >
              <label className="text-xs font-medium text-[var(--muted-foreground)]">
                Monthly Income (INR)
                <input
                  type="number"
                  min="0"
                  required
                  value={monthlyIncome}
                  onChange={(e) => setMonthlyIncome(e.target.value)}
                  className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-2.5 py-1.5 text-sm tabular-nums text-[var(--foreground)]"
                />
              </label>
              <label className="text-xs font-medium text-[var(--muted-foreground)]">
                Monthly Expense (INR)
                <input
                  type="number"
                  min="0"
                  required
                  value={monthlyExpense}
                  onChange={(e) => setMonthlyExpense(e.target.value)}
                  className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-2.5 py-1.5 text-sm tabular-nums text-[var(--foreground)]"
                />
              </label>
              <label className="text-xs font-medium text-[var(--muted-foreground)]">
                Term Cover (INR)
                <input
                  type="number"
                  min="0"
                  required
                  value={termCover}
                  onChange={(e) => setTermCover(e.target.value)}
                  className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-2.5 py-1.5 text-sm tabular-nums text-[var(--foreground)]"
                />
              </label>
              <label className="text-xs font-medium text-[var(--muted-foreground)]">
                Health Cover (INR)
                <input
                  type="number"
                  min="0"
                  required
                  value={healthCover}
                  onChange={(e) => setHealthCover(e.target.value)}
                  className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-2.5 py-1.5 text-sm tabular-nums text-[var(--foreground)]"
                />
              </label>
              <div className="flex items-end gap-2">
                <label className="flex-1 text-xs font-medium text-[var(--muted-foreground)]">
                  Dependents
                  <input
                    type="number"
                    min="0"
                    max="20"
                    required
                    value={dependents}
                    onChange={(e) => setDependents(e.target.value)}
                    className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-2.5 py-1.5 text-sm tabular-nums text-[var(--foreground)]"
                  />
                </label>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-[var(--radius)] bg-[var(--primary)] px-3.5 py-2 text-xs font-medium text-[var(--primary-foreground)] hover:opacity-90 disabled:opacity-60"
                >
                  {saving ? "..." : "Save"}
                </button>
              </div>
            </form>
          ) : null}
        </section>

        {/* Overall Health Score Card */}
        <CardRoot className="p-4">
          <div className="flex items-center gap-4">
            <div className="shrink-0 tabular-nums">
              <span className="font-display text-3xl text-[#953D00] dark:text-[#FCBB00]">
                {data.overallScore.toFixed(1)}
              </span>
              <span className="text-xs text-[var(--muted-foreground)]"> /10</span>
            </div>

            <div className="min-w-0 flex-1">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Overall Health Score
                </span>
                <span className="font-medium text-[#953D00] dark:text-[#FCBB00]">
                  {data.overallLabel}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--secondary)]">
                <div
                  style={{ width: `${scorePct}%` }}
                  className="h-full rounded-full bg-[#953D00] transition-all dark:bg-[#D4A030]"
                />
              </div>
            </div>
          </div>
        </CardRoot>

        {/* 2x2 Health Cards Grid matching Screenshot 1 */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* 1. Emergency Fund */}
          <CardRoot className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-[var(--radius)] bg-blue-500/12 text-[#2563EB]">
                  <Shield className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-[var(--foreground)]">
                    Emergency Fund
                  </h2>
                </div>
              </div>
              <StatusPill status={data.emergencyFund.status} />
            </div>

            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Tagged Assets
                </p>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                  Summing accounts &amp; holdings tagged as emergency
                </p>
              </div>
              <span className="shrink-0 text-sm font-semibold tabular-nums text-[var(--foreground)]">
                {formatMoney(data.emergencyFund.totalTagged, {
                  currency,
                  mode: numberMode,
                  masked: privacyMode,
                })}
              </span>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Runway
                </span>
                <span className="font-semibold tabular-nums text-[var(--foreground)]">
                  {data.emergencyFund.runwayMonths} months
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--secondary)]">
                <div
                  style={{ width: `${runwayBarPct}%` }}
                  className="h-full rounded-full bg-[#953D00] dark:bg-[#D4A030]"
                />
              </div>
              <div className="mt-1 flex justify-between text-[10px] text-[var(--muted-foreground)]">
                <span>0</span>
                <span>3m</span>
                <span>6m</span>
                <span>12m+</span>
              </div>
            </div>

            <p className="text-xs text-[var(--muted-foreground)]">
              {data.emergencyFund.runwayMonths >= 6
                ? "Strong runway! Your emergency cushion covers 6+ months of expenses."
                : data.emergencyFund.runwayMonths >= 3
                  ? "Good start! Aim for 6-12 months of expenses."
                  : "Build up at least 3-6 months of liquid cash tagged as emergency."}
            </p>
          </CardRoot>

          {/* 2. Savings Rate */}
          <CardRoot className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-[var(--radius)] bg-amber-500/12 text-[#B7791F]">
                  <PiggyBank className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-[var(--foreground)]">
                    Savings Rate
                  </h2>
                  <p className="text-[11px] text-[var(--muted-foreground)]">
                    Intended · from financial profile
                  </p>
                </div>
              </div>
              <StatusPill status={data.savingsRate.status} />
            </div>

            <div>
              <span className="font-display text-3xl tabular-nums text-[#953D00] dark:text-[#FCBB00]">
                {data.savingsRate.ratePct}%
              </span>
              <span className="ml-2 text-xs text-[var(--muted-foreground)]">
                of income saved
              </span>
              <p className="mt-0.5 text-[11px] text-[var(--muted-foreground)]">
                Based on your Financial Profile · actual monthly cash flow may differ
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Income
                </p>
                <p className="mt-0.5 font-semibold tabular-nums text-[var(--foreground)]">
                  {formatMoney(data.profile.monthlyIncome, {
                    currency,
                    mode: numberMode,
                    masked: privacyMode,
                  })}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Expense
                </p>
                <p className="mt-0.5 font-semibold tabular-nums text-[var(--foreground)]">
                  {formatMoney(data.profile.monthlyExpense, {
                    currency,
                    mode: numberMode,
                    masked: privacyMode,
                  })}
                </p>
              </div>
            </div>

            <div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--secondary)]">
                <div
                  style={{ width: `${savingsBarPct}%` }}
                  className="h-full rounded-full bg-[#953D00] dark:bg-[#D4A030]"
                />
              </div>
              <div className="mt-1 flex justify-between text-[10px] text-[var(--muted-foreground)]">
                <span>0%</span>
                <span>20%</span>
                <span>50%</span>
                <span>80%+</span>
              </div>
            </div>

            <div className="rounded-[var(--radius)] bg-[var(--secondary)] px-3 py-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Time to Financial Independence
                </span>
                <span className="font-semibold text-[var(--foreground)]">
                  {data.savingsRate.yearsToFi !== null
                    ? `around ${data.savingsRate.yearsToFi} yrs`
                    : "Not yet saving"}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setFiExpanded((p) => !p)}
              className="text-xs font-medium text-[var(--foreground)] hover:underline"
            >
              {fiExpanded ? "▾ Hide FI timeline reference" : "▸ View FI timeline reference"}
            </button>

            {fiExpanded ? (
              <p className="text-xs text-[var(--muted-foreground)]">
                Assumes 25× annual expenses as your FI corpus and a 5% real annual return
                above inflation. Pushing savings from 20% to 40% roughly halves the time.
              </p>
            ) : null}
          </CardRoot>

          {/* 3. Term Insurance */}
          <CardRoot className="space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-[var(--radius)] bg-purple-500/12 text-[#7B3F7A]">
                  <Umbrella className="h-4 w-4" />
                </span>
                <h2 className="text-sm font-semibold text-[var(--foreground)]">
                  Term Insurance
                </h2>
              </div>
              <StatusPill status={data.termInsurance.status} />
            </div>

            <div className="flex items-baseline justify-between">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Your Cover
                </p>
                <p className="mt-1 text-xl font-semibold tabular-nums text-[var(--foreground)]">
                  {formatMoney(data.termInsurance.cover, {
                    currency,
                    mode: numberMode,
                    masked: privacyMode,
                  })}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Recommended (12× Annual)
                </p>
                <p className="mt-1 text-sm font-medium tabular-nums text-[var(--muted-foreground)]">
                  {formatMoney(data.termInsurance.recommendedCover, {
                    currency,
                    mode: numberMode,
                    masked: privacyMode,
                  })}
                </p>
              </div>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--secondary)]">
              <div
                style={{ width: `${data.termInsurance.coverageRatioPct}%` }}
                className="h-full rounded-full bg-[var(--primary)]"
              />
            </div>

            <p className="text-xs text-[var(--muted-foreground)]">
              Covers {data.termInsurance.coverageRatioPct}% of recommended income
              replacement for your household.
            </p>
          </CardRoot>

          {/* 4. Health Insurance */}
          <CardRoot className="space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-[var(--radius)] bg-rose-500/12 text-[#C0392B]">
                  <HeartPulse className="h-4 w-4" />
                </span>
                <h2 className="text-sm font-semibold text-[var(--foreground)]">
                  Health Insurance
                </h2>
              </div>
              <StatusPill status={data.healthInsurance.status} />
            </div>

            <div className="flex items-baseline justify-between">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Dependents · {data.healthInsurance.dependents}
                </p>
                <p className="mt-1 text-xl font-semibold tabular-nums text-[var(--foreground)]">
                  {formatMoney(data.healthInsurance.cover, {
                    currency,
                    mode: numberMode,
                    masked: privacyMode,
                  })}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Recommended Cover
                </p>
                <p className="mt-1 text-sm font-medium tabular-nums text-[var(--muted-foreground)]">
                  {formatMoney(data.healthInsurance.recommendedCover, {
                    currency,
                    mode: numberMode,
                    masked: privacyMode,
                  })}
                </p>
              </div>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--secondary)]">
              <div
                style={{ width: `${data.healthInsurance.coverageRatioPct}%` }}
                className="h-full rounded-full bg-[#953D00] dark:bg-[#D4A030]"
              />
            </div>

            <p className="text-xs text-[var(--muted-foreground)]">
              Covers {data.healthInsurance.coverageRatioPct}% of recommended family
              floater protection ({data.healthInsurance.dependents} dependents).
            </p>
          </CardRoot>
        </div>
      </div>
    </AppShell>
  );
}
