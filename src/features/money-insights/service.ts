import { desc, eq } from "drizzle-orm";
import { db, ensureDbReady } from "@/shared/db/client";
import { accounts } from "@/shared/db/tables/accounts";
import { transactions } from "@/shared/db/tables/transactions";
import { getCategoryColor, getCategoryLabel } from "@/shared/lib/format";
import { decryptRequiredField } from "@/shared/security/crypto";
import type {
  CategorySpendInsight,
  MoneyInsightsPayload,
  MonthlyCashflowPoint,
  TopExpenseItem,
} from "./types";

function monthLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return ym;
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-IN", {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  });
}

function recentSixMonths(): string[] {
  const now = new Date();
  const list: string[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    list.push(d.toISOString().slice(0, 7));
  }
  return list;
}

export async function getMoneyInsights(
  userId: string
): Promise<MoneyInsightsPayload> {
  await ensureDbReady();

  const [txRows, accountRows] = await Promise.all([
    db
      .select()
      .from(transactions)
      .where(eq(transactions.userId, userId))
      .orderBy(desc(transactions.date)),
    db.select().from(accounts).where(eq(accounts.userId, userId)),
  ]);

  const accountNameMap = new Map(
    accountRows.map((a) => [
      a.id,
      decryptRequiredField(a.name, `${userId}:accounts:name`),
    ])
  );
  const months = recentSixMonths();
  const monthSet = new Set(months);

  const buckets = new Map<
    string,
    { inflow: number; outflow: number; invested: number }
  >();
  for (const ym of months) {
    buckets.set(ym, { inflow: 0, outflow: 0, invested: 0 });
  }

  const categoryTotals = new Map<string, { amount: number; count: number }>();
  let totalOutflow6M = 0;
  let recurringOutflow6M = 0;

  for (const tx of txRows) {
    const ym = tx.date.slice(0, 7);
    if (monthSet.has(ym)) {
      const b = buckets.get(ym)!;
      if (tx.type === "INCOME") b.inflow += tx.amount;
      else if (tx.type === "EXPENSE") b.outflow += tx.amount;
      else if (tx.type === "INVESTMENT") b.invested += tx.amount;

      if (tx.type === "EXPENSE") {
        totalOutflow6M += tx.amount;
        if (tx.isRecurring) recurringOutflow6M += tx.amount;
        const prev = categoryTotals.get(tx.category) ?? { amount: 0, count: 0 };
        categoryTotals.set(tx.category, {
          amount: prev.amount + tx.amount,
          count: prev.count + 1,
        });
      }
    }
  }

  const monthlySeries: MonthlyCashflowPoint[] = months.map((ym) => {
    const b = buckets.get(ym)!;
    const saved = b.inflow - b.outflow;
    const savingsRate = b.inflow > 0 ? Math.max(0, (saved / b.inflow) * 100) : 0;
    return {
      month: ym,
      label: monthLabel(ym),
      inflow: b.inflow,
      outflow: b.outflow,
      invested: b.invested,
      saved,
      savingsRate,
    };
  });

  const activeMonths = monthlySeries.filter(
    (m) => m.inflow > 0 || m.outflow > 0 || m.invested > 0
  );
  const divisor = Math.max(1, activeMonths.length);

  const sumInflow = activeMonths.reduce((s, m) => s + m.inflow, 0);
  const sumOutflow = activeMonths.reduce((s, m) => s + m.outflow, 0);
  const sumInvested = activeMonths.reduce((s, m) => s + m.invested, 0);
  const avgInflow = sumInflow / divisor;
  const avgOutflow = sumOutflow / divisor;
  const avgInvested = sumInvested / divisor;
  const avgSavingsRate =
    sumInflow > 0 ? Math.max(0, ((sumInflow - sumOutflow) / sumInflow) * 100) : 0;
  const recurringSharePct =
    totalOutflow6M > 0 ? (recurringOutflow6M / totalOutflow6M) * 100 : 0;

  const categoryBreakdown: CategorySpendInsight[] = Array.from(
    categoryTotals.entries()
  )
    .map(([cat, stats]) => ({
      category: cat,
      label: getCategoryLabel(cat),
      color: getCategoryColor(cat),
      amount: stats.amount,
      sharePct: totalOutflow6M > 0 ? (stats.amount / totalOutflow6M) * 100 : 0,
      txCount: stats.count,
    }))
    .sort((a, b) => b.amount - a.amount);

  const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  const topExpenses: TopExpenseItem[] = txRows
    .filter((tx) => tx.type === "EXPENSE" && tx.date >= ninetyDaysAgo)
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 6)
    .map((tx) => ({
      id: tx.id,
      description: decryptRequiredField(
        tx.description,
        `${userId}:transactions:description`
      ),
      category: tx.category,
      accountName: accountNameMap.get(tx.accountId) ?? "Account",
      date: tx.date,
      amount: tx.amount,
    }));

  return {
    monthlySeries,
    categoryBreakdown,
    topExpenses,
    summary: {
      avgInflow,
      avgOutflow,
      avgInvested,
      avgSavingsRate,
      recurringSharePct,
      totalSixMonthOutflow: totalOutflow6M,
    },
  };
}
