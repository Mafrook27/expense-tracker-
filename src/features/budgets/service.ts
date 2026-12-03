import { and, eq } from "drizzle-orm";
import { db, ensureDbReady } from "@/shared/db/client";
import { budgets } from "@/shared/db/tables/budgets";
import { transactions } from "@/shared/db/tables/transactions";
import { getCategoryColor, getCategoryLabel } from "@/shared/lib/format";
import type {
  BudgetHealthStatus,
  BudgetItem,
  BudgetsPayload,
  UnbudgetedSpendItem,
} from "./types";

function computeBudgetStatus(spent: number, limit: number): BudgetHealthStatus {
  if (limit <= 0) return spent > 0 ? "OVER" : "ON_TRACK";
  const ratio = spent / limit;
  if (ratio > 1) return "OVER";
  if (ratio >= 0.8) return "NEAR_LIMIT";
  return "ON_TRACK";
}

export async function getBudgetsOverview(
  userId: string,
  monthParam?: string
): Promise<BudgetsPayload> {
  await ensureDbReady();

  const currentMonth = new Date().toISOString().slice(0, 7);
  const selectedMonth =
    monthParam && /^\d{4}-\d{2}$/.test(monthParam) ? monthParam : currentMonth;

  const [budgetRows, txRows] = await Promise.all([
    db.select().from(budgets).where(eq(budgets.userId, userId)),
    db.select().from(transactions).where(eq(transactions.userId, userId)),
  ]);

  const months = new Set<string>([currentMonth, selectedMonth]);
  const spendByCategory = new Map<string, number>();

  for (const tx of txRows) {
    const ym = tx.date.slice(0, 7);
    if (/^\d{4}-\d{2}$/.test(ym)) {
      months.add(ym);
    }
    if (ym === selectedMonth && tx.type === "EXPENSE") {
      spendByCategory.set(
        tx.category,
        (spendByCategory.get(tx.category) ?? 0) + tx.amount
      );
    }
  }

  const budgetedSet = new Set(budgetRows.map((b) => b.category));

  const budgetItems: BudgetItem[] = budgetRows
    .map((b) => {
      const spent = spendByCategory.get(b.category) ?? 0;
      const remaining = b.monthlyLimit - spent;
      const usedPct =
        b.monthlyLimit > 0 ? (spent / b.monthlyLimit) * 100 : spent > 0 ? 100 : 0;
      return {
        category: b.category,
        label: getCategoryLabel(b.category),
        color: getCategoryColor(b.category),
        monthlyLimit: b.monthlyLimit,
        spent,
        remaining,
        usedPct,
        status: computeBudgetStatus(spent, b.monthlyLimit),
      };
    })
    .sort((a, b) => b.usedPct - a.usedPct);

  const unbudgeted: UnbudgetedSpendItem[] = [];
  for (const [cat, spent] of spendByCategory.entries()) {
    if (!budgetedSet.has(cat) && spent > 0) {
      unbudgeted.push({
        category: cat,
        label: getCategoryLabel(cat),
        color: getCategoryColor(cat),
        spent,
      });
    }
  }
  unbudgeted.sort((a, b) => b.spent - a.spent);

  const totalBudgeted = budgetItems.reduce((s, b) => s + b.monthlyLimit, 0);
  const totalSpentBudgeted = budgetItems.reduce((s, b) => s + b.spent, 0);
  const totalSpentAll = Array.from(spendByCategory.values()).reduce(
    (s, v) => s + v,
    0
  );
  const remaining = totalBudgeted - totalSpentBudgeted;
  const usedPct = totalBudgeted > 0 ? (totalSpentBudgeted / totalBudgeted) * 100 : 0;
  const overBudgetCount = budgetItems.filter((b) => b.status === "OVER").length;

  return {
    month: selectedMonth,
    monthOptions: Array.from(months).sort().reverse(),
    budgets: budgetItems,
    unbudgeted,
    summary: {
      totalBudgeted,
      totalSpentBudgeted,
      totalSpentAll,
      remaining,
      usedPct,
      overBudgetCount,
      budgetedCount: budgetItems.length,
    },
  };
}

export async function upsertBudget(
  userId: string,
  category: string,
  monthlyLimit: number
) {
  await ensureDbReady();
  const nowIso = new Date().toISOString();

  await db
    .insert(budgets)
    .values({
      userId,
      category,
      monthlyLimit,
      updatedAt: nowIso,
    })
    .onConflictDoUpdate({
      target: [budgets.userId, budgets.category],
      set: {
        monthlyLimit,
        updatedAt: nowIso,
      },
    });
}

export async function deleteBudget(userId: string, category: string) {
  await ensureDbReady();
  await db
    .delete(budgets)
    .where(and(eq(budgets.userId, userId), eq(budgets.category, category)));
}
