"use client";

import React, { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import type { TransactionType } from "@/shared/lib/format";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { AppShell, type QuickAddKind } from "@/shared/ui/app-shell";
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
  const router = useRouter();
  const {
    state: { currency, numberMode, privacyMode },
  } = usePreferences();

  const [data, setData] = useState<DashboardPayload>(initialData);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<TransactionType>("EXPENSE");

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

  const handleQuickAdd = (kind: QuickAddKind) => {
    if (kind === "expense") openEntryModal("EXPENSE");
    else if (kind === "income") openEntryModal("INCOME");
    else if (kind === "asset") router.push("/assets?new=1");
    else if (kind === "liability") router.push("/liabilities?new=1");
    else if (kind === "account") router.push("/accounts?new=1");
    else if (kind === "snapshot") router.push("/wealth-insights?tab=snapshots&new=1");
  };

  return (
    <AppShell onQuickAdd={handleQuickAdd} onDataReset={reload}>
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
            privacyMode={privacyMode}
          />
          <QuickActionsCard onOpenEntry={openEntryModal} />
          <CashFlowCard
            currentMonth={data.currentMonth}
            cashFlow={data.cashFlow}
            currency={currency}
            numberMode={numberMode}
            privacyMode={privacyMode}
          />
          <RecentActivityCard
            transactions={data.recentTransactions}
            currency={currency}
            numberMode={numberMode}
            privacyMode={privacyMode}
          />
        </div>

        <div className="space-y-5 lg:col-span-4">
          <BalanceSheetCard
            totalAssets={data.totalAssets}
            totalLiabilities={data.totalLiabilities}
            assetBreakdown={data.assetBreakdown}
            liabilityBreakdown={data.liabilityBreakdown}
            currency={currency}
            numberMode={numberMode}
            privacyMode={privacyMode}
          />
          <SpendCategoryCard
            expenseByCategory={data.expenseByCategory}
            totalOutflow={data.cashFlow.outflow}
            currentMonth={data.currentMonth}
            currency={currency}
            numberMode={numberMode}
            privacyMode={privacyMode}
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
