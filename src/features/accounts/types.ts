export type AccountType = "SAVINGS" | "CHECKING" | "CREDIT_CARD" | "CASH" | "BROKER";
export type AccountGroupType = "BANK" | "BROKER" | "CREDIT_CARD" | "CASH";

export interface AccountItem {
  id: string;
  name: string;
  type: AccountType;
  groupType: AccountGroupType;
  institution: string;
  bankSlug: string | null;
  accountMask: string | null;
  isDefault: boolean;
  isEmergency: boolean;
  accentColor: string;
  balance: number;
  currency: string;
  createdAt: string;
  transactionCount: number;
  holdingsCount: number;
  holdingsValue: number;
}

export interface AccountsSummary {
  count: number;
  liquidCash: number;
  creditCardDues: number;
  netLiquid: number;
}

export interface ListAccountsResult {
  accounts: AccountItem[];
  summary: AccountsSummary;
}

export interface AccountDetailTransaction {
  id: string;
  type: string;
  category: string;
  description: string;
  amount: number;
  date: string;
  notes: string | null;
}

export interface AccountDetailHolding {
  id: string;
  name: string;
  category: string;
  subType: string;
  investedAmount: number;
  currentValue: number;
}

export interface AccountDetailPayload {
  account: AccountItem;
  transactions: AccountDetailTransaction[];
  holdings: AccountDetailHolding[];
}
