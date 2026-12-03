import type { TransactionType } from "@/shared/lib/format";
import type { AccountOption } from "@/features/transactions/types";

export interface DashboardQuickFix {
  id: string;
  severity: "warning" | "info";
  title: string;
  description: string;
  href: string;
  actionLabel: string;
}

export interface DashboardInvestmentHolding {
  id: string;
  name: string;
  category: string;
  categoryLabel: string;
  subType: string;
  currentValue: number;
  investedAmount: number;
  gainPct: number;
}

export interface DashboardGoalPreview {
  id: string;
  name: string;
  category: string;
  targetAmount: number;
  currentAmount: number;
  monthlyContribution: number;
  targetDate: string;
  progressPct: number;
  requiredMonthly: number;
  status: "ACHIEVED" | "ON_TRACK" | "BEHIND";
}

export interface DashboardPayload {
  netWorth: number;
  totalAssets: number;
  totalLiabilities: number;
  netWorthDelta: number;
  netWorthDeltaPct: number;
  currentMonth: string;
  hasBudgets: boolean;
  cashFlow: {
    inflow: number;
    outflow: number;
    invested: number;
    saved: number;
    savingsRatePct: number;
  };
  expenseByCategory: {
    category: string;
    amount: number;
    sharePct: number;
  }[];
  assetBreakdown: {
    category: string;
    label: string;
    amount: number;
  }[];
  liabilityBreakdown: {
    type: string;
    label: string;
    amount: number;
  }[];
  snapshots: {
    id: string;
    date: string;
    label: string | null;
    totalAssets: number;
    totalLiabilities: number;
    netWorth: number;
  }[];
  recentTransactions: {
    id: string;
    accountId: string;
    accountName: string;
    type: TransactionType;
    category: string;
    description: string;
    amount: number;
    date: string;
    isRecurring: boolean;
  }[];
  accounts: AccountOption[];
  counts: {
    accounts: number;
    assets: number;
    liabilities: number;
    transactions: number;
  };
  quickFixes: DashboardQuickFix[];
  investments: {
    investedTotal: number;
    currentTotal: number;
    gain: number;
    gainPct: number;
    holdings: DashboardInvestmentHolding[];
  };
  goals: DashboardGoalPreview[];
  goalsOffTrackCount: number;
}
