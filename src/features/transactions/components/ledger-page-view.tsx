"use client";

import React, { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Plus } from "lucide-react";
import { toast } from "sonner";
import { MONEY_TABS } from "@/shared/config/navigation";
import type { TransactionType } from "@/shared/lib/format";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { AppShell, type QuickAddKind } from "@/shared/ui/app-shell";
import { SectionTabs } from "@/shared/ui/section-tabs";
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
  initialNewType?: TransactionType | null;
}

export function LedgerPageView({
  initialTransactions,
  initialAccounts,
  initialSummary,
  initialFilters,
  initialNewType = null,
}: LedgerPageViewProps) {
  const router = useRouter();
  const {
    state: { currency, numberMode, privacyMode },
  } = usePreferences();

  const [rows, setRows] = useState<LedgerTransaction[]>(initialTransactions);
  const [accounts, setAccounts] = useState<AccountOption[]>(initialAccounts);
  const [summary, setSummary] = useState<LedgerSummary>(initialSummary);
  const [loading, setLoading] = useState(false);

  const [filters, setFilters] = useState<FilterState>({
    ...initialFilters,
    search: "",
  });

  const [modalOpen, setModalOpen] = useState(initialNewType !== null);
  const [modalInitialType, setModalInitialType] = useState<TransactionType>(
    initialNewType ?? "EXPENSE"
  );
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

  const resetFilters = () => {
    const next: FilterState = {
      type: "ALL",
      category: "ALL",
      month: "ALL",
      accountId: "ALL",
      search: "",
    };
    setFilters(next);
    void fetchFiltered(next);
  };

  const openNewModal = (type: TransactionType = "EXPENSE") => {
    setEditing(null);
    setModalInitialType(type);
    setModalOpen(true);
  };

  const handleQuickAdd = (kind: QuickAddKind) => {
    if (kind === "expense") openNewModal("EXPENSE");
    else if (kind === "income") openNewModal("INCOME");
    else if (kind === "asset") router.push("/assets?new=1");
    else if (kind === "liability") router.push("/liabilities/new");
    else if (kind === "account") router.push("/accounts?new=1");
    else if (kind === "snapshot") router.push("/wealth-insights?tab=snapshots&new=1");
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

  return (
    <AppShell
      onQuickAdd={handleQuickAdd}
      onDataReset={() => void fetchFiltered(filters)}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl text-[var(--foreground)]">
              Transactions
            </h1>
            <p className="text-xs text-[var(--muted-foreground)]">
              {summary.count} {summary.count === 1 ? "entry" : "entries"} · filter,
              edit, and reconcile cash flow
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/api/export?format=csv"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-xs font-medium text-[var(--foreground)] shadow-2xs transition-colors hover:bg-[var(--secondary)]"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </a>
            <button
              type="button"
              onClick={() => openNewModal("EXPENSE")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-3.5 py-2 text-xs font-medium text-[var(--primary-foreground)] shadow-xs transition-all hover:opacity-95 active:scale-[0.98]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Transaction
            </button>
          </div>
        </div>

        <SectionTabs tabs={MONEY_TABS} />

        <LedgerSummaryStrip
          summary={summary}
          currency={currency}
          numberMode={numberMode}
          privacyMode={privacyMode}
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
          onReset={resetFilters}
          accounts={accounts}
          monthOptions={monthOptions}
        />

        <LedgerTable
          rows={rows}
          loading={loading}
          currency={currency}
          numberMode={numberMode}
          privacyMode={privacyMode}
          onEdit={(tx) => {
            setEditing(tx);
            setModalOpen(true);
          }}
          onDelete={handleDelete}
          onAddNew={() => openNewModal("EXPENSE")}
        />
      </div>

      <TransactionModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        accounts={accounts}
        initialType={modalInitialType}
        editing={editing}
        onSaved={() => void fetchFiltered(filters)}
      />
    </AppShell>
  );
}
