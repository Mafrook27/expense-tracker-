"use client";

import React, { useCallback, useState } from "react";
import { Pencil, Plus, Target, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { MONEY_TABS } from "@/shared/config/navigation";
import { formatMoney } from "@/shared/lib/format";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { AppShell } from "@/shared/ui/app-shell";
import { SectionTabs } from "@/shared/ui/section-tabs";
import { CategoryIconBadge } from "@/features/transactions/components/category-picker-modal";
import { BudgetModal } from "@/features/budgets/components/budget-modal";
import type { BudgetHealthStatus, BudgetsPayload } from "@/features/budgets/types";

function StatusBadge({ status }: { status: BudgetHealthStatus }) {
  if (status === "OVER") {
    return (
      <span className="rounded-full bg-red-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--destructive)]">
        Over limit
      </span>
    );
  }
  if (status === "NEAR_LIMIT") {
    return (
      <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#953D00] dark:text-[#FCBB00]">
        Near limit
      </span>
    );
  }
  return (
    <span className="rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-foreground)]">
      On track
    </span>
  );
}

export function BudgetsPageView({
  initialData,
}: {
  initialData: BudgetsPayload;
}) {
  const {
    state: { currency, numberMode, privacyMode },
  } = usePreferences();

  const [data, setData] = useState<BudgetsPayload>(initialData);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [editingLimit, setEditingLimit] = useState<number | null>(null);

  const reload = useCallback(
    async (targetMonth?: string) => {
      const m = targetMonth ?? data.month;
      const res = await fetch(`/api/budgets?month=${encodeURIComponent(m)}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const next: BudgetsPayload = await res.json();
      setData(next);
    },
    [data.month]
  );

  const handleDelete = async (category: string, label: string) => {
    try {
      const res = await fetch(
        `/api/budgets?category=${encodeURIComponent(category)}`,
        { method: "DELETE" }
      );
      if (!res.ok) throw new Error("Delete failed");
      toast.success(`Removed budget for ${label}`);
      await reload();
    } catch {
      toast.error("Could not delete budget");
    }
  };

  const openEditor = (category?: string, limit?: number) => {
    setEditingCategory(category ?? null);
    setEditingLimit(limit ?? null);
    setModalOpen(true);
  };

  const overallBarPct = Math.min(100, Math.max(0, data.summary.usedPct));
  const overAll = data.summary.remaining < 0;

  return (
    <AppShell onDataReset={() => void reload()}>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl text-[var(--foreground)]">Budgets</h1>
            <p className="text-xs text-[var(--muted-foreground)]">
              {data.summary.budgetedCount} budgeted categories · monthly expense caps
            </p>
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Budget month"
              value={data.month}
              onChange={(e) => void reload(e.target.value)}
              className="rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-xs font-medium text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
            >
              {data.monthOptions.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => openEditor()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-3.5 py-2 text-xs font-medium text-[var(--primary-foreground)] shadow-xs transition-all hover:opacity-95 active:scale-[0.98]"
            >
              <Plus className="h-3.5 w-3.5" />
              Set Budget
            </button>
          </div>
        </div>

        <SectionTabs tabs={MONEY_TABS} />

        {/* Unified Monthly Budget Hero Card */}
        <section className="surface-clay rounded-2xl p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              Monthly Budget Summary ({data.month})
            </p>
            {data.summary.overBudgetCount > 0 ? (
              <span className="rounded-full bg-red-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--destructive)]">
                {data.summary.overBudgetCount} over limit
              </span>
            ) : (
              <span className="chip-pill tabular-nums">
                {data.summary.usedPct.toFixed(0)}% used
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
                Budgeted
              </p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-[var(--foreground)]">
                {formatMoney(data.summary.totalBudgeted, {
                  currency,
                  mode: numberMode,
                  masked: privacyMode,
                })}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
                Spent (Budgeted)
              </p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-[var(--terracotta)]">
                {formatMoney(data.summary.totalSpentBudgeted, {
                  currency,
                  mode: numberMode,
                  masked: privacyMode,
                })}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
                {overAll ? "Over Budget" : "Remaining"}
              </p>
              <p
                className={`mt-1 text-xl font-semibold tabular-nums ${
                  overAll ? "text-[var(--destructive)]" : "text-[var(--primary)]"
                }`}
              >
                {formatMoney(Math.abs(data.summary.remaining), {
                  currency,
                  mode: numberMode,
                  masked: privacyMode,
                })}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
                Total Outflow
              </p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-[var(--foreground)]">
                {formatMoney(data.summary.totalSpentAll, {
                  currency,
                  mode: numberMode,
                  masked: privacyMode,
                })}
              </p>
            </div>
          </div>

          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[var(--secondary)]">
            <div
              style={{ width: `${overallBarPct}%` }}
              className={`h-full rounded-full transition-all duration-300 ${
                overAll
                  ? "bg-[var(--destructive)]"
                  : overallBarPct >= 80
                    ? "bg-[#B7791F]"
                    : "bg-[var(--primary)]"
              }`}
            />
          </div>
        </section>

        {/* Category Budget Cards */}
        {data.budgets.length === 0 ? (
          <section className="surface-clay flex flex-col items-center justify-center rounded-2xl px-6 py-12 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--secondary)] text-[var(--muted-foreground)]">
              <Target className="h-5 w-5" />
            </span>
            <h2 className="mt-3 font-display text-xl text-[var(--foreground)]">
              No category budgets set
            </h2>
            <p className="mt-1 max-w-sm text-xs text-[var(--muted-foreground)]">
              Set monthly spending targets for groceries, dining, utilities, or shopping.
            </p>
            <button
              type="button"
              onClick={() => openEditor()}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-medium text-[var(--primary-foreground)] shadow-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              Set First Budget
            </button>
          </section>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.budgets.map((item) => {
              const barPct = Math.min(100, Math.max(0, item.usedPct));
              const isOver = item.status === "OVER";

              return (
                <article
                  key={item.category}
                  className="group surface-clay-interactive flex flex-col justify-between rounded-2xl p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <CategoryIconBadge categoryKey={item.category} size="md" />
                      <div>
                        <h3 className="text-sm font-semibold text-[var(--foreground)]">
                          {item.label}
                        </h3>
                        <p className="text-[11px] tabular-nums text-[var(--muted-foreground)]">
                          Cap{" "}
                          {formatMoney(item.monthlyLimit, {
                            currency,
                            mode: numberMode,
                            masked: privacyMode,
                          })}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 opacity-75 transition-opacity group-hover:opacity-100">
                      <button
                        type="button"
                        aria-label={`Edit ${item.label} budget`}
                        onClick={() => openEditor(item.category, item.monthlyLimit)}
                        className="rounded-lg p-1.5 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${item.label} budget`}
                        onClick={() => void handleDelete(item.category, item.label)}
                        className="rounded-lg p-1.5 text-[var(--muted-foreground)] transition-colors hover:bg-red-500/10 hover:text-[var(--destructive)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="flex items-baseline justify-between gap-2 tabular-nums">
                      <span className="text-lg font-semibold text-[var(--foreground)]">
                        {formatMoney(item.spent, {
                          currency,
                          mode: numberMode,
                          masked: privacyMode,
                        })}
                      </span>
                      <StatusBadge status={item.status} />
                    </div>

                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--secondary)]">
                      <div
                        style={{ width: `${barPct}%` }}
                        className={`h-full rounded-full transition-all duration-300 ${
                          isOver
                            ? "bg-[var(--destructive)]"
                            : item.status === "NEAR_LIMIT"
                              ? "bg-[#B7791F]"
                              : "bg-[var(--primary)]"
                        }`}
                      />
                    </div>

                    <div className="mt-2 flex items-center justify-between text-[11px] tabular-nums text-[var(--muted-foreground)]">
                      <span>{item.usedPct.toFixed(0)}% used</span>
                      <span>
                        {isOver ? "Over by " : "Left "}
                        {formatMoney(Math.abs(item.remaining), {
                          currency,
                          mode: numberMode,
                          masked: privacyMode,
                        })}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Unbudgeted Spend Strip */}
        {data.unbudgeted.length > 0 ? (
          <section className="surface-clay rounded-2xl p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg text-[var(--foreground)]">
                  Unbudgeted Spend ({data.month})
                </h2>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Categories with expenses this month that do not have a cap yet.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {data.unbudgeted.map((u) => (
                <div
                  key={u.category}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <CategoryIconBadge categoryKey={u.category} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[var(--foreground)]">
                        {u.label}
                      </p>
                      <p className="text-[11px] tabular-nums text-[var(--muted-foreground)]">
                        Spent{" "}
                        {formatMoney(u.spent, {
                          currency,
                          mode: numberMode,
                          masked: privacyMode,
                        })}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openEditor(u.category, Math.ceil(u.spent / 500) * 500)}
                    className="shrink-0 rounded-full bg-[var(--accent)] px-2.5 py-1 text-[11px] font-medium text-[var(--accent-foreground)] transition-opacity hover:opacity-90"
                  >
                    + Set limit
                  </button>
                </div>
              ))}
            </div>
          </section>
        ) : null}
      </div>

      <BudgetModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        initialCategory={editingCategory}
        initialLimit={editingLimit}
        onSaved={() => void reload()}
      />
    </AppShell>
  );
}
