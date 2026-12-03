import { asc, eq } from "drizzle-orm";
import { db, ensureDbReady } from "@/shared/db/client";
import { goals } from "@/shared/db/tables/goals";
import type { CreateGoalInput, UpdateGoalInput } from "./schemas";
import type {
  GoalCategory,
  GoalHealthStatus,
  GoalItem,
  GoalsPayload,
} from "./types";

export class GoalServiceError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function monthsUntilTarget(targetYm: string): number {
  const [y, m] = targetYm.split("-").map(Number);
  if (!y || !m) return 12;
  const now = new Date();
  const diff = (y - now.getUTCFullYear()) * 12 + (m - (now.getUTCMonth() + 1));
  return Math.max(1, diff);
}

export async function listGoals(): Promise<GoalsPayload> {
  await ensureDbReady();

  const rows = await db.select().from(goals).orderBy(asc(goals.targetDate));

  const items: GoalItem[] = rows.map((r) => {
    const progressPct =
      r.targetAmount > 0 ? Math.min(100, (r.currentAmount / r.targetAmount) * 100) : 0;
    const remainingAmount = Math.max(0, r.targetAmount - r.currentAmount);
    const monthsRemaining = monthsUntilTarget(r.targetDate);
    const requiredMonthly =
      remainingAmount > 0 ? remainingAmount / monthsRemaining : 0;

    let status: GoalHealthStatus = "ON_TRACK";
    if (r.currentAmount >= r.targetAmount) status = "ACHIEVED";
    else if (r.monthlyContribution + 1 < requiredMonthly) status = "BEHIND";

    return {
      id: r.id,
      name: r.name,
      category: r.category as GoalCategory,
      targetAmount: r.targetAmount,
      currentAmount: r.currentAmount,
      monthlyContribution: r.monthlyContribution,
      targetDate: r.targetDate,
      notes: r.notes,
      progressPct,
      remainingAmount,
      monthsRemaining,
      requiredMonthly,
      status,
    };
  });

  const totalTarget = items.reduce((s, g) => s + g.targetAmount, 0);
  const totalCurrent = items.reduce((s, g) => s + g.currentAmount, 0);
  const totalMonthlyContribution = items.reduce(
    (s, g) => s + g.monthlyContribution,
    0
  );
  const achievedCount = items.filter((g) => g.status === "ACHIEVED").length;
  const overallProgressPct =
    totalTarget > 0 ? Math.min(100, (totalCurrent / totalTarget) * 100) : 0;

  return {
    goals: items,
    summary: {
      count: items.length,
      achievedCount,
      totalTarget,
      totalCurrent,
      totalMonthlyContribution,
      overallProgressPct,
    },
  };
}

export async function createGoal(data: CreateGoalInput) {
  await ensureDbReady();
  const id = `goal-${crypto.randomUUID().slice(0, 8)}`;
  const nowIso = new Date().toISOString();

  await db.insert(goals).values({
    id,
    name: data.name,
    category: data.category,
    targetAmount: data.targetAmount,
    currentAmount: data.currentAmount,
    monthlyContribution: data.monthlyContribution,
    targetDate: data.targetDate,
    notes: data.notes?.trim() ? data.notes.trim() : null,
    createdAt: nowIso,
  });

  const [created] = await db
    .select()
    .from(goals)
    .where(eq(goals.id, id))
    .limit(1);

  return created;
}

export async function updateGoal(id: string, patch: UpdateGoalInput) {
  await ensureDbReady();
  const [existing] = await db
    .select()
    .from(goals)
    .where(eq(goals.id, id))
    .limit(1);

  if (!existing) {
    throw new GoalServiceError("Goal not found", 404);
  }

  await db
    .update(goals)
    .set({
      ...(patch.name !== undefined ? { name: patch.name } : {}),
      ...(patch.category !== undefined ? { category: patch.category } : {}),
      ...(patch.targetAmount !== undefined
        ? { targetAmount: patch.targetAmount }
        : {}),
      ...(patch.currentAmount !== undefined
        ? { currentAmount: patch.currentAmount }
        : {}),
      ...(patch.monthlyContribution !== undefined
        ? { monthlyContribution: patch.monthlyContribution }
        : {}),
      ...(patch.targetDate !== undefined ? { targetDate: patch.targetDate } : {}),
      ...(patch.notes !== undefined
        ? { notes: patch.notes?.trim() ? patch.notes.trim() : null }
        : {}),
    })
    .where(eq(goals.id, id));

  const [updated] = await db
    .select()
    .from(goals)
    .where(eq(goals.id, id))
    .limit(1);

  return updated;
}

export async function deleteGoal(id: string) {
  await ensureDbReady();
  const [existing] = await db
    .select()
    .from(goals)
    .where(eq(goals.id, id))
    .limit(1);

  if (!existing) {
    throw new GoalServiceError("Goal not found", 404);
  }

  await db.delete(goals).where(eq(goals.id, id));
}
