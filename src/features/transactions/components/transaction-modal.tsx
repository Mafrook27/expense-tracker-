"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { CATEGORY_META, type TransactionType } from "@/shared/lib/format";
import type { AccountOption, EditableTransaction } from "@/features/transactions/types";

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  accounts: AccountOption[];
  initialType?: TransactionType;
  editing?: EditableTransaction | null;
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

  const [type, setType] = useState<TransactionType>(defaultType);
  const [category, setCategory] = useState(
    editing?.category ?? defaultCats[0]?.key ?? "OTHER"
  );
  const [accountId, setAccountId] = useState(
    editing?.accountId ?? accounts[0]?.id ?? ""
  );
  const [amount, setAmount] = useState(editing ? String(editing.amount) : "");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [date, setDate] = useState(
    editing?.date ?? new Date().toISOString().slice(0, 10)
  );
  const [isRecurring, setIsRecurring] = useState(editing?.isRecurring ?? false);
  const [notes, setNotes] = useState(editing?.notes ?? "");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const validCats = categoriesForType(type);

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
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast.error("Enter a valid positive amount");
      return;
    }
    if (!accountId) {
      toast.error("Select an account");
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
        currency: "INR",
        date,
        isRecurring,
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

      toast.success(editing ? "Transaction updated" : "Transaction recorded");
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div className="w-full max-w-md rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] p-5 shadow-lg">
        <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-3">
          <div>
            <h2 id="tx-modal-title" className="font-display text-xl text-[var(--foreground)]">
              {editing ? "Edit Entry" : "Log Entry"}
            </h2>
            <p className="text-xs text-[var(--muted-foreground)]">
              Account balances update automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-[var(--radius)] p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-4 gap-1 rounded-[var(--radius)] bg-[var(--secondary)] p-1">
            {TYPES.map((t) => {
              const active = type === t.value;
              return (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => handleTypeChange(t.value)}
                  className={`rounded-[calc(var(--radius)-2px)] px-2 py-1.5 text-xs font-medium transition-colors ${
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

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Amount (INR)
              <input
                type="number"
                step="any"
                min="1"
                required
                placeholder="1250"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm tabular-nums text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
              />
            </label>

            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Date
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm tabular-nums text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
              />
            </label>
          </div>

          <label className="block text-xs font-medium text-[var(--muted-foreground)]">
            Description
            <input
              type="text"
              required
              maxLength={160}
              placeholder="e.g., Weekly groceries or Metro card top-up"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Category
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-2.5 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
              >
                {validCats.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Account
              <select
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-2.5 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block text-xs font-medium text-[var(--muted-foreground)]">
            Notes (optional)
            <input
              type="text"
              maxLength={400}
              placeholder="Optional context or receipt reference"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
            />
          </label>

          <label className="flex cursor-pointer items-center gap-2 pt-0.5 text-xs text-[var(--foreground)]">
            <input
              type="checkbox"
              checked={isRecurring}
              onChange={(e) => setIsRecurring(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-[var(--primary)]"
            />
            Recurring monthly entry
          </label>

          <div className="flex items-center justify-end gap-2 border-t border-[var(--border)] pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-[var(--radius)] border border-[var(--border)] px-3.5 py-2 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--secondary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-[var(--radius)] bg-[var(--primary)] px-4 py-2 text-xs font-medium text-[var(--primary-foreground)] hover:opacity-90 disabled:opacity-60"
            >
              {submitting ? "Saving..." : editing ? "Save changes" : "Add entry"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
