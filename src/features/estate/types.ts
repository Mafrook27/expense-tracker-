export type EstateAccountStatus = "RECOVERED" | "IN_PROGRESS" | "PENDING" | "NOT_VERIFIED";
export type EstateAmountStatus = "EXACT" | "APPROX" | "UNKNOWN";
export type EstateEntryKind = "WITHDRAWAL" | "LOAN_REPAID" | "OTHER";

export interface EstateAccountItem {
  id: string;
  institution: string;
  accountLabel: string | null;
  expectedAmount: number;
  amountStatus: EstateAmountStatus;
  status: EstateAccountStatus;
  notes: string | null;
  sortOrder: number;
  /** Sum of WITHDRAWAL entries linked to this account. */
  withdrawnAmount: number;
  /** What is still expected from this account (0 when the amount is unknown). */
  remainingAmount: number;
}

export interface EstateEntryItem {
  id: string;
  kind: EstateEntryKind;
  estateAccountId: string | null;
  accountName: string | null;
  date: string | null;
  party: string | null;
  holder: string | null;
  amount: number;
  notes: string | null;
}

export interface EstateSummary {
  totalAccounts: number;
  recoveredAccounts: number;
  notVerifiedAccounts: number;
  /** Sum of every recovered entry (withdrawals + loans repaid + other). */
  recoveredTotal: number;
  withdrawnTotal: number;
  loanRepaidTotal: number;
  otherTotal: number;
  /** Known amount still to recover from accounts that are not done. */
  pendingKnown: number;
  /** Accounts not done whose amount is still unknown. */
  pendingUnknownCount: number;
  /** Known balances across all accounts (exact + approx). */
  expectedKnown: number;
}

export interface EstatePayload {
  accounts: EstateAccountItem[];
  entries: EstateEntryItem[];
  summary: EstateSummary;
}
