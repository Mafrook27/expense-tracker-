export interface AllocationTargetRowItem {
  category: string;
  label: string;
  color: string;
  actualValue: number;
  actualPct: number;
  targetPct: number;
  targetValue: number;
  gapPct: number;
  actionDelta: number;
}

export interface AllocationInsight {
  id: string;
  severity: "warning" | "info";
  title: string;
  description: string;
}

export interface GeographySlice {
  region: string;
  value: number;
  pct: number;
}

export interface SipPlanItem {
  id: string;
  name: string;
  category: string;
  allocationPct: number;
  monthlyAmount: number;
  monthlyBudget: number;
  createdAt: string;
}

export interface AllocationPayload {
  totalAssetValue: number;
  offTargetCount: number;
  rows: AllocationTargetRowItem[];
  insights: AllocationInsight[];
  geographyAll: GeographySlice[];
  geographyEquity: GeographySlice[];
  monthlySipBudget: number;
  sipPlans: SipPlanItem[];
}
