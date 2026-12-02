export interface SnapshotItem {
  id: string;
  date: string;
  label: string | null;
  totalAssets: number;
  totalLiabilities: number;
  netWorth: number;
  currency: string;
  createdAt: string;
  delta: number | null;
  deltaPct: number | null;
}

export interface AssetClassPerformance {
  category: string;
  label: string;
  investedAmount: number;
  currentValue: number;
  gain: number;
  gainPct: number;
  sharePct: number;
}

export interface HoldingRankItem {
  id: string;
  name: string;
  category: string;
  subType: string;
  investedAmount: number;
  currentValue: number;
  gain: number;
  gainPct: number;
  sharePct: number;
}

export interface PortfolioInsightsPayload {
  currentNetWorth: number;
  currentTotalAssets: number;
  currentTotalLiabilities: number;
  portfolioInvested: number;
  portfolioCurrentValue: number;
  portfolioGain: number;
  portfolioGainPct: number;
  byAssetClass: AssetClassPerformance[];
  biggestHoldings: HoldingRankItem[];
  bestPerformers: HoldingRankItem[];
  snapshots: SnapshotItem[];
  snapshotStats: {
    count: number;
    growth: number;
    growthPct: number;
    bestMonthLabel: string | null;
    bestMonthGain: number;
    avgChangePerSnapshot: number;
  };
}
