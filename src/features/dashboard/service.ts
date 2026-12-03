import { asc, desc, eq } from "drizzle-orm";
import { db, ensureDbReady } from "@/shared/db/client";
import { accounts } from "@/shared/db/tables/accounts";
import { assets } from "@/shared/db/tables/assets";
import { budgets } from "@/shared/db/tables/budgets";
import { goals } from "@/shared/db/tables/goals";
import { liabilities } from "@/shared/db/tables/liabilities";
import { recurringRules } from "@/shared/db/tables/recurring-rules";
import { snapshots } from "@/shared/db/tables/snapshots";
import { transactions } from "@/shared/db/tables/transactions";
import {
  ASSET_CATEGORY_LABELS,
  LIABILITY_TYPE_LABELS,
  type TransactionType,
} from "@/shared/lib/format";
import { decryptField, decryptRequiredField } from "@/shared/security/crypto";
import type {
  DashboardGoalPreview,
  DashboardInvestmentHolding,
  DashboardPayload,
  DashboardQuickFix,
} from "./types";

function monthsUntilTarget(targetYm: string): number {
  const [y, m] = targetYm.split("-").map(Number);
  if (!y || !m) return 12;
  const now = new Date();
  const diff = (y - now.getUTCFullYear()) * 12 + (m - (now.getUTCMonth() + 1));
  return Math.max(1, diff);
}

export async function getDashboardSummary(
  userId: string
): Promise<DashboardPayload> {
  await ensureDbReady();

  const [
    rawAccountRows,
    rawAssetRows,
    liabilityRows,
    rawSnapshotRows,
    rawTxRows,
    budgetRows,
    recurringRows,
    rawGoalRows,
  ] = await Promise.all([
    db.select().from(accounts).where(eq(accounts.userId, userId)),
    db.select().from(assets).where(eq(assets.userId, userId)),
    db.select().from(liabilities).where(eq(liabilities.userId, userId)),
    db
      .select()
      .from(snapshots)
      .where(eq(snapshots.userId, userId))
      .orderBy(asc(snapshots.date)),
    db
      .select()
      .from(transactions)
      .where(eq(transactions.userId, userId))
      .orderBy(desc(transactions.date), desc(transactions.createdAt)),
    db.select().from(budgets).where(eq(budgets.userId, userId)),
    db.select().from(recurringRules).where(eq(recurringRules.userId, userId)),
    db
      .select()
      .from(goals)
      .where(eq(goals.userId, userId))
      .orderBy(asc(goals.targetDate)),
  ]);

  const accountRows = rawAccountRows.map((a) => ({
    ...a,
    name: decryptRequiredField(a.name, `${userId}:accounts:name`),
  }));
  const assetRows = rawAssetRows.map((a) => ({
    ...a,
    name: decryptRequiredField(a.name, `${userId}:assets:name`),
  }));

  const accountMap = new Map(accountRows.map((a) => [a.id, a]));

  const positiveCashTotal = accountRows
    .filter((a) => a.type !== "CREDIT_CARD" && a.balance > 0)
    .reduce((sum, a) => sum + a.balance, 0);

  const creditCardDebtFromAccounts = accountRows
    .filter((a) => a.type === "CREDIT_CARD" && a.balance < 0)
    .reduce((sum, a) => sum + Math.abs(a.balance), 0);

  const assetsByCategoryMap = new Map<string, number>();
  let nonCashAssetsTotal = 0;
  let investedTotal = 0;
  let hasCashAssetRecord = false;

  for (const a of assetRows) {
    nonCashAssetsTotal += a.currentValue;
    investedTotal += a.investedAmount;
    if (a.category === "CASH_SAVINGS" && a.currentValue > 0) {
      hasCashAssetRecord = true;
    }
    assetsByCategoryMap.set(
      a.category,
      (assetsByCategoryMap.get(a.category) ?? 0) + a.currentValue
    );
  }
  if (positiveCashTotal > 0) {
    assetsByCategoryMap.set(
      "CASH_SAVINGS",
      (assetsByCategoryMap.get("CASH_SAVINGS") ?? 0) + positiveCashTotal
    );
  }

  const totalAssets = nonCashAssetsTotal + positiveCashTotal;
  const investmentsGain = nonCashAssetsTotal - investedTotal;
  const investmentsGainPct =
    investedTotal > 0 ? (investmentsGain / investedTotal) * 100 : 0;

  const holdings: DashboardInvestmentHolding[] = [...assetRows]
    .sort((a, b) => b.currentValue - a.currentValue)
    .map((a) => {
      const gainPct =
        a.investedAmount > 0
          ? ((a.currentValue - a.investedAmount) / a.investedAmount) * 100
          : 0;
      return {
        id: a.id,
        name: a.name,
        category: a.category,
        categoryLabel: ASSET_CATEGORY_LABELS[a.category] ?? a.category,
        subType: a.subType,
        currentValue: a.currentValue,
        investedAmount: a.investedAmount,
        gainPct,
      };
    });

  const liabilitiesByTypeMap = new Map<string, number>();
  let totalLiabilities = 0;
  for (const l of liabilityRows) {
    const value =
      l.type === "CREDIT_CARD" && creditCardDebtFromAccounts > 0
        ? creditCardDebtFromAccounts
        : l.outstandingBalance;
    totalLiabilities += value;
    liabilitiesByTypeMap.set(l.type, (liabilitiesByTypeMap.get(l.type) ?? 0) + value);
  }

  const netWorth = totalAssets - totalLiabilities;
  const previousSnapshot =
    rawSnapshotRows.length >= 2
      ? rawSnapshotRows[rawSnapshotRows.length - 2]
      : rawSnapshotRows[0];
  const netWorthDelta = previousSnapshot ? netWorth - previousSnapshot.netWorth : 0;
  const netWorthDeltaPct =
    previousSnapshot && previousSnapshot.netWorth !== 0
      ? (netWorthDelta / Math.abs(previousSnapshot.netWorth)) * 100
      : 0;

  const now = new Date();
  const currentMonthPrefix = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;

  let monthIn = 0;
  let monthOut = 0;
  let monthInvested = 0;
  const expenseByCategoryMap = new Map<string, number>();

  for (const tx of rawTxRows) {
    if (!tx.date.startsWith(currentMonthPrefix)) continue;
    if (tx.type === "INCOME") monthIn += tx.amount;
    else if (tx.type === "EXPENSE") {
      monthOut += tx.amount;
      expenseByCategoryMap.set(
        tx.category,
        (expenseByCategoryMap.get(tx.category) ?? 0) + tx.amount
      );
    } else if (tx.type === "INVESTMENT") monthInvested += tx.amount;
  }

  const monthSaved = monthIn - monthOut;
  const savingsRatePct = monthIn > 0 ? (monthSaved / monthIn) * 100 : 0;

  const goalsPreview: DashboardGoalPreview[] = rawGoalRows.map((r) => {
    const progressPct =
      r.targetAmount > 0 ? Math.min(100, (r.currentAmount / r.targetAmount) * 100) : 0;
    const remainingAmount = Math.max(0, r.targetAmount - r.currentAmount);
    const monthsRemaining = monthsUntilTarget(r.targetDate);
    const requiredMonthly =
      remainingAmount > 0 ? remainingAmount / monthsRemaining : 0;

    let status: DashboardGoalPreview["status"] = "ON_TRACK";
    if (r.currentAmount >= r.targetAmount) status = "ACHIEVED";
    else if (r.monthlyContribution + 1 < requiredMonthly) status = "BEHIND";

    return {
      id: r.id,
      name: decryptRequiredField(r.name, `${userId}:goals:name`),
      category: r.category,
      targetAmount: r.targetAmount,
      currentAmount: r.currentAmount,
      monthlyContribution: r.monthlyContribution,
      targetDate: r.targetDate,
      progressPct,
      requiredMonthly,
      status,
    };
  });

  const goalsOffTrackCount = goalsPreview.filter((g) => g.status === "BEHIND").length;

  const quickFixes: DashboardQuickFix[] = [];

  if (hasCashAssetRecord && positiveCashTotal > 0) {
    quickFixes.push({
      id: "cash-double-count",
      severity: "warning",
      title: "Cash & Savings counted twice",
      description:
        "You have a Cash & Savings asset alongside bank/cash accounts. Keep one to keep net worth accurate.",
      href: "/assets?category=CASH_SAVINGS",
      actionLabel: "Fix",
    });
  }

  const overBudgetCount = budgetRows.filter((b) => {
    const spent = expenseByCategoryMap.get(b.category) ?? 0;
    return b.monthlyLimit > 0 && spent > b.monthlyLimit;
  }).length;
  if (overBudgetCount > 0) {
    quickFixes.push({
      id: "over-budget",
      severity: "warning",
      title: `Over budget in ${overBudgetCount} ${overBudgetCount === 1 ? "category" : "categories"}`,
      description:
        "Monthly spending exceeded your cap this month. Review or adjust limits.",
      href: "/budget",
      actionLabel: "Review",
    });
  }

  const pendingRecurringCount = recurringRows.filter(
    (r) => r.active && r.lastPostedMonth !== currentMonthPrefix
  ).length;
  if (pendingRecurringCount > 0) {
    quickFixes.push({
      id: "pending-recurring",
      severity: "info",
      title: `${pendingRecurringCount} recurring ${pendingRecurringCount === 1 ? "entry" : "entries"} pending`,
      description: `Post scheduled monthly bills, income, or SIPs for ${currentMonthPrefix} in one click.`,
      href: "/recurring",
      actionLabel: "Post",
    });
  }

  if (goalsOffTrackCount > 0) {
    quickFixes.push({
      id: "goals-off-track",
      severity: "warning",
      title: `${goalsOffTrackCount} ${goalsOffTrackCount === 1 ? "goal" : "goals"} pacing behind`,
      description:
        "Increase monthly contributions or adjust target dates to stay on schedule.",
      href: "/goals",
      actionLabel: "Fix",
    });
  }

  if (budgetRows.length === 0 && monthOut > 0) {
    quickFixes.push({
      id: "no-budgets",
      severity: "info",
      title: "No monthly budgets set",
      description:
        "Add category spending caps to monitor cash flow automatically.",
      href: "/budget",
      actionLabel: "Set up",
    });
  }

  const latestSnapshot = rawSnapshotRows[rawSnapshotRows.length - 1];
  const thirtyDaysAgoIso = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  if (
    (totalAssets > 0 || totalLiabilities > 0) &&
    (!latestSnapshot || latestSnapshot.date < thirtyDaysAgoIso)
  ) {
    quickFixes.push({
      id: "stale-snapshot",
      severity: "info",
      title: "Net worth snapshot is outdated",
      description:
        "Capture a fresh balance-sheet snapshot to keep your wealth history up to date.",
      href: "/wealth-insights?tab=snapshots&new=1",
      actionLabel: "Snapshot",
    });
  }

  return {
    netWorth,
    totalAssets,
    totalLiabilities,
    netWorthDelta,
    netWorthDeltaPct,
    currentMonth: currentMonthPrefix,
    hasBudgets: budgetRows.length > 0,
    cashFlow: {
      inflow: monthIn,
      outflow: monthOut,
      invested: monthInvested,
      saved: monthSaved,
      savingsRatePct,
    },
    expenseByCategory: Array.from(expenseByCategoryMap.entries())
      .map(([category, amount]) => ({
        category,
        amount,
        sharePct: monthOut > 0 ? (amount / monthOut) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount),
    assetBreakdown: Array.from(assetsByCategoryMap.entries())
      .map(([category, amount]) => ({
        category,
        label: ASSET_CATEGORY_LABELS[category] ?? category,
        amount,
      }))
      .sort((a, b) => b.amount - a.amount),
    liabilityBreakdown: Array.from(liabilitiesByTypeMap.entries())
      .map(([type, amount]) => ({
        type,
        label: LIABILITY_TYPE_LABELS[type] ?? type,
        amount,
      }))
      .sort((a, b) => b.amount - a.amount),
    snapshots: rawSnapshotRows.map((s) => ({
      id: s.id,
      date: s.date,
      label: decryptField(s.label, `${userId}:snapshots:label`),
      totalAssets: s.totalAssets,
      totalLiabilities: s.totalLiabilities,
      netWorth: s.netWorth,
    })),
    recentTransactions: rawTxRows.slice(0, 6).map((tx) => ({
      id: tx.id,
      accountId: tx.accountId,
      accountName: accountMap.get(tx.accountId)?.name ?? "Account",
      type: tx.type as TransactionType,
      category: tx.category,
      description: decryptRequiredField(
        tx.description,
        `${userId}:transactions:description`
      ),
      amount: tx.amount,
      date: tx.date,
      isRecurring: tx.isRecurring,
    })),
    accounts: accountRows.map((a) => ({
      id: a.id,
      name: a.name,
      type: a.type,
      balance: a.balance,
      currency: a.currency,
    })),
    counts: {
      accounts: accountRows.length,
      assets: assetRows.length,
      liabilities: liabilityRows.length,
      transactions: rawTxRows.length,
    },
    quickFixes,
    investments: {
      investedTotal,
      currentTotal: nonCashAssetsTotal,
      gain: investmentsGain,
      gainPct: investmentsGainPct,
      holdings,
    },
    goals: goalsPreview,
    goalsOffTrackCount,
  };
}
