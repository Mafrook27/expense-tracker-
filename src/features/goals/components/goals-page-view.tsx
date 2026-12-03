"use client";

import React, { useCallback, useState } from "react";
import { Flag, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ESSENTIALS_TABS } from "@/shared/config/navigation";
import { formatMoney } from "@/shared/lib/format";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { AppShell } from "@/shared/ui/app-shell";
import { SectionTabs } from "@/shared/ui/section-tabs";
import {
  GOAL_CATEGORY_CONFIG,
  GoalModal,
} from "@/features/goals/components/goal-modal";
import type {
  GoalHealthStatus,
  GoalItem,
  GoalsPayload,
} from "@/features/goals/types";

function GoalStatusBadge({ status }: { status: GoalHealthStatus }) {
  if (status === "ACHIEVED") {
    return (
      <span className="rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-foreground)]">
        Achieved
      </span>
    );
  }
  if (status === "BEHIND") {
    return (
      <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#953D00] dark:text-[#FCBB00]">
        Pace behind
      </span>
    );
  }
  return (
    <span className="rounded-full bg-blue-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#1E4D8C] dark:text-[#5A8FD6]">
      On track
    </span>
  );
}

export function GoalsPageView({
  initialData,
}: {
  initialData: GoalsPayload;
}) {
  const {
    state: { currency, numberMode, privacyMode },
  } = usePreferences();

  const [data, setData] = useState<GoalsPayload>(initialData);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<GoalItem | null>(null);

  const reload = useCallback(async () => {
    const res = await fetch("/api/goals", { cache: "no-store" });
    if (!res.ok) return;
    const next: GoalsPayload = await res.json();
    setData(next);
  }, []);

  const handleQuickTopUp = async (goal: GoalItem, delta: number) => {
    try {
      const res = await fetch(`/api/goals/${goal.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentAmount: goal.currentAmount + delta }),
      });
      if (!res.ok) throw new Error("Update failed");
      toast.success(`Added ${formatMoney(delta, { currency, mode: numberMode })} to "${goal.name}"`);
      await reload();
    } catch {
      toast.error("Could not update goal");
    }
  };

  const handleDelete = async (goal: GoalItem) => {
    try {
      const res = await fetch(`/api/goals/${goal.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      toast.success(`Removed "${goal.name}"`);
      await reload();
    } catch {
      toast.error("Could not delete goal");
    }
  };

  return (
    <AppShell onDataReset={reload}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl text-[var(--foreground)]">Goals</h1>
            <p className="text-xs text-[var(--muted-foreground)]">
              {data.summary.count} financial milestones ·{" "}
              {data.summary.achievedCount} achieved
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
            Add Goal
          </button>
        </div>

        <SectionTabs tabs={ESSENTIALS_TABS} />

        {/* Unified Goals Overview Card */}
        <section className="surface-clay rounded-2xl p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              Portfolio Goal Progress
            </p>
            <span className="chip-pill tabular-nums">
              {data.summary.overallProgressPct.toFixed(0)}% funded
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
                Saved Across Goals
              </p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-[var(--primary)]">
                {formatMoney(data.summary.totalCurrent, {
                  currency,
                  mode: numberMode,
                  masked: privacyMode,
                })}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
                Combined Target
              </p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-[var(--foreground)]">
                {formatMoney(data.summary.totalTarget, {
                  currency,
                  mode: numberMode,
                  masked: privacyMode,
                })}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
                Planned Monthly Pace
              </p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-[var(--chart-1)]">
                {formatMoney(data.summary.totalMonthlyContribution, {
                  currency,
                  mode: numberMode,
                  masked: privacyMode,
                })}
                <span className="text-xs font-normal text-[var(--muted-foreground)]">
                  /mo
                </span>
              </p>
            </div>
          </div>

          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[var(--secondary)]">
            <div
              style={{ width: `${data.summary.overallProgressPct}%` }}
              className="h-full rounded-full bg-[var(--primary)] transition-all duration-300"
            />
          </div>
        </section>

        {/* Goal Cards */}
        {data.goals.length === 0 ? (
          <section className="surface-clay flex flex-col items-center justify-center rounded-2xl px-6 py-12 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--secondary)] text-[var(--muted-foreground)]">
              <Flag className="h-5 w-5" />
            </span>
            <h2 className="mt-3 font-display text-xl text-[var(--foreground)]">
              No financial goals yet
            </h2>
            <p className="mt-1 max-w-sm text-xs text-[var(--muted-foreground)]">
              Create your first savings or investment target for emergencies, home prepayment, travel, or FI.
            </p>
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-medium text-[var(--primary-foreground)] shadow-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Goal
            </button>
          </section>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {data.goals.map((goal) => {
              const cfg = GOAL_CATEGORY_CONFIG[goal.category] ?? GOAL_CATEGORY_CONFIG.GENERAL;
              const Icon = cfg.solid;

              return (
                <article
                  key={goal.id}
                  className="group surface-clay-interactive flex flex-col justify-between rounded-2xl p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span
                        style={{ backgroundColor: cfg.color }}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white shadow-2xs"
                      >
                        <Icon className="h-4.5 w-4.5" />
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-[var(--foreground)]">
                            {goal.name}
                          </h3>
                          <GoalStatusBadge status={goal.status} />
                        </div>
                        <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                          {cfg.label} · Target {goal.targetDate} ({goal.monthsRemaining}m left)
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 opacity-75 transition-opacity group-hover:opacity-100">
                      <button
                        type="button"
                        aria-label={`Edit ${goal.name}`}
                        onClick={() => {
                          setEditing(goal);
                          setModalOpen(true);
                        }}
                        className="rounded-lg p-1.5 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${goal.name}`}
                        onClick={() => void handleDelete(goal)}
                        className="rounded-lg p-1.5 text-[var(--muted-foreground)] transition-colors hover:bg-red-500/10 hover:text-[var(--destructive)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {goal.notes ? (
                    <p className="mt-2.5 text-xs text-[var(--muted-foreground)]">
                      {goal.notes}
                    </p>
                  ) : null}

                  <div className="mt-4">
                    <div className="flex items-baseline justify-between gap-2 text-xs tabular-nums">
                      <div>
                        <span className="text-base font-semibold text-[var(--foreground)]">
                          {formatMoney(goal.currentAmount, {
                            currency,
                            mode: numberMode,
                            masked: privacyMode,
                          })}
                        </span>
                        <span className="ml-1 text-[var(--muted-foreground)]">
                          /{" "}
                          {formatMoney(goal.targetAmount, {
                            currency,
                            mode: numberMode,
                            masked: privacyMode,
                          })}
                        </span>
                      </div>
                      <span className="font-semibold text-[var(--primary)]">
                        {goal.progressPct.toFixed(0)}%
                      </span>
                    </div>

                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--secondary)]">
                      <div
                        style={{
                          width: `${goal.progressPct}%`,
                          backgroundColor: cfg.color,
                        }}
                        className="h-full rounded-full transition-all duration-300"
                      />
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] tabular-nums">
                      <span className="text-[var(--muted-foreground)]">
                        Planned{" "}
                        <strong className="text-[var(--foreground)]">
                          {formatMoney(goal.monthlyContribution, {
                            currency,
                            mode: numberMode,
                            masked: privacyMode,
                          })}
                          /mo
                        </strong>{" "}
                        {goal.status === "BEHIND" && goal.remainingAmount > 0 ? (
                          <span className="text-[#953D00] dark:text-[#FCBB00]">
                            · needs{" "}
                            {formatMoney(goal.requiredMonthly, {
                              currency,
                              mode: numberMode,
                              masked: privacyMode,
                            })}
                            /mo
                          </span>
                        ) : null}
                      </span>

                      {goal.status !== "ACHIEVED" ? (
                        <button
                          type="button"
                          onClick={() =>
                            void handleQuickTopUp(
                              goal,
                              goal.monthlyContribution > 0 ? goal.monthlyContribution : 10000
                            )
                          }
                          className="rounded-full bg-[var(--accent)] px-2.5 py-0.5 font-medium text-[var(--accent-foreground)] transition-opacity hover:opacity-90"
                        >
                          + Log{" "}
                          {formatMoney(
                            goal.monthlyContribution > 0 ? goal.monthlyContribution : 10000,
                            { currency, mode: "compact", masked: privacyMode }
                          )}
                        </button>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <GoalModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        editing={editing}
        onSaved={() => void reload()}
      />
    </AppShell>
  );
}
