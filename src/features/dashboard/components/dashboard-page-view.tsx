"use client";

import React, { useCallback, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import type { TransactionType } from "@/shared/lib/format";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { AppShell } from "@/shared/ui/app-shell";
import type { DashboardPayload } from "@/features/dashboard/types";
import { BalanceSheetCard } from "@/features/dashboard/components/balance-sheet-card";
import { CashFlowCard } from "@/features/dashboard/components/cash-flow-card";
import { NetWorthCard } from "@/features/dashboard/components/net-worth-card";
import { QuickActionsCard } from "@/features/dashboard/components/quick-actions-card";
import { RecentActivityCard } from "@/features/dashboard/components/recent-activity-card";
import { SpendCategoryCard } from "@/features/dashboard/components/spend-category-card";
import { TransactionModal } from "@/features/transactions/components/transaction-modal";

export function DashboardPageView({
  initialData,
}: {
  initialData: DashboardPayload;
}) {
  const {
    state: { currency, numberMode },
  } = usePreferences();

  const [data, setData] = useState<DashboardPayload>(initialData);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<TransactionType>("EXPENSE");
  const [resetting, setResetting] = useState(false);

  const reload = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      if (!res.ok) return;
      const next: DashboardPayload = await res.json();
      setData(next);
    } catch {
      // preserve current snapshot if offline
    }
  }, []);

  const openEntryModal = (type: TransactionType) => {
    setModalType(type);
    setModalOpen(true);
  };

  const handleResetSample = async () => {
    setResetting(true);
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      if (!res.ok) throw new Error("Reset failed");
      toast.success("Sample dataset restored");
      await reload();
    } catch {
      toast.error("Could not reset sample data");
    } finally {
      setResetting(false);
    }
  };

  return (
    <AppShell
      actionSlot={
        <button
          type="button"
          onClick={() => openEntryModal("EXPENSE")}
          className="inline-flex items-center gap-1.5 rounded-[var(--radius)] bg-[var(--primary)] px-3 py-1.5 text-xs font-medium text-[var(--primary-foreground)] hover:opacity-90"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Log Entry</span>
        </button>
      }
    >
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          <NetWorthCard
            netWorth={data.netWorth}
            netWorthDelta={data.netWorthDelta}
            netWorthDeltaPct={data.netWorthDeltaPct}
            snapshots={data.snapshots}
            counts={data.counts}
            currency={currency}
            numberMode={numberMode}
          />
          <CashFlowCard
            currentMonth={data.currentMonth}
            cashFlow={data.cashFlow}
            currency={currency}
            numberMode={numberMode}
          />
          <RecentActivityCard
            transactions={data.recentTransactions}
            currency={currency}
            numberMode={numberMode}
          />
        </div>

        <div className="space-y-5 lg:col-span-4">
          <QuickActionsCard
            onOpenEntry={openEntryModal}
            onResetSample={handleResetSample}
            resetting={resetting}
          />
          <SpendCategoryCard
            expenseByCategory={data.expenseByCategory}
            totalOutflow={data.cashFlow.outflow}
            currentMonth={data.currentMonth}
            currency={currency}
            numberMode={numberMode}
          />
          <BalanceSheetCard
            totalAssets={data.totalAssets}
            totalLiabilities={data.totalLiabilities}
            assetBreakdown={data.assetBreakdown}
            liabilityBreakdown={data.liabilityBreakdown}
            currency={currency}
            numberMode={numberMode}
          />
        </div>
      </div>

      <TransactionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        accounts={data.accounts}
        initialType={modalType}
        onSaved={reload}
      />
    </AppShell>
  );
}
