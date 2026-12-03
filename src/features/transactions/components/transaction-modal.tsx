"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronRight, Repeat, X } from "lucide-react";
import { toast } from "sonner";
import {
  CATEGORY_META,
  type TransactionType,
} from "@/shared/lib/format";
import { ModalPortal } from "@/shared/ui/modal-portal";
import { AccountQuickSelect } from "@/features/accounts/components/account-quick-select";
import {
  CategoryIconBadge,
  CategoryPickerModal,
} from "@/features/transactions/components/category-picker-modal";
import type { AccountOption, EditableTransaction } from "@/features/transactions/types";

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  accounts: AccountOption[];
  initialType?: TransactionType;
  editing?: EditableTransaction | null;
  onSaved: () => void;
}

const TYPES: {
  value: TransactionType;
  label: string;
  cta: string;
  placeholder: string;
  heroTone: string;
  currencyTone: string;
}[] = [
  {
    value: "EXPENSE",
    label: "Expense",
    cta: "Save Expense",
    placeholder: "e.g., Dinner at Third Wave Coffee or Metro top-up",
    heroTone:
      "border-[var(--terracotta)]/35 bg-[var(--terracotta-soft)]/55 focus-within:border-[var(--terracotta)]",
    currencyTone: "text-[var(--terracotta)]",
  },
  {
    value: "INCOME",
    label: "Income",
    cta: "Save Income",
    placeholder: "e.g., Monthly salary credit or freelance invoice",
    heroTone:
      "border-[var(--primary)]/35 bg-[var(--accent)]/60 focus-within:border-[var(--primary)]",
    currencyTone: "text-[var(--primary)]",
  },
  {
    value: "INVESTMENT",
    label: "Investment",
    cta: "Save Investment",
    placeholder: "e.g., Nifty 50 Index SIP or PPF contribution",
    heroTone:
      "border-[var(--chart-1)]/35 bg-blue-500/[0.06] focus-within:border-[var(--chart-1)]",
    currencyTone: "text-[var(--chart-1)]",
  },
  {
    value: "TRANSFER",
    label: "Transfer",
    cta: "Save Transfer",
    placeholder: "e.g., Sweep to savings or credit card bill transfer",
    heroTone:
      "border-[var(--border)] bg-[var(--secondary)]/55 focus-within:border-[var(--ring)]",
    currencyTone: "text-[var(--foreground)]",
  },
];

function categoriesForType(type: TransactionType) {
  return Object.entries(CATEGORY_META)
    .filter(([, meta]) => meta.types.includes(type))
    .map(([key, meta]) => ({ key, label: meta.label }));
}

function isoDaysAgo(days: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() - days);
  return dt.toISOString().slice(0, 10);
}

export function TransactionModal(props: TransactionModalProps) {
  if (!props.open) return null;
  const formKey = props.editing?.id ?? `new-${props.initialType ?? "EXPENSE"}`;
  return <TransactionModalForm key={formKey} {...props} />;
}

function TransactionModalForm({
  onClose,
  accounts,
  initialType = "EXPENSE",
  editing,
  onSaved,
}: TransactionModalProps) {
  const defaultType = editing?.type ?? initialType;
  const defaultCats = categoriesForType(defaultType);
  const amountInputRef = useRef<HTMLInputElement>(null);

  const [type, setType] = useState<TransactionType>(defaultType);
  const [category, setCategory] = useState(
    editing?.category ?? defaultCats[0]?.key ?? "OTHER"
  );
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [accountId, setAccountId] = useState(
    editing?.accountId ?? accounts[0]?.id ?? ""
  );
  const [amount, setAmount] = useState(editing ? String(editing.amount) : "");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [date, setDate] = useState(editing?.date ?? isoDaysAgo(0));
  const [isRecurring, setIsRecurring] = useState(editing?.isRecurring ?? false);
  const [tags, setTags] = useState(editing?.tags ?? "");
  const [notes, setNotes] = useState(editing?.notes ?? "");
  const [detailsOpen, setDetailsOpen] = useState(
    Boolean(editing?.notes || editing?.isRecurring || editing?.tags)
  );
  const [submittingMode, setSubmittingMode] = useState<"close" | "another" | null>(
    null
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !categoryModalOpen && !accountModalOpen) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, categoryModalOpen, accountModalOpen]);

  const typeMeta = TYPES.find((t) => t.value === type) ?? TYPES[0];
  const validCats = useMemo(() => categoriesForType(type), [type]);

  const quickCats = useMemo(() => {
    const topSix = validCats.slice(0, 6);
    if (topSix.some((c) => c.key === category)) return topSix;
    const active = validCats.find((c) => c.key === category);
    return active ? [active, ...validCats.slice(0, 5)] : topSix;
  }, [validCats, category]);

  const todayIso = isoDaysAgo(0);
  const yesterdayIso = isoDaysAgo(1);

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const nextCats = categoriesForType(nextType);
    if (!nextCats.some((c) => c.key === category)) {
      setCategory(nextCats[0]?.key ?? "OTHER");
    }
  };

  const submitEntry = async (addAnother: boolean) => {
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast.error("Enter a valid positive amount");
      amountInputRef.current?.focus();
      return;
    }
    const effectiveAccountId = accountId || accounts[0]?.id || "";
    if (!effectiveAccountId) {
      toast.error("Add or select an account first");
      return;
    }
    if (!description.trim()) {
      toast.error("Enter a description");
      return;
    }

    setSubmittingMode(addAnother ? "another" : "close");
    try {
      const payload = {
        accountId: effectiveAccountId,
        type,
        category,
        description: description.trim(),
        amount: numericAmount,
        currency: "INR",
        date,
        isRecurring,
        tags: tags.trim(),
        notes: notes.trim() ? notes.trim() : null,
      };

      const url = editing ? `/api/transactions/${editing.id}` : "/api/transactions";
      const method = editing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Could not save transaction");
      }

      toast.success(
        editing
          ? "Transaction updated"
          : addAnother
            ? "Saved — ready for next entry"
            : "Transaction recorded"
      );
      onSaved();

      if (addAnother && !editing) {
        setAmount("");
        setDescription("");
        setTags("");
        setNotes("");
        setTimeout(() => amountInputRef.current?.focus(), 20);
      } else {
        onClose();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSubmittingMode(null);
    }
  };

  return (
    <ModalPortal>
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget && !categoryModalOpen && !accountModalOpen) {
            onClose();
          }
        }}
        className="fixed inset-0 z-[100] flex items-end justify-center bg-black/45 p-3 backdrop-blur-[3px] sm:items-center sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tx-modal-title"
      >
        <div className="surface-clay animate-modal-enter max-h-[88dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-2xl p-5 shadow-2xl sm:max-h-[90dvh] sm:p-6">
          {/* Header */}
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2
                id="tx-modal-title"
                className="font-display text-2xl tracking-tight text-[var(--foreground)]"
              >
                {editing ? "Edit Transaction" : "New Transaction"}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                Balances reconcile automatically on save.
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

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitEntry(false);
            }}
            className="space-y-4"
          >
            {/* Segmented Type Control */}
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

            {/* Hero Amount Input */}
            <label
              className={`block rounded-2xl border px-4 py-3 transition-colors ${typeMeta.heroTone}`}
            >
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                Amount (INR)
              </span>
              <div className="mt-1 flex items-baseline gap-2">
                <span
                  className={`font-display text-3xl leading-none ${typeMeta.currencyTone}`}
                >
                  ₹
                </span>
                <input
                  ref={amountInputRef}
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

            {/* Quick Category Strip + All Categories Trigger */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--muted-foreground)]">
                  Category
                </span>
                <button
                  type="button"
                  onClick={() => setCategoryModalOpen(true)}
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

            {/* Description */}
            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Description
              <input
                type="text"
                required
                maxLength={160}
                placeholder={typeMeta.placeholder}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3.5 py-2.5 text-sm text-[var(--foreground)] outline-none transition-colors focus:border-[var(--ring)]"
              />
            </label>

            {/* Account + Date */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <AccountQuickSelect
                accounts={accounts}
                value={accountId}
                onChange={setAccountId}
                onAccountCreated={() => onSaved()}
                onModalOpenChange={setAccountModalOpen}
              />

              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[var(--muted-foreground)]">
                    Date
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setDate(todayIso)}
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium transition-colors ${
                        date === todayIso
                          ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                          : "text-[var(--muted-foreground)] hover:bg-[var(--secondary)]"
                      }`}
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      onClick={() => setDate(yesterdayIso)}
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium transition-colors ${
                        date === yesterdayIso
                          ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                          : "text-[var(--muted-foreground)] hover:bg-[var(--secondary)]"
                      }`}
                    >
                      Yesterday
                    </button>
                  </div>
                </div>
                <input
                  aria-label="Date"
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-xs font-medium tabular-nums text-[var(--foreground)] outline-none transition-colors focus:border-[var(--ring)]"
                />
              </div>
            </div>

            {/* Progressive Disclosure: Notes & Recurring */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--background)]/65">
              <button
                type="button"
                onClick={() => setDetailsOpen((prev) => !prev)}
                className="flex w-full items-center justify-between px-3.5 py-2 text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              >
                <span>
                  {detailsOpen ? "Optional details" : "+ Add note, tags or recurring"}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-150 ${
                    detailsOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {detailsOpen ? (
                <div className="space-y-3 border-t border-[var(--border)] px-3.5 py-3">
                  <input
                    type="text"
                    maxLength={160}
                    aria-label="Tags"
                    placeholder="Tags (comma separated, e.g., tax-deductible, work)"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    className="w-full rounded-xl border border-[var(--input)] bg-[var(--card)] px-3 py-2 text-xs text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
                  />

                  <input
                    type="text"
                    maxLength={400}
                    aria-label="Notes"
                    placeholder="Optional memo, split note, or receipt ref..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full rounded-xl border border-[var(--input)] bg-[var(--card)] px-3 py-2 text-xs text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
                  />

                  <button
                    type="button"
                    role="switch"
                    aria-checked={isRecurring}
                    onClick={() => setIsRecurring((prev) => !prev)}
                    className="flex w-full items-center justify-between rounded-xl px-1 py-0.5 text-left"
                  >
                    <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--foreground)]">
                      <Repeat className="h-3.5 w-3.5 text-[var(--muted-foreground)]" />
                      Repeat monthly
                    </span>
                    <span
                      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                        isRecurring ? "bg-[var(--primary)]" : "bg-[var(--border)]"
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform ${
                          isRecurring ? "translate-x-4.5" : "translate-x-1"
                        }`}
                      />
                    </span>
                  </button>
                </div>
              ) : null}
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3.5">
              <span className="hidden text-[11px] text-[var(--muted-foreground)] sm:inline">
                Esc to close
              </span>

              <div className="ml-auto flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-[var(--border)] px-3.5 py-2 text-xs font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--secondary)]"
                >
                  Cancel
                </button>
                {!editing ? (
                  <button
                    type="button"
                    disabled={submittingMode !== null}
                    onClick={() => void submitEntry(true)}
                    className="rounded-xl border border-[var(--primary)]/35 bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-[var(--accent-foreground)] transition-colors hover:opacity-90 disabled:opacity-60"
                  >
                    {submittingMode === "another" ? "Saving..." : "Save & add another"}
                  </button>
                ) : null}
                <button
                  type="submit"
                  disabled={submittingMode !== null}
                  className="rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-medium text-[var(--primary-foreground)] shadow-xs transition-all hover:opacity-95 active:scale-[0.98] disabled:opacity-60"
                >
                  {submittingMode === "close"
                    ? "Saving..."
                    : editing
                      ? "Save Changes"
                      : typeMeta.cta}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      <CategoryPickerModal
        open={categoryModalOpen}
        type={type}
        selected={category}
        onSelect={(key) => setCategory(key)}
        onClose={() => setCategoryModalOpen(false)}
      />
    </ModalPortal>
  );
}
