"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  HiOutlineArrowLeft,
  HiOutlineArrowPath,
  HiOutlineArrowTrendingDown,
  HiOutlineArrowTrendingUp,
  HiOutlineBookmark,
  HiOutlineChevronRight,
  HiOutlinePlus,
  HiOutlineXMark,
} from "react-icons/hi2";
import { toast } from "sonner";
import {
  CATEGORY_META,
  getCategoryLabel,
  type TransactionType,
} from "@/shared/lib/format";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { AppShell, type QuickAddKind } from "@/shared/ui/app-shell";
import { CardRoot } from "@/shared/ui/card";
import {
  CategoryIconBadge,
  CategoryPickerModal,
} from "@/features/transactions/components/category-picker-modal";
import type { AccountOption } from "@/features/transactions/types";

export function AddTransactionPageView({
  accounts,
  initialType = "EXPENSE",
  initialAccountId,
}: {
  accounts: AccountOption[];
  initialType?: TransactionType;
  initialAccountId?: string;
}) {
  const router = useRouter();
  const {
    state: { currency },
  } = usePreferences();

  const [type, setType] = useState<TransactionType>(
    initialType === "INCOME" ? "INCOME" : "EXPENSE"
  );
  const [amount, setAmount] = useState("");
  const [accountId, setAccountId] = useState(
    initialAccountId && accounts.some((a) => a.id === initialAccountId)
      ? initialAccountId
      : accounts[0]?.id ?? ""
  );
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [isRecurring, setIsRecurring] = useState(false);
  const [category, setCategory] = useState(
    initialType === "INCOME" ? "SALARY" : "HEALTHCARE"
  );
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState("");
  const [notes, setNotes] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleTypeSwitch = (nextType: "EXPENSE" | "INCOME") => {
    setType(nextType);
    const valid = Object.entries(CATEGORY_META)
      .filter(([, m]) => m.types.includes(nextType))
      .map(([k]) => k);
    if (!valid.includes(category)) {
      setCategory(valid[0] ?? "OTHER");
    }
  };

  const submitEntry = async (stayAndNext: boolean) => {
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast.error("Enter a positive amount");
      return;
    }
    if (!accountId) {
      toast.error("Please select or create an account first");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId,
          type,
          category,
          description: description.trim() || getCategoryLabel(category),
          amount: numericAmount,
          currency,
          date,
          isRecurring,
          tags: tags.trim(),
          notes: notes.trim() || null,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? "Save failed");
      }
      toast.success(`${type === "INCOME" ? "Income" : "Expense"} recorded`);
      if (stayAndNext) {
        setAmount("");
        setDescription("");
        setTags("");
        setNotes("");
      } else {
        router.push("/transactions");
        router.refresh();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save entry");
    } finally {
      setSaving(false);
    }
  };

  const handleQuickAdd = (kind: QuickAddKind) => {
    if (kind === "expense") handleTypeSwitch("EXPENSE");
    else if (kind === "income") handleTypeSwitch("INCOME");
    else if (kind === "asset") router.push("/assets/new");
    else if (kind === "liability") router.push("/liabilities/new");
    else if (kind === "account") router.push("/accounts?new=1");
    else if (kind === "snapshot") router.push("/wealth-insights?tab=snapshots&new=1");
  };

  const selectedAccount = accounts.find((a) => a.id === accountId);

  return (
    <AppShell onQuickAdd={handleQuickAdd}>
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl text-[var(--foreground)]">
              {type === "INCOME" ? "Add Income" : "Add Expense"}
            </h1>
            <p className="text-xs text-[var(--muted-foreground)]">
              {type === "INCOME" ? "Track money coming in" : "Track money going out"}
            </p>
          </div>
          <Link
            href="/transactions"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
          >
            <HiOutlineArrowLeft className="h-3.5 w-3.5" />
            Back to Expenses
          </Link>
        </div>

        {/* Segmented Expense / Income Switcher */}
        <div className="grid grid-cols-2 rounded-xl border border-[var(--border)] bg-[var(--secondary)] p-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => handleTypeSwitch("EXPENSE")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 transition-colors ${
              type === "EXPENSE"
                ? "bg-[var(--card)] text-[var(--foreground)] shadow-xs"
                : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            }`}
          >
            <HiOutlineArrowTrendingDown className="h-3.5 w-3.5 text-[var(--destructive)]" />
            Expense
          </button>
          <button
            type="button"
            onClick={() => handleTypeSwitch("INCOME")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 transition-colors ${
              type === "INCOME"
                ? "bg-[var(--card)] text-[var(--foreground)] shadow-xs"
                : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            }`}
          >
            <HiOutlineArrowTrendingUp className="h-3.5 w-3.5 text-[var(--primary)]" />
            Income
          </button>
        </div>

        {/* DETAILS grouped sheet */}
        <div className="space-y-1.5">
          <p className="px-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
            Details
          </p>
          <CardRoot className="divide-y divide-[var(--border)] p-0">
            {/* Amount row */}
            <div className="flex items-center justify-between gap-4 px-5 py-3.5">
              <label
                htmlFor="tx-amount"
                className="text-xs font-medium text-[var(--foreground)]"
              >
                Amount
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="tx-amount"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-36 bg-transparent text-right text-sm font-semibold tabular-nums text-[var(--foreground)] outline-none placeholder:text-[var(--muted-foreground)]"
                />
                <span className="rounded-md bg-[var(--secondary)] px-2 py-0.5 text-[11px] font-medium text-[var(--muted-foreground)]">
                  {currency}
                </span>
              </div>
            </div>

            {/* Account row */}
            <div className="flex items-center justify-between gap-4 px-5 py-3.5">
              <label
                htmlFor="tx-account"
                className="text-xs font-medium text-[var(--foreground)]"
              >
                Account
              </label>
              {accounts.length === 0 ? (
                <Link
                  href="/accounts?new=1"
                  className="text-xs font-medium text-[var(--primary)] hover:underline"
                >
                  + Create account first
                </Link>
              ) : (
                <div className="flex items-center gap-2">
                  <select
                    id="tx-account"
                    value={accountId}
                    onChange={(e) => setAccountId(e.target.value)}
                    className="rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-1 text-xs font-medium text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
                  >
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                  {selectedAccount ? (
                    <button
                      type="button"
                      onClick={() => setAccountId(accounts[0]?.id ?? "")}
                      title="Reset to default account"
                      className="rounded p-1 text-[var(--muted-foreground)] hover:bg-[var(--secondary)]"
                    >
                      <HiOutlineXMark className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>
              )}
            </div>

            {/* Date row */}
            <div className="flex items-center justify-between gap-4 px-5 py-3.5">
              <label
                htmlFor="tx-date"
                className="text-xs font-medium text-[var(--foreground)]"
              >
                Date
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="tx-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-1 text-xs font-medium text-[var(--foreground)] outline-none"
                />
                <button
                  type="button"
                  onClick={() => setIsRecurring((prev) => !prev)}
                  title="Toggle recurring"
                  aria-pressed={isRecurring}
                  className={`rounded-lg border p-1.5 transition-colors ${
                    isRecurring
                      ? "border-[var(--primary)] bg-[var(--accent)] text-[var(--accent-foreground)]"
                      : "border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)]"
                  }`}
                >
                  <HiOutlineArrowPath className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Category row */}
            <div className="flex items-center justify-between gap-4 px-5 py-3.5">
              <span className="text-xs font-medium text-[var(--foreground)]">
                Category
              </span>
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg px-2 py-1 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--secondary)]"
              >
                <CategoryIconBadge categoryKey={category} size="sm" />
                <span>{getCategoryLabel(category)}</span>
                <HiOutlineChevronRight className="h-3.5 w-3.5 text-[var(--muted-foreground)]" />
              </button>
            </div>
          </CardRoot>
        </div>

        {/* NOTES grouped sheet */}
        <div className="space-y-1.5">
          <p className="px-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
            Notes
          </p>
          <CardRoot className="divide-y divide-[var(--border)] p-0">
            <div className="flex items-center justify-between gap-4 px-5 py-3.5">
              <label
                htmlFor="tx-desc"
                className="text-xs font-medium text-[var(--foreground)]"
              >
                Description
              </label>
              <input
                id="tx-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={getCategoryLabel(category)}
                className="w-60 bg-transparent text-right text-xs text-[var(--foreground)] outline-none placeholder:text-[var(--muted-foreground)]"
              />
            </div>

            <div className="flex items-center justify-between gap-4 px-5 py-3.5">
              <label
                htmlFor="tx-tags"
                className="text-xs font-medium text-[var(--foreground)]"
              >
                Tags
              </label>
              <input
                id="tx-tags"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="comma, separated"
                className="w-60 bg-transparent text-right text-xs text-[var(--foreground)] outline-none placeholder:text-[var(--muted-foreground)]"
              />
            </div>

            <div className="flex items-center justify-between gap-4 px-5 py-3.5">
              <label
                htmlFor="tx-note"
                className="text-xs font-medium text-[var(--foreground)]"
              >
                Note
              </label>
              <input
                id="tx-note"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Extra details about this transaction"
                className="w-64 bg-transparent text-right text-xs text-[var(--foreground)] outline-none placeholder:text-[var(--muted-foreground)]"
              />
            </div>
          </CardRoot>
        </div>

        {/* Bottom Actions */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/transactions"
            className="px-3 py-2 text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
          >
            Cancel
          </Link>
          <button
            type="button"
            disabled={saving}
            onClick={() => submitEntry(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-2 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--secondary)] disabled:opacity-60"
          >
            <HiOutlinePlus className="h-3.5 w-3.5" />
            Save &amp; next
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => submitEntry(false)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-6 py-2 text-xs font-medium text-[var(--primary-foreground)] hover:opacity-95 disabled:opacity-60"
          >
            <HiOutlineBookmark className="h-3.5 w-3.5" />
            {saving ? "Saving..." : "Save"}
          </button>
        </div>

        <div className="text-center">
          <Link
            href="/import"
            className="text-[11px] font-medium text-[var(--muted-foreground)] hover:text-[var(--primary)] hover:underline"
          >
            Add several at once via CSV →
          </Link>
        </div>
      </div>

      <CategoryPickerModal
        open={pickerOpen}
        type={type}
        selected={category}
        onSelect={setCategory}
        onClose={() => setPickerOpen(false)}
      />
    </AppShell>
  );
}
