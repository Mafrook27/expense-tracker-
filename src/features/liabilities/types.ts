export type LiabilityType =
  | "HOME_LOAN"
  | "VEHICLE_LOAN"
  | "PERSONAL_LOAN"
  | "EDUCATION_LOAN"
  | "CREDIT_CARD"
  | "GOLD_LOAN"
  | "BUSINESS_LOAN"
  | "FRIENDS_FAMILY"
  | "OTHER";

export interface LiabilityItem {
  id: string;
  name: string;
  type: LiabilityType;
  principalAmount: number;
  outstandingBalance: number;
  interestRate: number;
  emiAmount: number;
  currency: string;
  updatedAt: string;
  paidOffPct: number;
}

export interface LiabilitiesSummary {
  count: number;
  totalPrincipal: number;
  totalOutstanding: number;
  totalMonthlyEmi: number;
  weightedAvgApr: number;
  overallPaidOffPct: number;
}

export interface ListLiabilitiesResult {
  liabilities: LiabilityItem[];
  summary: LiabilitiesSummary;
}
