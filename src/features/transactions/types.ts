import type { TransactionType } from "@/shared/lib/format";

export interface AccountOption {
  id: string;
  name: string;
  type: string;
  balance: number;
  currency: string;
}

export interface EditableTransaction {
  id: string;
  accountId: string;
  type: TransactionType;
  category: string;
  description: string;
  amount: number;
  currency: string;
  date: string;
  isRecurring: boolean;
  tags: string;
  notes: string | null;
}

export interface LedgerTransaction extends EditableTransaction {
  accountName: string;
}

export interface LedgerSummary {
  count: number;
  inflow: number;
  outflow: number;
  invested: number;
  net: number;
}

export interface LedgerFilters {
  type?: string;
  category?: string;
  accountId?: string;
  month?: string;
  q?: string;
}

export interface ListTransactionsResult {
  transactions: LedgerTransaction[];
  accounts: AccountOption[];
  summary: LedgerSummary;
}
