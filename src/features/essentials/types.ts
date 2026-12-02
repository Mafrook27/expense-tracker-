export type HealthStatus = "Strong" | "OK" | "Risky";

export interface FinancialProfileData {
  id: string;
  monthlyIncome: number;
  monthlyExpense: number;
  termInsuranceCover: number;
  healthInsuranceCover: number;
  dependents: number;
  updatedAt: string;
}

export interface EssentialsHealthPayload {
  profile: FinancialProfileData;
  overallScore: number; // out of 10
  overallLabel: string; // Strong | Getting There | Needs Work
  emergencyFund: {
    totalTagged: number;
    runwayMonths: number;
    status: HealthStatus;
    taggedAccountNames: string[];
  };
  savingsRate: {
    ratePct: number;
    monthlySavings: number;
    yearsToFi: number | null;
    status: HealthStatus;
  };
  termInsurance: {
    cover: number;
    recommendedCover: number;
    coverageRatioPct: number;
    status: HealthStatus;
  };
  healthInsurance: {
    cover: number;
    recommendedCover: number;
    dependents: number;
    coverageRatioPct: number;
    status: HealthStatus;
  };
}
