"use client";

import React, { useCallback, useState } from "react";
import {
  Check,
  Pause,
  Pencil,
  Play,
  Plus,
  Repeat,
  Send,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { MONEY_TABS } from "@/shared/config/navigation";
import { formatMoney, getCategoryLabel } from "@/shared/lib/format";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { AppShell } from "@/shared/ui/app-shell";
import { SectionTabs } from "@/shared/ui/section-tabs";
import { CategoryIconBadge } from "@/features/transactions/components/category-picker-modal";
import { RecurringModal } from "@/features/recurring/components/recurring-modal";
import type {
  RecurringPayload,
  RecurringRuleItem,
} from "@/features/recurring/types";

export function RecurringPageView({
  initialData,
}: {
  initialData: RecurringPayload;
}) {
  const {
    state: { currency, numberMode, privacyMode },
  } = usePreferences();

  const [data, setData] = useState<RecurringPayload>(initialData);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RecurringRuleItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const res = await fetch("/api/recurring", { cache: "no-store" });
    if (!res.ok) return;
    const next: RecurringPayload = await res.json();
    setData(next);
  }, []);

  const handlePostForMonth = async (rule: RecurringRuleItem) => {
    setBusyId(rule.id);
    try {
      const res = await fetch(`/api/recurring/${rule.id}/post`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not post transaction");
      toast.success(`Posted "${rule.description}" for ${data.currentMonth}`);
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Post failed");
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleActive = async (rule: RecurringRuleItem) => {
    setBusyId(rule.id);
    try {
      const res = await fetch(`/api/recurring/${rule.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !rule.active }),
      });
      if (!res.ok) throw new Error("Update failed");
      toast.success(
        rule.active
          ? `Paused "${rule.description}"`
          : `Resumed "${rule.description}"`
      );
      await reload();
    } catch {
      toast.error("Could not update status");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (rule: RecurringRuleItem) => {
    try {
      const res = await fetch(`/api/recurring/${rule.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      toast.success(`Deleted "${rule.description}"`);
      await reload();
    } catch {
      toast.error("Could not delete rule");
    }
  };

  return (
    <AppShell onDataReset={reload}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl text-[var(--foreground)]">
              Recurring
            </h1>
            <p className="text-xs text-[var(--muted-foreground)]">
              {data.summary.activeRules} active monthly templates ·{" "}
              {data.summary.pendingCount} pending for {data.currentMonth}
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
            Add Recurring
          </button>
        </div>

        <SectionTabs tabs={MONEY_TABS} />

        {/* Unified Summary Strip */}
        <section className="surface-clay rounded-2xl p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              Monthly Automated Schedule ({data.currentMonth})
            </p>
            <span className="chip-pill tabular-nums">
              {data.summary.totalRules}{" "}
              {data.summary.totalRules === 1 ? "template" : "templates"}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
                Recurring Income
              </p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-[var(--primary)]">
                {formatMoney(data.summary.monthlyIncome, {
                  currency,
                  mode: numberMode,
                  masked: privacyMode,
                })}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
                Monthly Bills
              </p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-[var(--destructive)]">
                {formatMoney(data.summary.monthlyBills, {
                  currency,
                  mode: numberMode,
                  masked: privacyMode,
                })}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
                Automated SIPs
              </p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-[var(--chart-1)]">
                {formatMoney(data.summary.monthlyInvestments, {
                  currency,
                  mode: numberMode,
                  masked: privacyMode,
                })}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
                Pending ({data.currentMonth})
              </p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-[var(--foreground)]">
                {data.summary.pendingCount}
              </p>
            </div>
          </div>
        </section>

        {/* Rules List */}
        {data.rules.length === 0 ? (
          <section className="surface-clay flex flex-col items-center justify-center rounded-2xl px-6 py-12 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--secondary)] text-[var(--muted-foreground)]">
              <Repeat className="h-5 w-5" />
            </span>
            <h2 className="mt-3 font-display text-xl text-[var(--foreground)]">
              No recurring templates yet
            </h2>
            <p className="mt-1 max-w-sm text-xs text-[var(--muted-foreground)]">
              Save monthly salary credits, rent, EMIs, and SIPs once and post them in one click.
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
              Add First Rule
            </button>
          </section>
        ) : (
          <section className="surface-clay overflow-hidden rounded-2xl divide-y divide-[var(--border)]">
            {data.rules.map((rule) => {
              const isIn = rule.type === "INCOME";
              const isOut = rule.type === "EXPENSE";
              const isBusy = busyId === rule.id;

              return (
                <div
                  key={rule.id}
                  className={`group flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-[var(--background)]/55 ${
                    !rule.active ? "opacity-65" : ""
                  }`}
                >
                  <div className="flex min-w-[210px] flex-1 items-center gap-3">
                    <CategoryIconBadge categoryKey={rule.category} size="md" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-semibold text-[var(--foreground)]">
                          {rule.description}
                        </span>
                        <span className="rounded-full bg-[var(--secondary)] px-2 py-0.5 text-[10px] font-medium tabular-nums text-[var(--muted-foreground)]">
                          Day {rule.dayOfMonth}
                        </span>
                        {!rule.active ? (
                          <span className="rounded-full bg-amber-500/12 px-2 py-0.5 text-[10px] font-medium text-[#B7791F]">
                            Paused
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                        {getCategoryLabel(rule.category)} · {rule.accountName}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <span
                      className={`text-sm font-semibold tabular-nums ${
                        isIn
                          ? "text-[var(--primary)]"
                          : isOut
                            ? "text-[var(--destructive)]"
                            : "text-[var(--chart-1)]"
                      }`}
                    >
                      {formatMoney(isOut ? -rule.amount : rule.amount, {
                        currency,
                        mode: numberMode,
                        signed: isIn,
                        masked: privacyMode,
                      })}
                    </span>

                    {rule.isPostedThisMonth ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-foreground)]">
                        <Check className="h-3 w-3" />
                        Posted
                      </span>
                    ) : rule.active ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handlePostForMonth(rule)}
                        className="inline-flex items-center gap-1 rounded-xl bg-[var(--primary)] px-3 py-1.5 text-[11px] font-medium text-[var(--primary-foreground)] shadow-2xs transition-all hover:opacity-95 active:scale-[0.98] disabled:opacity-60"
                      >
                        <Send className="h-3 w-3" />
                        Post {data.currentMonth}
                      </button>
                    ) : null}

                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        title={rule.active ? "Pause rule" : "Resume rule"}
                        aria-label={rule.active ? "Pause rule" : "Resume rule"}
                        onClick={() => void handleToggleActive(rule)}
                        className="rounded-lg p-1.5 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
                      >
                        {rule.active ? (
                          <Pause className="h-3.5 w-3.5" />
                        ) : (
                          <Play className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        aria-label={`Edit ${rule.description}`}
                        onClick={() => {
                          setEditing(rule);
                          setModalOpen(true);
                        }}
                        className="rounded-lg p-1.5 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${rule.description}`}
                        onClick={() => void handleDelete(rule)}
                        className="rounded-lg p-1.5 text-[var(--muted-foreground)] transition-colors hover:bg-red-500/10 hover:text-[var(--destructive)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        )}
      </div>

      <RecurringModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        accounts={data.accounts}
        editing={editing}
        onSaved={() => void reload()}
      />
    </AppShell>
  );
}
