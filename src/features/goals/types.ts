export type GoalCategory =
  | "RETIREMENT"
  | "HOME"
  | "EMERGENCY"
  | "TRAVEL"
  | "EDUCATION"
  | "VEHICLE"
  | "GENERAL";

export type GoalHealthStatus = "ACHIEVED" | "ON_TRACK" | "BEHIND";

export interface GoalItem {
  id: string;
  name: string;
  category: GoalCategory;
  targetAmount: number;
  currentAmount: number;
  monthlyContribution: number;
  targetDate: string;
  notes: string | null;
  progressPct: number;
  remainingAmount: number;
  monthsRemaining: number;
  requiredMonthly: number;
  status: GoalHealthStatus;
}

export interface GoalsSummary {
  count: number;
  achievedCount: number;
  totalTarget: number;
  totalCurrent: number;
  totalMonthlyContribution: number;
  overallProgressPct: number;
}

export interface GoalsPayload {
  goals: GoalItem[];
  summary: GoalsSummary;
}
