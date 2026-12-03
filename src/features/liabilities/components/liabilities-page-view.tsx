"use client";

import React, { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { WEALTH_TABS } from "@/shared/config/navigation";
import { formatMoney, LIABILITY_TYPE_LABELS } from "@/shared/lib/format";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { AppShell, type QuickAddKind } from "@/shared/ui/app-shell";
import { CardRoot } from "@/shared/ui/card";
import { SectionTabs } from "@/shared/ui/section-tabs";
import { LiabilityModal } from "@/features/liabilities/components/liability-modal";
import type {
  LiabilitiesSummary,
  LiabilityItem,
} from "@/features/liabilities/types";

interface LiabilitiesPageViewProps {
  initialLiabilities: LiabilityItem[];
  initialSummary: LiabilitiesSummary;
  initialOpenNew?: boolean;
}

export function LiabilitiesPageView({
  initialLiabilities,
  initialSummary,
  initialOpenNew = false,
}: LiabilitiesPageViewProps) {
  const router = useRouter();
  const {
    state: { currency, numberMode, privacyMode },
  } = usePreferences();

  const [items, setItems] = useState<LiabilityItem[]>(initialLiabilities);
  const [summary, setSummary] = useState<LiabilitiesSummary>(initialSummary);
  const [modalOpen, setModalOpen] = useState(initialOpenNew);
  const [editing, setEditing] = useState<LiabilityItem | null>(null);

  const reload = useCallback(async () => {
    const res = await fetch("/api/liabilities", { cache: "no-store" });
    if (!res.ok) return;
    const json = await res.json();
    setItems(json.liabilities);
    setSummary(json.summary);
  }, []);

  const handleDelete = async (item: LiabilityItem) => {
    try {
      const res = await fetch(`/api/liabilities/${item.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      toast.success(`Removed "${item.name}"`);
      await reload();
    } catch {
      toast.error("Could not delete liability");
    }
  };

  const handleQuickAdd = (kind: QuickAddKind) => {
    if (kind === "liability") {
      setEditing(null);
      setModalOpen(true);
    } else if (kind === "expense") router.push("/transactions?new=EXPENSE");
    else if (kind === "income") router.push("/transactions?new=INCOME");
    else if (kind === "asset") router.push("/assets?new=1");
    else if (kind === "account") router.push("/accounts?new=1");
    else if (kind === "snapshot") router.push("/wealth-insights?tab=snapshots&new=1");
  };

  return (
    <AppShell onQuickAdd={handleQuickAdd} onDataReset={reload}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl text-[var(--foreground)]">
              Liabilities
            </h1>
            <p className="text-xs text-[var(--muted-foreground)]">
              {summary.count} {summary.count === 1 ? "liability" : "liabilities"} · loans
              and credit balances
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-3.5 py-2 text-xs font-medium text-[var(--primary-foreground)] shadow-xs transition-all hover:opacity-95 active:scale-[0.98]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Liability
          </button>
        </div>

        <SectionTabs tabs={WEALTH_TABS} />

        {/* Summary KPI Card */}
        <CardRoot>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
            Total Liabilities
          </p>
          <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <p className="text-[11px] uppercase tracking-wide text-[var(--muted-foreground)]">
                Outstanding
              </p>
              <p className="mt-1 text-lg font-semibold tabular-nums text-[var(--destructive)]">
                {formatMoney(summary.totalOutstanding, {
                  currency,
                  mode: numberMode,
                  masked: privacyMode,
                })}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-[var(--muted-foreground)]">
                Monthly EMI
              </p>
              <p className="mt-1 text-lg font-semibold tabular-nums text-[var(--foreground)]">
                {formatMoney(summary.totalMonthlyEmi, {
                  currency,
                  mode: numberMode,
                  masked: privacyMode,
                })}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-[var(--muted-foreground)]">
                Paid Off
              </p>
              <p className="mt-1 text-lg font-semibold tabular-nums text-[var(--primary)]">
                {summary.overallPaidOffPct.toFixed(1)}%
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-[var(--muted-foreground)]">
                Avg APR
              </p>
              <p className="mt-1 text-lg font-semibold tabular-nums text-[var(--foreground)]">
                {summary.weightedAvgApr.toFixed(2)}%
              </p>
            </div>
          </div>
        </CardRoot>

        {items.length === 0 ? (
          <CardRoot className="py-10 text-center">
            <p className="text-sm text-[var(--muted-foreground)]">
              No liabilities recorded.
            </p>
          </CardRoot>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {items.map((item) => (
              <CardRoot key={item.id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded bg-[var(--secondary)] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
                      {LIABILITY_TYPE_LABELS[item.type] ?? item.type}
                    </span>
                    <h2 className="mt-1.5 text-base font-semibold text-[var(--foreground)]">
                      {item.name}
                    </h2>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Edit ${item.name}`}
                      onClick={() => {
                        setEditing(item);
                        setModalOpen(true);
                      }}
                      className="rounded p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${item.name}`}
                      onClick={() => handleDelete(item)}
                      className="rounded p-1.5 text-[var(--muted-foreground)] hover:bg-red-500/10 hover:text-[var(--destructive)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-baseline justify-between">
                  <div>
                    <p className="text-[11px] text-[var(--muted-foreground)]">
                      Outstanding
                    </p>
                    <p className="text-xl font-semibold tabular-nums text-[var(--destructive)]">
                      {formatMoney(item.outstandingBalance, {
                        currency,
                        mode: numberMode,
                        masked: privacyMode,
                      })}
                    </p>
                  </div>
                  <div className="text-right text-xs tabular-nums text-[var(--muted-foreground)]">
                    <p>
                      Principal{" "}
                      {formatMoney(item.principalAmount, {
                        currency,
                        mode: numberMode,
                        masked: privacyMode,
                      })}
                    </p>
                    <p className="mt-0.5">
                      {item.interestRate.toFixed(2)}% APR · EMI{" "}
                      {formatMoney(item.emiAmount, {
                        currency,
                        mode: numberMode,
                        masked: privacyMode,
                      })}
                    </p>
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-[11px] tabular-nums text-[var(--muted-foreground)]">
                    <span>Principal repaid</span>
                    <span>{item.paidOffPct.toFixed(1)}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--secondary)]">
                    <div
                      style={{ width: `${item.paidOffPct}%` }}
                      className="h-full bg-[var(--primary)]"
                    />
                  </div>
                </div>
              </CardRoot>
            ))}
          </div>
        )}
      </div>

      <LiabilityModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        editing={editing}
        onSaved={reload}
      />
    </AppShell>
  );
}
