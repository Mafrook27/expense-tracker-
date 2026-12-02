"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { formatMoney } from "@/shared/lib/format";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { AppShell, type QuickAddKind } from "@/shared/ui/app-shell";
import { CardRoot, CardTitle } from "@/shared/ui/card";
import { SkeletonBlock } from "@/shared/ui/skeleton";
import type { CalculatorYearPoint } from "@/features/calculators/components/calculator-chart";

const CalculatorChart = dynamic(
  () => import("@/features/calculators/components/calculator-chart"),
  {
    ssr: false,
    loading: () => <SkeletonBlock className="mt-4 h-60 w-full rounded-lg" />,
  }
);

type CalcTab = "sip" | "emi" | "fire";

export function CalculatorsPageView() {
  const router = useRouter();
  const {
    state: { currency, numberMode, privacyMode },
  } = usePreferences();

  const [tab, setTab] = useState<CalcTab>("sip");

  // SIP inputs
  const [sipMonthly, setSipMonthly] = useState(15000);
  const [sipRate, setSipRate] = useState(12);
  const [sipYears, setSipYears] = useState(15);

  // EMI inputs
  const [loanPrincipal, setLoanPrincipal] = useState(2500000);
  const [loanRate, setLoanRate] = useState(8.5);
  const [loanYears, setLoanYears] = useState(20);

  // FIRE inputs
  const [monthlyExpense, setMonthlyExpense] = useState(50000);
  const [currentCorpus, setCurrentCorpus] = useState(500000);
  const [monthlySave, setMonthlySave] = useState(40000);
  const [fireReturn, setFireReturn] = useState(10);

  const sipResult = useMemo(() => {
    const r = sipRate / 12 / 100;
    const series: CalculatorYearPoint[] = [];
    for (let y = 1; y <= sipYears; y++) {
      const m = y * 12;
      const invested = sipMonthly * m;
      const fv =
        r > 0
          ? sipMonthly * ((Math.pow(1 + r, m) - 1) / r) * (1 + r)
          : invested;
      series.push({
        label: `Yr ${y}`,
        principal: invested,
        gain: Math.max(0, fv - invested),
      });
    }
    const last = series[series.length - 1] ?? { principal: 0, gain: 0 };
    return {
      invested: last.principal,
      returns: last.gain,
      total: last.principal + last.gain,
      series,
    };
  }, [sipMonthly, sipRate, sipYears]);

  const emiResult = useMemo(() => {
    const r = loanRate / 12 / 100;
    const n = loanYears * 12;
    const emi =
      r > 0
        ? (loanPrincipal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1)
        : loanPrincipal / Math.max(1, n);
    const totalPay = emi * n;
    const totalInterest = Math.max(0, totalPay - loanPrincipal);
    const step = Math.max(1, Math.floor(loanYears / 10));
    const series: CalculatorYearPoint[] = [];
    for (let y = step; y <= loanYears; y += step) {
      const frac = y / loanYears;
      series.push({
        label: `Yr ${y}`,
        principal: loanPrincipal * frac,
        gain: totalInterest * frac,
      });
    }
    return { emi, totalPay, totalInterest, series };
  }, [loanPrincipal, loanRate, loanYears]);

  const fireResult = useMemo(() => {
    const fireTarget = monthlyExpense * 12 * 25;
    const r = fireReturn / 12 / 100;
    let corpus = currentCorpus;
    let months = 0;
    const series: CalculatorYearPoint[] = [];
    while (corpus < fireTarget && months < 50 * 12) {
      corpus = corpus * (1 + r) + monthlySave;
      months++;
      if (months % 12 === 0) {
        const yr = months / 12;
        const contributed = currentCorpus + monthlySave * months;
        series.push({
          label: `Yr ${yr}`,
          principal: contributed,
          gain: Math.max(0, corpus - contributed),
        });
      }
    }
    if (series.length === 0) {
      series.push({
        label: "Now",
        principal: currentCorpus,
        gain: 0,
      });
    }
    return {
      fireTarget,
      yearsToFire: (months / 12).toFixed(1),
      series,
    };
  }, [monthlyExpense, currentCorpus, monthlySave, fireReturn]);

  const handleQuickAdd = (kind: QuickAddKind) => {
    if (kind === "expense") router.push("/transactions/new?type=EXPENSE");
    else if (kind === "income") router.push("/transactions/new?type=INCOME");
    else if (kind === "asset") router.push("/assets/new");
    else if (kind === "liability") router.push("/liabilities/new");
    else if (kind === "account") router.push("/accounts?new=1");
    else if (kind === "snapshot") router.push("/wealth-insights?tab=snapshots&new=1");
  };

  return (
    <AppShell onQuickAdd={handleQuickAdd}>
      <div className="space-y-5">
        <div>
          <h1 className="font-display text-3xl text-[var(--foreground)]">Calculators</h1>
          <p className="text-xs text-[var(--muted-foreground)]">
            Interactive SIP, Loan EMI, and Financial Independence projections
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-[var(--secondary)] p-1 text-xs">
          {(
            [
              { id: "sip", label: "SIP Wealth" },
              { id: "emi", label: "Loan EMI" },
              { id: "fire", label: "FIRE Target" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-lg px-3.5 py-1.5 font-medium transition-colors ${
                tab === t.id
                  ? "bg-[var(--primary)] text-[var(--primary-foreground)] shadow-xs"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "sip" ? (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <CardRoot className="space-y-4 lg:col-span-5">
              <CardTitle>SIP Parameters</CardTitle>
              <div>
                <div className="flex justify-between text-xs">
                  <span>Monthly SIP</span>
                  <strong className="tabular-nums">
                    {formatMoney(sipMonthly, { currency, mode: numberMode })}
                  </strong>
                </div>
                <input
                  type="range"
                  min={1000}
                  max={200000}
                  step={1000}
                  value={sipMonthly}
                  onChange={(e) => setSipMonthly(Number(e.target.value))}
                  className="mt-2 w-full accent-[var(--primary)]"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs">
                  <span>Expected Return (% p.a.)</span>
                  <strong className="tabular-nums">{sipRate}%</strong>
                </div>
                <input
                  type="range"
                  min={4}
                  max={24}
                  step={0.5}
                  value={sipRate}
                  onChange={(e) => setSipRate(Number(e.target.value))}
                  className="mt-2 w-full accent-[var(--primary)]"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs">
                  <span>Time Horizon</span>
                  <strong className="tabular-nums">{sipYears} years</strong>
                </div>
                <input
                  type="range"
                  min={1}
                  max={35}
                  step={1}
                  value={sipYears}
                  onChange={(e) => setSipYears(Number(e.target.value))}
                  className="mt-2 w-full accent-[var(--primary)]"
                />
              </div>
            </CardRoot>

            <CardRoot className="lg:col-span-7">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <p className="text-[10px] uppercase text-[var(--muted-foreground)]">
                    Invested
                  </p>
                  <p className="mt-1 text-base font-semibold tabular-nums">
                    {formatMoney(sipResult.invested, {
                      currency,
                      mode: numberMode,
                      masked: privacyMode,
                    })}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase text-[var(--muted-foreground)]">
                    Est. Returns
                  </p>
                  <p className="mt-1 text-base font-semibold tabular-nums text-[var(--primary)]">
                    {formatMoney(sipResult.returns, {
                      currency,
                      mode: numberMode,
                      masked: privacyMode,
                    })}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase text-[var(--muted-foreground)]">
                    Total Value
                  </p>
                  <p className="mt-1 font-display text-xl tabular-nums">
                    {formatMoney(sipResult.total, {
                      currency,
                      mode: numberMode,
                      masked: privacyMode,
                    })}
                  </p>
                </div>
              </div>

              <CalculatorChart
                series={sipResult.series}
                currency={currency}
                numberMode={numberMode}
              />
            </CardRoot>
          </div>
        ) : null}

        {tab === "emi" ? (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <CardRoot className="space-y-4 lg:col-span-5">
              <CardTitle>Loan Terms</CardTitle>
              <div>
                <div className="flex justify-between text-xs">
                  <span>Loan Principal</span>
                  <strong className="tabular-nums">
                    {formatMoney(loanPrincipal, { currency, mode: numberMode })}
                  </strong>
                </div>
                <input
                  type="range"
                  min={100000}
                  max={20000000}
                  step={50000}
                  value={loanPrincipal}
                  onChange={(e) => setLoanPrincipal(Number(e.target.value))}
                  className="mt-2 w-full accent-[var(--primary)]"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs">
                  <span>Interest Rate (% p.a.)</span>
                  <strong className="tabular-nums">{loanRate}%</strong>
                </div>
                <input
                  type="range"
                  min={5}
                  max={20}
                  step={0.25}
                  value={loanRate}
                  onChange={(e) => setLoanRate(Number(e.target.value))}
                  className="mt-2 w-full accent-[var(--primary)]"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs">
                  <span>Tenure</span>
                  <strong className="tabular-nums">{loanYears} years</strong>
                </div>
                <input
                  type="range"
                  min={1}
                  max={30}
                  step={1}
                  value={loanYears}
                  onChange={(e) => setLoanYears(Number(e.target.value))}
                  className="mt-2 w-full accent-[var(--primary)]"
                />
              </div>
            </CardRoot>

            <CardRoot className="lg:col-span-7">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <p className="text-[10px] uppercase text-[var(--muted-foreground)]">
                    Monthly EMI
                  </p>
                  <p className="mt-1 font-display text-xl tabular-nums text-[var(--terracotta)]">
                    {formatMoney(emiResult.emi, {
                      currency,
                      mode: numberMode,
                      masked: privacyMode,
                    })}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase text-[var(--muted-foreground)]">
                    Total Interest
                  </p>
                  <p className="mt-1 text-base font-semibold tabular-nums">
                    {formatMoney(emiResult.totalInterest, {
                      currency,
                      mode: numberMode,
                      masked: privacyMode,
                    })}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase text-[var(--muted-foreground)]">
                    Total Payable
                  </p>
                  <p className="mt-1 text-base font-semibold tabular-nums">
                    {formatMoney(emiResult.totalPay, {
                      currency,
                      mode: numberMode,
                      masked: privacyMode,
                    })}
                  </p>
                </div>
              </div>

              <CalculatorChart
                series={emiResult.series}
                currency={currency}
                numberMode={numberMode}
              />
            </CardRoot>
          </div>
        ) : null}

        {tab === "fire" ? (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <CardRoot className="space-y-4 lg:col-span-5">
              <CardTitle>FIRE Inputs (25x Rule)</CardTitle>
              <div>
                <div className="flex justify-between text-xs">
                  <span>Monthly Expense</span>
                  <strong className="tabular-nums">
                    {formatMoney(monthlyExpense, { currency, mode: numberMode })}
                  </strong>
                </div>
                <input
                  type="range"
                  min={10000}
                  max={300000}
                  step={5000}
                  value={monthlyExpense}
                  onChange={(e) => setMonthlyExpense(Number(e.target.value))}
                  className="mt-2 w-full accent-[var(--primary)]"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs">
                  <span>Current Portfolio</span>
                  <strong className="tabular-nums">
                    {formatMoney(currentCorpus, { currency, mode: numberMode })}
                  </strong>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10000000}
                  step={50000}
                  value={currentCorpus}
                  onChange={(e) => setCurrentCorpus(Number(e.target.value))}
                  className="mt-2 w-full accent-[var(--primary)]"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs">
                  <span>Monthly Savings</span>
                  <strong className="tabular-nums">
                    {formatMoney(monthlySave, { currency, mode: numberMode })}
                  </strong>
                </div>
                <input
                  type="range"
                  min={5000}
                  max={300000}
                  step={5000}
                  value={monthlySave}
                  onChange={(e) => setMonthlySave(Number(e.target.value))}
                  className="mt-2 w-full accent-[var(--primary)]"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs">
                  <span>Portfolio Return (% p.a.)</span>
                  <strong className="tabular-nums">{fireReturn}%</strong>
                </div>
                <input
                  type="range"
                  min={6}
                  max={16}
                  step={0.5}
                  value={fireReturn}
                  onChange={(e) => setFireReturn(Number(e.target.value))}
                  className="mt-2 w-full accent-[var(--primary)]"
                />
              </div>
            </CardRoot>

            <CardRoot className="lg:col-span-7">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[10px] uppercase text-[var(--muted-foreground)]">
                    Target Corpus (25x Annual Expense)
                  </p>
                  <p className="mt-1 font-display text-2xl tabular-nums text-[var(--foreground)]">
                    {formatMoney(fireResult.fireTarget, {
                      currency,
                      mode: numberMode,
                      masked: privacyMode,
                    })}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase text-[var(--muted-foreground)]">
                    Estimated Time to FI
                  </p>
                  <p className="mt-1 font-display text-2xl tabular-nums text-[var(--primary)]">
                    {fireResult.yearsToFire} years
                  </p>
                </div>
              </div>

              <CalculatorChart
                series={fireResult.series}
                currency={currency}
                numberMode={numberMode}
              />
            </CardRoot>
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
