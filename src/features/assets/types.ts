export type AssetCategory =
  | "EQUITY"
  | "REAL_ESTATE"
  | "DEBT"
  | "COMMODITIES"
  | "CASH_SAVINGS"
  | "CRYPTO"
  | "ALTERNATIVES"
  | "OTHER";

export interface AssetItem {
  id: string;
  name: string;
  category: AssetCategory;
  subType: string;
  investedAmount: number;
  currentValue: number;
  currency: string;
  geography: string;
  institution: string | null;
  tags: string;
  updatedAt: string;
  gain: number;
  gainPct: number;
}

export interface AssetsFilters {
  category?: string;
  tag?: string;
  q?: string;
}

export interface AssetsSummary {
  count: number;
  totalInvested: number;
  totalCurrentValue: number;
  totalGain: number;
  totalGainPct: number;
  availableTags: string[];
}

export interface ListAssetsResult {
  assets: AssetItem[];
  summary: AssetsSummary;
}
