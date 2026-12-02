"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  HiOutlineAcademicCap,
  HiOutlineArrowLeft,
  HiOutlineArrowTrendingDown,
  HiOutlineBriefcase,
  HiOutlineCircleStack,
  HiOutlineCreditCard,
  HiOutlineEllipsisHorizontalCircle,
  HiOutlineHome,
  HiOutlineTruck,
  HiOutlineUser,
  HiOutlineUsers,
  HiOutlineWallet,
} from "react-icons/hi2";
import type { IconType } from "react-icons";
import { toast } from "sonner";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { AppShell, type QuickAddKind } from "@/shared/ui/app-shell";
import { CardRoot } from "@/shared/ui/card";

const LOAN_TYPES: {
  type: string;
  label: string;
  icon: IconType;
}[] = [
  { type: "HOME_LOAN", label: "Home Loan", icon: HiOutlineHome },
  { type: "VEHICLE_LOAN", label: "Vehicle Loan", icon: HiOutlineTruck },
  { type: "PERSONAL_LOAN", label: "Personal Loan", icon: HiOutlineUser },
  { type: "EDUCATION_LOAN", label: "Education Loan", icon: HiOutlineAcademicCap },
  { type: "CREDIT_CARD", label: "Credit Card", icon: HiOutlineCreditCard },
  { type: "GOLD_LOAN", label: "Gold Loan", icon: HiOutlineCircleStack },
  { type: "BUSINESS_LOAN", label: "Business Loan", icon: HiOutlineBriefcase },
  { type: "FRIENDS_FAMILY", label: "Friends / Family", icon: HiOutlineUsers },
  { type: "OTHER", label: "Other", icon: HiOutlineEllipsisHorizontalCircle },
];

export function AddLiabilityWizard() {
  const router = useRouter();
  const {
    state: { currency },
  } = usePreferences();

  const [step, setStep] = useState<1 | 2>(1);
  const [selectedType, setSelectedType] = useState("HOME_LOAN");
  const [name, setName] = useState("");
  const [principal, setPrincipal] = useState("");
  const [outstanding, setOutstanding] = useState("");
  const [rate, setRate] = useState("8.5");
  const [emi, setEmi] = useState("");
  const [saving, setSaving] = useState(false);

  const pickLoan = (type: string) => {
    setSelectedType(type);
    setStep(2);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Loan / liability name is required");
      return;
    }

    setSaving(true);
    try {
      const p = Number(principal) || 0;
      const out = Number(outstanding) || p;
      const res = await fetch("/api/liabilities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          type: selectedType,
          principalAmount: p,
          outstandingBalance: out,
          interestRate: Number(rate) || 0,
          emiAmount: Number(emi) || 0,
          currency,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? "Failed to save liability");
      }
      toast.success("Liability added");
      router.push("/liabilities");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save liability");
    } finally {
      setSaving(false);
    }
  };

  const handleQuickAdd = (kind: QuickAddKind) => {
    if (kind === "expense") router.push("/transactions/new?type=EXPENSE");
    else if (kind === "income") router.push("/transactions/new?type=INCOME");
    else if (kind === "asset") router.push("/assets/new");
    else if (kind === "account") router.push("/accounts?new=1");
    else if (kind === "snapshot") router.push("/wealth-insights?tab=snapshots&new=1");
  };

  return (
    <AppShell onQuickAdd={handleQuickAdd}>
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl text-[var(--foreground)]">
              Add Liability
            </h1>
            <p className="text-xs text-[var(--muted-foreground)]">
              Step {step} of 2: {step === 1 ? "Select loan type" : "Loan details"}
            </p>
          </div>
          <Link
            href="/liabilities"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
          >
            <HiOutlineArrowLeft className="h-3.5 w-3.5" />
            Back to Liabilities
          </Link>
        </div>

        {/* Asset | Liability segmented tab */}
        <div className="grid grid-cols-2 rounded-xl border border-[var(--border)] bg-[var(--secondary)] p-1 text-xs font-medium">
          <Link
            href="/assets/new"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-[var(--muted-foreground)] transition-colors hover:text-[var(--foreground)]"
          >
            <HiOutlineWallet className="h-3.5 w-3.5" />
            Asset
          </Link>
          <div className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--card)] py-2 text-[var(--foreground)] shadow-xs">
            <HiOutlineArrowTrendingDown className="h-3.5 w-3.5 text-[var(--terracotta)]" />
            Liability
          </div>
        </div>

        {step === 1 ? (
          <CardRoot className="p-5">
            <h2 className="text-sm font-semibold text-[var(--foreground)]">
              Select Loan Type
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {LOAN_TYPES.map((loan) => {
                const Icon = loan.icon;
                return (
                  <button
                    key={loan.type}
                    type="button"
                    onClick={() => pickLoan(loan.type)}
                    className="flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--secondary)]/55 px-3.5 py-3 text-left transition-all hover:-translate-y-0.5 hover:border-[var(--terracotta)]/45 hover:bg-[var(--card)]"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--terracotta-soft)] text-[var(--terracotta)]">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="text-xs font-semibold text-[var(--foreground)]">
                      {loan.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </CardRoot>
        ) : (
          <CardRoot>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                <span className="chip-pill text-[var(--terracotta)]">
                  {LOAN_TYPES.find((l) => l.type === selectedType)?.label ?? selectedType}
                </span>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs font-medium text-[var(--primary)] hover:underline"
                >
                  Change loan type
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium text-[var(--foreground)]">
                    Liability Name
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. HDFC Home Loan"
                    className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs outline-none focus:border-[var(--ring)]"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[var(--foreground)]">
                    Interest Rate (% p.a.)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={rate}
                    onChange={(e) => setRate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs outline-none focus:border-[var(--ring)]"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[var(--foreground)]">
                    Original Principal ({currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={principal}
                    onChange={(e) => setPrincipal(e.target.value)}
                    placeholder="0"
                    className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs outline-none focus:border-[var(--ring)]"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[var(--foreground)]">
                    Outstanding Balance ({currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={outstanding}
                    onChange={(e) => setOutstanding(e.target.value)}
                    placeholder="0"
                    className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs outline-none focus:border-[var(--ring)]"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[var(--foreground)]">
                    Monthly EMI ({currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={emi}
                    onChange={(e) => setEmi(e.target.value)}
                    placeholder="0"
                    className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs outline-none focus:border-[var(--ring)]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--secondary)]"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[var(--primary)] px-5 py-2 text-xs font-medium text-[var(--primary-foreground)] hover:opacity-95 disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save Liability"}
                </button>
              </div>
            </form>
          </CardRoot>
        )}
      </div>
    </AppShell>
  );
}
