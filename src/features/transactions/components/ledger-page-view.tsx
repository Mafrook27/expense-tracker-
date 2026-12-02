"use client";

import React, { useCallback, useMemo, useState } from "react";
import { Download, Plus } from "lucide-react";
import { toast } from "sonner";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { AppShell } from "@/shared/ui/app-shell";
import type {
  AccountOption,
  EditableTransaction,
  LedgerSummary,
  LedgerTransaction,
} from "@/features/transactions/types";
import { LedgerFiltersBar } from "@/features/transactions/components/ledger-filters";
import { LedgerSummaryStrip } from "@/features/transactions/components/ledger-summary-strip";
import { LedgerTable } from "@/features/transactions/components/ledger-table";
import { TransactionModal } from "@/features/transactions/components/transaction-modal";

interface FilterState {
  type: string;
  category: string;
  month: string;
  accountId: string;
  search: string;
}

interface LedgerPageViewProps {
  initialTransactions: LedgerTransaction[];
  initialAccounts: AccountOption[];
  initialSummary: LedgerSummary;
  initialFilters: {
    type: string;
    category: string;
    month: string;
    accountId: string;
  };
}

export function LedgerPageView({
  initialTransactions,
  initialAccounts,
  initialSummary,
  initialFilters,
}: LedgerPageViewProps) {
  const {
    state: { currency, numberMode },
  } = usePreferences();

  const [rows, setRows] = useState<LedgerTransaction[]>(initialTransactions);
  const [accounts, setAccounts] = useState<AccountOption[]>(initialAccounts);
  const [summary, setSummary] = useState<LedgerSummary>(initialSummary);
  const [loading, setLoading] = useState(false);

  const [filters, setFilters] = useState<FilterState>({
    ...initialFilters,
    search: "",
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<EditableTransaction | null>(null);

  const monthOptions = useMemo(() => {
    const months = new Set<string>();
    const now = new Date();
    for (let i = 0; i < 6; i++) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      months.add(d.toISOString().slice(0, 7));
    }
    for (const r of initialTransactions) {
      months.add(r.date.slice(0, 7));
    }
    return Array.from(months).sort().reverse();
  }, [initialTransactions]);

  const fetchFiltered = useCallback(async (next: FilterState) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (next.type !== "ALL") qs.set("type", next.type);
      if (next.category !== "ALL") qs.set("category", next.category);
      if (next.month !== "ALL") qs.set("month", next.month);
      if (next.accountId !== "ALL") qs.set("accountId", next.accountId);
      if (next.search.trim()) qs.set("q", next.search.trim());

      const res = await fetch(`/api/transactions?${qs.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const json = await res.json();
      setRows(json.transactions);
      setAccounts(json.accounts);
      setSummary(json.summary);
    } finally {
      setLoading(false);
    }
  }, []);

  const updateFilter = <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
    void fetchFiltered(next);
  };

  const handleDelete = async (tx: LedgerTransaction) => {
    try {
      const res = await fetch(`/api/transactions/${tx.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      toast.success(`Removed "${tx.description}"`);
      await fetchFiltered(filters);
    } catch {
      toast.error("Could not delete entry");
    }
  };

  const openNewModal = () => {
    setEditing(null);
    setModalOpen(true);
  };

  return (
    <AppShell
      actionSlot={
        <button
          type="button"
          onClick={openNewModal}
          className="inline-flex items-center gap-1.5 rounded-[var(--radius)] bg-[var(--primary)] px-3 py-1.5 text-xs font-medium text-[var(--primary-foreground)] hover:opacity-90"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Log Entry</span>
        </button>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl text-[var(--foreground)]">
              Transactions Ledger
            </h1>
            <p className="text-xs text-[var(--muted-foreground)]">
              Filter, edit, and reconcile every inflow, expense, and investment.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/api/export?format=csv"
              className="inline-flex items-center gap-1.5 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--secondary)]"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </a>
            <button
              type="button"
              onClick={openNewModal}
              className="inline-flex items-center gap-1.5 rounded-[var(--radius)] bg-[var(--primary)] px-3.5 py-2 text-xs font-medium text-[var(--primary-foreground)] hover:opacity-90"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Transaction
            </button>
          </div>
        </div>

        <LedgerSummaryStrip
          summary={summary}
          currency={currency}
          numberMode={numberMode}
        />

        <LedgerFiltersBar
          type={filters.type}
          onTypeChange={(v) => updateFilter("type", v)}
          category={filters.category}
          onCategoryChange={(v) => updateFilter("category", v)}
          accountId={filters.accountId}
          onAccountIdChange={(v) => updateFilter("accountId", v)}
          month={filters.month}
          onMonthChange={(v) => updateFilter("month", v)}
          search={filters.search}
          onSearchChange={(v) => updateFilter("search", v)}
          accounts={accounts}
          monthOptions={monthOptions}
        />

        <LedgerTable
          rows={rows}
          loading={loading}
          currency={currency}
          numberMode={numberMode}
          onEdit={(tx) => {
            setEditing(tx);
            setModalOpen(true);
          }}
          onDelete={handleDelete}
        />
      </div>

      <TransactionModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        accounts={accounts}
        editing={editing}
        onSaved={() => void fetchFiltered(filters)}
      />
    </AppShell>
  );
}
