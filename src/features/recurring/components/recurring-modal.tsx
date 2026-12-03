"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, X } from "lucide-react";
import { toast } from "sonner";
import {
  CATEGORY_META,
  formatMoney,
  type TransactionType,
} from "@/shared/lib/format";
import { usePreferences } from "@/shared/providers/preferences-provider";
import {
  CategoryIconBadge,
  CategoryPickerModal,
} from "@/features/transactions/components/category-picker-modal";
import type { AccountOption } from "@/features/transactions/types";
import type { RecurringRuleItem } from "@/features/recurring/types";

interface RecurringModalProps {
  open: boolean;
  onClose: () => void;
  accounts: AccountOption[];
  editing?: RecurringRuleItem | null;
  onSaved: () => void;
}

const TYPES: { value: TransactionType; label: string }[] = [
  { value: "EXPENSE", label: "Expense" },
  { value: "INCOME", label: "Income" },
  { value: "INVESTMENT", label: "Investment" },
  { value: "TRANSFER", label: "Transfer" },
];

function categoriesForType(type: TransactionType) {
  return Object.entries(CATEGORY_META)
    .filter(([, meta]) => meta.types.includes(type))
    .map(([key, meta]) => ({ key, label: meta.label }));
}

export function RecurringModal(props: RecurringModalProps) {
  if (!props.open) return null;
  const key = props.editing?.id ?? "new-recurring";
  return <RecurringModalForm key={key} {...props} />;
}

function RecurringModalForm({
  onClose,
  accounts,
  editing,
  onSaved,
}: RecurringModalProps) {
  const {
    state: { currency, numberMode, privacyMode },
  } = usePreferences();

  const amountRef = useRef<HTMLInputElement>(null);
  const initialType = editing?.type ?? "EXPENSE";
  const initialCats = categoriesForType(initialType);

  const [type, setType] = useState<TransactionType>(initialType);
  const [category, setCategory] = useState(
    editing?.category ?? initialCats[0]?.key ?? "EMI_LOANS"
  );
  const [accountId, setAccountId] = useState(
    editing?.accountId ?? accounts[0]?.id ?? ""
  );
  const [description, setDescription] = useState(editing?.description ?? "");
  const [amount, setAmount] = useState(editing ? String(editing.amount) : "");
  const [dayOfMonth, setDayOfMonth] = useState(
    editing ? String(editing.dayOfMonth) : "5"
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const validCats = useMemo(() => categoriesForType(type), [type]);
  const quickCats = useMemo(() => {
    const topSix = validCats.slice(0, 6);
    if (topSix.some((c) => c.key === category)) return topSix;
    const found = validCats.find((c) => c.key === category);
    return found ? [found, ...validCats.slice(0, 5)] : topSix;
  }, [validCats, category]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !pickerOpen) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, pickerOpen]);

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const nextCats = categoriesForType(nextType);
    if (!nextCats.some((c) => c.key === category)) {
      setCategory(nextCats[0]?.key ?? "OTHER");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    const dayNum = Number(dayOfMonth);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast.error("Enter a valid positive amount");
      amountRef.current?.focus();
      return;
    }
    if (!accountId) {
      toast.error("Select an account");
      return;
    }
    if (!description.trim()) {
      toast.error("Enter a description");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        accountId,
        type,
        category,
        description: description.trim(),
        amount: numericAmount,
        dayOfMonth: Math.min(28, Math.max(1, Math.round(dayNum || 1))),
        active: editing?.active ?? true,
      };

      const url = editing ? `/api/recurring/${editing.id}` : "/api/recurring";
      const method = editing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not save template");

      toast.success(editing ? "Recurring rule updated" : "Recurring rule added");
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div
        onMouseDown={(e) => {
          if (e.target === e.currentTarget && !pickerOpen) onClose();
        }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[3px]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rec-modal-title"
      >
        <div className="surface-clay animate-modal-enter max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl p-6 shadow-2xl">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2
                id="rec-modal-title"
                className="font-display text-2xl tracking-tight text-[var(--foreground)]"
              >
                {editing ? "Edit Recurring Rule" : "New Recurring Rule"}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                Automate monthly bills, salary, or SIP templates.
              </p>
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
            <div className="grid grid-cols-4 gap-1 rounded-full bg-[var(--secondary)] p-1">
              {TYPES.map((t) => {
                const active = type === t.value;
                return (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => handleTypeChange(t.value)}
                    className={`rounded-full px-2 py-1.5 text-xs font-medium transition-all ${
                      active
                        ? "bg-[var(--card)] text-[var(--foreground)] shadow-xs"
                        : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <label className="block rounded-2xl border border-[var(--primary)]/35 bg-[var(--accent)]/45 px-4 py-3 focus-within:border-[var(--primary)]">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                Monthly Amount (INR)
              </span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-display text-3xl leading-none text-[var(--primary)]">
                  ₹
                </span>
                <input
                  ref={amountRef}
                  type="number"
                  step="any"
                  min="1"
                  required
                  autoFocus
                  placeholder="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="no-spinner w-full bg-transparent text-3xl font-semibold tracking-tight tabular-nums text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/45 outline-none"
                />
              </div>
            </label>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--muted-foreground)]">
                  Category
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
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-medium transition-all ${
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

            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Description
              <input
                type="text"
                required
                maxLength={160}
                placeholder="e.g., Home Loan EMI, Fiber Internet, or Nifty 50 SIP"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3.5 py-2.5 text-sm text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
              />
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block text-xs font-medium text-[var(--muted-foreground)]">
                Account
                <select
                  value={accountId}
                  onChange={(e) => setAccountId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2.5 text-xs font-medium text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
                >
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} (
                      {formatMoney(acc.balance, {
                        currency,
                        mode: numberMode,
                        masked: privacyMode,
                      })}
                      )
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-medium text-[var(--muted-foreground)]">
                Due Day of Month (1–28)
                <input
                  type="number"
                  min={1}
                  max={28}
                  required
                  value={dayOfMonth}
                  onChange={(e) => setDayOfMonth(e.target.value)}
                  className="no-spinner mt-1.5 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-xs font-semibold tabular-nums text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
                />
              </label>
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
                  {submitting
                    ? "Saving..."
                    : editing
                      ? "Save Changes"
                      : "Save Rule"}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      <CategoryPickerModal
        open={pickerOpen}
        type={type}
        selected={category}
        onSelect={(key) => setCategory(key)}
        onClose={() => setPickerOpen(false)}
      />
    </>
  );
}
