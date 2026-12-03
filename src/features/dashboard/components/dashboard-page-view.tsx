"use client";

import React, { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import type { TransactionType } from "@/shared/lib/format";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { AppShell, type QuickAddKind } from "@/shared/ui/app-shell";
import type { DashboardPayload } from "@/features/dashboard/types";
import { CashFlowCard } from "@/features/dashboard/components/cash-flow-card";
import { NetWorthCard } from "@/features/dashboard/components/net-worth-card";
import { OverviewAccordions } from "@/features/dashboard/components/overview-accordions";
import { QuickActionsCard } from "@/features/dashboard/components/quick-actions-card";
import { QuickFixesCard } from "@/features/dashboard/components/quick-fixes-card";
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
      <div className="space-y-5">
        {/* Top Row: Net Worth + Quick Add (Left) | This Month + Recent Activity (Right) */}
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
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
          </div>

          <div className="space-y-5 lg:col-span-5">
            <CashFlowCard
              currentMonth={data.currentMonth}
              cashFlow={data.cashFlow}
              hasBudgets={data.hasBudgets}
              currency={currency}
              numberMode={numberMode}
              privacyMode={privacyMode}
            />
            <RecentActivityCard
              transactions={data.recentTransactions.slice(0, 2)}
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

        {/* Live Actionable Diagnostics */}
        <QuickFixesCard fixes={data.quickFixes} />

        {/* Collapsible Wealth, Investments & Goals Accordions */}
        <OverviewAccordions
          data={data}
          currency={currency}
          numberMode={numberMode}
          privacyMode={privacyMode}
        />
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
