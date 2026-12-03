export type BudgetHealthStatus = "ON_TRACK" | "NEAR_LIMIT" | "OVER";

export interface BudgetItem {
  category: string;
  label: string;
  color: string;
  monthlyLimit: number;
  spent: number;
  remaining: number;
  usedPct: number;
  status: BudgetHealthStatus;
}

export interface UnbudgetedSpendItem {
  category: string;
  label: string;
  color: string;
  spent: number;
}

export interface BudgetsSummary {
  totalBudgeted: number;
  totalSpentBudgeted: number;
  totalSpentAll: number;
  remaining: number;
  usedPct: number;
  overBudgetCount: number;
  budgetedCount: number;
}

export interface BudgetsPayload {
  month: string;
  monthOptions: string[];
  budgets: BudgetItem[];
  unbudgeted: UnbudgetedSpendItem[];
  summary: BudgetsSummary;
}
