"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  HiOutlineArrowLeft,
  HiOutlineArrowTrendingDown,
  HiOutlineArrowTrendingUp,
  HiOutlineBanknotes,
  HiOutlineBuildingLibrary,
  HiOutlineBuildingOffice2,
  HiOutlineChartBar,
  HiOutlineChartPie,
  HiOutlineCircleStack,
  HiOutlineCube,
  HiOutlineCurrencyRupee,
  HiOutlineHomeModern,
  HiOutlineMagnifyingGlass,
  HiOutlinePlus,
  HiOutlineShieldCheck,
  HiOutlineWallet,
} from "react-icons/hi2";
import type { IconType } from "react-icons";
import { toast } from "sonner";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { AppShell, type QuickAddKind } from "@/shared/ui/app-shell";
import { CardRoot } from "@/shared/ui/card";

interface AssetTypePreset {
  id: string;
  label: string;
  category: string;
  subType: string;
  icon: IconType;
  iconColor: string;
  iconBg: string;
}

const COMMON_TYPES: AssetTypePreset[] = [
  {
    id: "stock",
    label: "Direct Stock",
    category: "EQUITY",
    subType: "Direct Stock",
    icon: HiOutlineChartBar,
    iconColor: "#2563EB",
    iconBg: "#EFF6FF",
  },
  {
    id: "mf",
    label: "Equity Mutual Fund",
    category: "EQUITY",
    subType: "Equity Mutual Fund",
    icon: HiOutlineChartPie,
    iconColor: "#4F46E5",
    iconBg: "#EEF2FF",
  },
  {
    id: "gold",
    label: "Physical Gold / Silver",
    category: "COMMODITIES",
    subType: "Gold / Silver",
    icon: HiOutlineCircleStack,
    iconColor: "#B7791F",
    iconBg: "#FEF3C7",
  },
  {
    id: "savings",
    label: "Savings Account",
    category: "CASH_SAVINGS",
    subType: "Savings Account",
    icon: HiOutlineWallet,
    iconColor: "#475569",
    iconBg: "#F1F5F9",
  },
  {
    id: "fd",
    label: "Bank FD",
    category: "DEBT",
    subType: "Bank Fixed Deposit",
    icon: HiOutlineBuildingLibrary,
    iconColor: "#0D9488",
    iconBg: "#CCFBF1",
  },
  {
    id: "property",
    label: "Property",
    category: "REAL_ESTATE",
    subType: "Residential Property",
    icon: HiOutlineHomeModern,
    iconColor: "#EA580C",
    iconBg: "#FFEDD5",
  },
  {
    id: "epf",
    label: "EPF / VPF",
    category: "DEBT",
    subType: "EPF / VPF",
    icon: HiOutlineShieldCheck,
    iconColor: "#15803D",
    iconBg: "#DCFCE7",
  },
  {
    id: "ppf",
    label: "PPF",
    category: "DEBT",
    subType: "PPF",
    icon: HiOutlineBanknotes,
    iconColor: "#059669",
    iconBg: "#D1FAE5",
  },
];

const ALL_CATEGORY_CARDS: {
  category: string;
  label: string;
  subLabel: string;
  defaultSubType: string;
  icon: IconType;
  iconColor: string;
  iconBg: string;
}[] = [
  {
    category: "EQUITY",
    label: "Equity",
    subLabel: "10 types",
    defaultSubType: "ETF",
    icon: HiOutlineArrowTrendingUp,
    iconColor: "#2563EB",
    iconBg: "#EFF6FF",
  },
  {
    category: "DEBT",
    label: "Debt",
    subLabel: "18 types",
    defaultSubType: "Corporate Bond",
    icon: HiOutlineBuildingLibrary,
    iconColor: "#0D9488",
    iconBg: "#CCFBF1",
  },
  {
    category: "REAL_ESTATE",
    label: "Real Estate",
    subLabel: "2 types",
    defaultSubType: "Property",
    icon: HiOutlineBuildingOffice2,
    iconColor: "#EA580C",
    iconBg: "#FFEDD5",
  },
  {
    category: "COMMODITIES",
    label: "Commodities",
    subLabel: "4 types",
    defaultSubType: "Gold ETF",
    icon: HiOutlineCircleStack,
    iconColor: "#B7791F",
    iconBg: "#FEF3C7",
  },
  {
    category: "CASH_SAVINGS",
    label: "Cash & Savings",
    subLabel: "Savings & Cash",
    defaultSubType: "Liquid Savings",
    icon: HiOutlineWallet,
    iconColor: "#475569",
    iconBg: "#F1F5F9",
  },
  {
    category: "CRYPTO",
    label: "Crypto",
    subLabel: "2 types",
    defaultSubType: "Bitcoin / ETH",
    icon: HiOutlineCurrencyRupee,
    iconColor: "#7C3AED",
    iconBg: "#F3E8FF",
  },
  {
    category: "ALTERNATIVES",
    label: "Alternatives",
    subLabel: "2 types",
    defaultSubType: "Angel / P2P",
    icon: HiOutlineCube,
    iconColor: "#9333EA",
    iconBg: "#FAF5FF",
  },
  {
    category: "OTHER",
    label: "Other",
    subLabel: "Custom asset",
    defaultSubType: "Other Asset",
    icon: HiOutlinePlus,
    iconColor: "#6B675E",
    iconBg: "#F4F1EA",
  },
];

export function AddAssetWizard() {
  const router = useRouter();
  const {
    state: { currency },
  } = usePreferences();

  const [step, setStep] = useState<1 | 2>(1);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("EQUITY");
  const [subType, setSubType] = useState("Direct Stock");

  const [name, setName] = useState("");
  const [invested, setInvested] = useState("");
  const [currentValue, setCurrentValue] = useState("");
  const [geography, setGeography] = useState("India");
  const [institution, setInstitution] = useState("");
  const [tags, setTags] = useState("");
  const [saving, setSaving] = useState(false);

  const q = search.trim().toLowerCase();
  const filteredCommon = useMemo(
    () =>
      COMMON_TYPES.filter((t) =>
        !q ? true : t.label.toLowerCase().includes(q)
      ),
    [q]
  );
  const filteredCategories = useMemo(
    () =>
      ALL_CATEGORY_CARDS.filter((c) =>
        !q ? true : c.label.toLowerCase().includes(q)
      ),
    [q]
  );

  const pickType = (nextCat: string, nextSubType: string) => {
    setCategory(nextCat);
    setSubType(nextSubType);
    setStep(2);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const inv = Number(invested) || 0;
    const cur = Number(currentValue) || inv;
    if (!name.trim()) {
      toast.error("Asset name is required");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/assets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          category,
          subType: subType.trim() || "Other",
          investedAmount: inv,
          currentValue: cur,
          currency,
          geography: geography.trim() || "India",
          institution: institution.trim() || null,
          tags: tags.trim(),
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? "Failed to save asset");
      }
      toast.success("Asset added");
      router.push("/assets");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save asset");
    } finally {
      setSaving(false);
    }
  };

  const handleQuickAdd = (kind: QuickAddKind) => {
    if (kind === "expense") router.push("/transactions/new?type=EXPENSE");
    else if (kind === "income") router.push("/transactions/new?type=INCOME");
    else if (kind === "liability") router.push("/liabilities/new");
    else if (kind === "account") router.push("/accounts?new=1");
    else if (kind === "snapshot") router.push("/wealth-insights?tab=snapshots&new=1");
  };

  return (
    <AppShell onQuickAdd={handleQuickAdd}>
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl text-[var(--foreground)]">
              Add Asset
            </h1>
            <p className="text-xs text-[var(--muted-foreground)]">
              Step {step} of 2: {step === 1 ? "Select asset type" : "Asset details"}
            </p>
          </div>
          <Link
            href="/assets"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
          >
            <HiOutlineArrowLeft className="h-3.5 w-3.5" />
            Back to Assets
          </Link>
        </div>

        {/* Asset | Liability segmented tab */}
        <div className="grid grid-cols-2 rounded-xl border border-[var(--border)] bg-[var(--secondary)] p-1 text-xs font-medium">
          <div className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--card)] py-2 text-[var(--foreground)] shadow-xs">
            <HiOutlineWallet className="h-3.5 w-3.5 text-[var(--primary)]" />
            Asset
          </div>
          <Link
            href="/liabilities/new"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-[var(--muted-foreground)] transition-colors hover:text-[var(--foreground)]"
          >
            <HiOutlineArrowTrendingDown className="h-3.5 w-3.5" />
            Liability
          </Link>
        </div>

        {step === 1 ? (
          <CardRoot className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-[var(--foreground)]">
                Select Asset Type
              </h2>
              <div className="relative w-full sm:w-52">
                <HiOutlineMagnifyingGlass className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted-foreground)]" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search types"
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] py-1.5 pr-3 pl-8 text-xs outline-none focus:border-[var(--ring)]"
                />
              </div>
            </div>

            <p className="mt-4 text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              Common
            </p>
            <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {filteredCommon.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => pickType(item.category, item.subType)}
                    className="flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--secondary)]/55 px-3.5 py-3 text-left transition-all hover:-translate-y-0.5 hover:border-[var(--primary)]/45 hover:bg-[var(--card)]"
                  >
                    <span
                      style={{ backgroundColor: item.iconBg, color: item.iconColor }}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="text-xs font-semibold text-[var(--foreground)]">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <p className="mt-6 text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              All Categories
            </p>
            <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {filteredCategories.map((cat) => {
                const Icon = cat.icon;
                return (
                  <button
                    key={cat.category}
                    type="button"
                    onClick={() => pickType(cat.category, cat.defaultSubType)}
                    className="flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--secondary)]/55 px-3.5 py-3 text-left transition-all hover:-translate-y-0.5 hover:border-[var(--primary)]/45 hover:bg-[var(--card)]"
                  >
                    <span
                      style={{ backgroundColor: cat.iconBg, color: cat.iconColor }}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-[var(--foreground)]">
                        {cat.label}
                      </p>
                      <p className="text-[11px] text-[var(--muted-foreground)]">
                        {cat.subLabel}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </CardRoot>
        ) : (
          <CardRoot>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                <div>
                  <span className="chip-pill text-[var(--primary)]">{category}</span>
                  <span className="ml-2 text-xs font-medium text-[var(--muted-foreground)]">
                    {subType}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs font-medium text-[var(--primary)] hover:underline"
                >
                  Change type
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium text-[var(--foreground)]">
                    Holding Name
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. NIFTYBEES / HDFC FD"
                    className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs outline-none focus:border-[var(--ring)]"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[var(--foreground)]">
                    Sub-type
                  </label>
                  <input
                    value={subType}
                    onChange={(e) => setSubType(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs outline-none focus:border-[var(--ring)]"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[var(--foreground)]">
                    Invested Amount ({currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={invested}
                    onChange={(e) => setInvested(e.target.value)}
                    placeholder="0"
                    className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs outline-none focus:border-[var(--ring)]"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[var(--foreground)]">
                    Current Value ({currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={currentValue}
                    onChange={(e) => setCurrentValue(e.target.value)}
                    placeholder="0"
                    className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs outline-none focus:border-[var(--ring)]"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[var(--foreground)]">
                    Geography
                  </label>
                  <input
                    value={geography}
                    onChange={(e) => setGeography(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs outline-none focus:border-[var(--ring)]"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[var(--foreground)]">
                    Institution / Broker
                  </label>
                  <input
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    placeholder="e.g. Zerodha, SBI"
                    className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs outline-none focus:border-[var(--ring)]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-[var(--foreground)]">
                  Tags (optional, comma-separated — use &ldquo;emergency&rdquo; to include in runway)
                </label>
                <input
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="emergency, core, long-term"
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs outline-none focus:border-[var(--ring)]"
                />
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
                  {saving ? "Saving..." : "Save Asset"}
                </button>
              </div>
            </form>
          </CardRoot>
        )}
      </div>
    </AppShell>
  );
}
