import type { TransactionType } from "@/shared/lib/format";
import type { AccountOption } from "@/features/transactions/types";

export interface RecurringRuleItem {
  id: string;
  accountId: string;
  accountName: string;
  type: TransactionType;
  category: string;
  description: string;
  amount: number;
  dayOfMonth: number;
  active: boolean;
  lastPostedMonth: string | null;
  isPostedThisMonth: boolean;
}

export interface RecurringSummary {
  totalRules: number;
  activeRules: number;
  monthlyBills: number;
  monthlyIncome: number;
  monthlyInvestments: number;
  pendingCount: number;
}

export interface RecurringPayload {
  currentMonth: string;
  rules: RecurringRuleItem[];
  accounts: AccountOption[];
  summary: RecurringSummary;
}
