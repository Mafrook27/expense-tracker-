export interface MonthlyCashflowPoint {
  month: string;
  label: string;
  inflow: number;
  outflow: number;
  invested: number;
  saved: number;
  savingsRate: number;
}

export interface CategorySpendInsight {
  category: string;
  label: string;
  color: string;
  amount: number;
  sharePct: number;
  txCount: number;
}

export interface TopExpenseItem {
  id: string;
  description: string;
  category: string;
  accountName: string;
  date: string;
  amount: number;
}

export interface MoneyInsightsSummary {
  avgInflow: number;
  avgOutflow: number;
  avgInvested: number;
  avgSavingsRate: number;
  recurringSharePct: number;
  totalSixMonthOutflow: number;
}

export interface MoneyInsightsPayload {
  monthlySeries: MonthlyCashflowPoint[];
  categoryBreakdown: CategorySpendInsight[];
  topExpenses: TopExpenseItem[];
  summary: MoneyInsightsSummary;
}
