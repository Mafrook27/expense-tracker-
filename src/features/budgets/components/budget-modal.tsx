"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, X } from "lucide-react";
import { toast } from "sonner";
import { CATEGORY_META, getCategoryLabel } from "@/shared/lib/format";
import { ModalPortal } from "@/shared/ui/modal-portal";
import {
  CategoryIconBadge,
  CategoryPickerModal,
} from "@/features/transactions/components/category-picker-modal";

interface BudgetModalProps {
  open: boolean;
  onClose: () => void;
  initialCategory?: string | null;
  initialLimit?: number | null;
  onSaved: () => void;
}

export function BudgetModal(props: BudgetModalProps) {
  if (!props.open) return null;
  const key = `${props.initialCategory ?? "new"}-${props.initialLimit ?? "empty"}`;
  return <BudgetModalForm key={key} {...props} />;
}

function BudgetModalForm({
  onClose,
  initialCategory,
  initialLimit,
  onSaved,
}: BudgetModalProps) {
  const limitInputRef = useRef<HTMLInputElement>(null);

  const expenseCategories = useMemo(
    () =>
      Object.entries(CATEGORY_META)
        .filter(([, meta]) => meta.types.includes("EXPENSE"))
        .map(([key, meta]) => ({ key, label: meta.label })),
    []
  );

  const [category, setCategory] = useState(
    initialCategory ?? expenseCategories[0]?.key ?? "FOOD"
  );
  const [monthlyLimit, setMonthlyLimit] = useState(
    initialLimit !== null && initialLimit !== undefined ? String(initialLimit) : ""
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const quickCats = useMemo(() => {
    const topSix = expenseCategories.slice(0, 6);
    if (topSix.some((c) => c.key === category)) return topSix;
    const found = expenseCategories.find((c) => c.key === category);
    return found ? [found, ...expenseCategories.slice(0, 5)] : topSix;
  }, [expenseCategories, category]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !pickerOpen) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, pickerOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const limitNum = Number(monthlyLimit);
    if (!Number.isFinite(limitNum) || limitNum < 0) {
      toast.error("Enter a valid non-negative budget limit");
      limitInputRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/budgets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, monthlyLimit: limitNum }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not save budget");

      toast.success(`Budget updated for ${getCategoryLabel(category)}`);
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalPortal>
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget && !pickerOpen) onClose();
        }}
        className="fixed inset-0 z-[100] flex items-end justify-center bg-black/45 p-3 backdrop-blur-[3px] sm:items-center sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="budget-modal-title"
      >
        <div className="surface-clay animate-modal-enter max-h-[88dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-2xl p-5 shadow-2xl sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <CategoryIconBadge categoryKey={category} size="md" />
              <div>
                <h2
                  id="budget-modal-title"
                  className="font-display text-2xl tracking-tight text-[var(--foreground)]"
                >
                  Set Monthly Budget
                </h2>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Track spending against a target monthly cap.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Hero Monthly Limit */}
            <label className="block rounded-2xl border border-[var(--primary)]/35 bg-[var(--accent)]/45 px-4 py-3 transition-colors focus-within:border-[var(--primary)]">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                Monthly Limit (INR)
              </span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-display text-3xl leading-none text-[var(--primary)]">
                  ₹
                </span>
                <input
                  ref={limitInputRef}
                  type="number"
                  step="any"
                  min="0"
                  required
                  autoFocus
                  placeholder="10000"
                  value={monthlyLimit}
                  onChange={(e) => setMonthlyLimit(e.target.value)}
                  className="no-spinner w-full bg-transparent text-3xl font-semibold tracking-tight tabular-nums text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/45 outline-none"
                />
              </div>
            </label>

            {/* Quick Expense Category Pills */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--muted-foreground)]">
                  Expense Category
                </span>
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[var(--primary)] hover:underline"
                >
                  All categories
                  <ChevronRight className="h-3 w-3" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {quickCats.map((c) => {
                  const selected = category === c.key;
                  return (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => setCategory(c.key)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-medium transition-all active:scale-[0.98] ${
                        selected
                          ? "border-[var(--primary)] bg-[var(--accent)] text-[var(--accent-foreground)] shadow-2xs"
                          : "border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] hover:bg-[var(--secondary)]"
                      }`}
                    >
                      <CategoryIconBadge categoryKey={c.key} size="sm" />
                      <span>{c.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] pt-3.5">
              <span className="hidden text-[11px] text-[var(--muted-foreground)] sm:inline">
                Esc to close
              </span>
              <div className="ml-auto flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-[var(--border)] px-3.5 py-2 text-xs font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--secondary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-medium text-[var(--primary-foreground)] shadow-xs transition-all hover:opacity-95 active:scale-[0.98] disabled:opacity-60"
                >
                  {submitting ? "Saving..." : "Save Budget"}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      <CategoryPickerModal
        open={pickerOpen}
        type="EXPENSE"
        selected={category}
        onSelect={(key) => setCategory(key)}
        onClose={() => setPickerOpen(false)}
      />
    </ModalPortal>
  );
}
