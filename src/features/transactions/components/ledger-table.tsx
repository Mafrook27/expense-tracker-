"use client";

import { Pencil, Repeat, Trash2 } from "lucide-react";
import type { SupportedCurrency } from "@/shared/config/brand";
import {
  formatMoney,
  formatShortDate,
  getCategoryColor,
  getCategoryLabel,
  type NumberFormatMode,
} from "@/shared/lib/format";
import type { LedgerTransaction } from "@/features/transactions/types";

interface LedgerTableProps {
  rows: LedgerTransaction[];
  loading: boolean;
  currency: SupportedCurrency;
  numberMode: NumberFormatMode;
  privacyMode: boolean;
  onEdit: (tx: LedgerTransaction) => void;
  onDelete: (tx: LedgerTransaction) => void;
}

export function LedgerTable({
  rows,
  loading,
  currency,
  numberMode,
  privacyMode,
  onEdit,
  onDelete,
}: LedgerTableProps) {
  return (
    <section className="overflow-hidden rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)]">
      {loading && rows.length === 0 ? (
        <p className="p-8 text-center text-sm text-[var(--muted-foreground)]">
          Loading transactions...
        </p>
      ) : rows.length === 0 ? (
        <p className="p-8 text-center text-sm text-[var(--muted-foreground)]">
          No transactions match your current filters.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--background)] text-[11px] font-medium uppercase tracking-wider text-[var(--muted-foreground)]">
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Account</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {rows.map((tx) => {
                const isIn = tx.type === "INCOME";
                const isOut = tx.type === "EXPENSE";
                const signedAmount = isIn ? tx.amount : isOut ? -tx.amount : tx.amount;

                return (
                  <tr key={tx.id} className="hover:bg-[var(--background)]/60">
                    <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums text-[var(--muted-foreground)]">
                      {formatShortDate(tx.date)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-[var(--foreground)]">
                          {tx.description}
                        </span>
                        {tx.isRecurring && (
                          <span
                            title="Recurring entry"
                            className="inline-flex items-center gap-0.5 rounded bg-[var(--secondary)] px-1.5 py-0.5 text-[10px] text-[var(--muted-foreground)]"
                          >
                            <Repeat className="h-2.5 w-2.5" />
                            Recurring
                          </span>
                        )}
                      </div>
                      {tx.notes && (
                        <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                          {tx.notes}
                        </p>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs">
                      <span className="inline-flex items-center gap-1.5 rounded-[var(--radius)] border border-[var(--border)] px-2 py-0.5 text-[var(--foreground)]">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: getCategoryColor(tx.category) }}
                        />
                        {getCategoryLabel(tx.category)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-[var(--muted-foreground)]">
                      {tx.accountName}
                    </td>
                    <td
                      className={`whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums ${
                        isIn
                          ? "text-[var(--primary)]"
                          : isOut
                            ? "text-[var(--destructive)]"
                            : "text-[var(--chart-1)]"
                      }`}
                    >
                      {formatMoney(signedAmount, {
                        currency,
                        mode: numberMode,
                        signed: isIn,
                        masked: privacyMode,
                      })}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          aria-label={`Edit ${tx.description}`}
                          onClick={() => onEdit(tx)}
                          className="rounded p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${tx.description}`}
                          onClick={() => onDelete(tx)}
                          className="rounded p-1.5 text-[var(--muted-foreground)] hover:bg-red-500/10 hover:text-[var(--destructive)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
