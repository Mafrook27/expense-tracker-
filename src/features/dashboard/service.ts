import { asc, desc } from "drizzle-orm";
import { db, ensureDbReady } from "@/shared/db/client";
import { accounts } from "@/shared/db/tables/accounts";
import { assets } from "@/shared/db/tables/assets";
import { liabilities } from "@/shared/db/tables/liabilities";
import { snapshots } from "@/shared/db/tables/snapshots";
import { transactions } from "@/shared/db/tables/transactions";
import {
  ASSET_CATEGORY_LABELS,
  LIABILITY_TYPE_LABELS,
  type TransactionType,
} from "@/shared/lib/format";
import type { DashboardPayload } from "./types";

export async function getDashboardSummary(): Promise<DashboardPayload> {
  await ensureDbReady();

  const [accountRows, assetRows, liabilityRows, snapshotRows, txRows] = await Promise.all([
    db.select().from(accounts),
    db.select().from(assets),
    db.select().from(liabilities),
    db.select().from(snapshots).orderBy(asc(snapshots.date)),
    db
      .select()
      .from(transactions)
      .orderBy(desc(transactions.date), desc(transactions.createdAt)),
  ]);

  const accountMap = new Map(accountRows.map((a) => [a.id, a]));

  const positiveCashTotal = accountRows
    .filter((a) => a.type !== "CREDIT_CARD" && a.balance > 0)
    .reduce((sum, a) => sum + a.balance, 0);

  const creditCardDebtFromAccounts = accountRows
    .filter((a) => a.type === "CREDIT_CARD" && a.balance < 0)
    .reduce((sum, a) => sum + Math.abs(a.balance), 0);

  const assetsByCategoryMap = new Map<string, number>();
  let nonCashAssetsTotal = 0;
  for (const a of assetRows) {
    nonCashAssetsTotal += a.currentValue;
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
    snapshotRows.length >= 2 ? snapshotRows[snapshotRows.length - 2] : snapshotRows[0];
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

  for (const tx of txRows) {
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

  return {
    netWorth,
    totalAssets,
    totalLiabilities,
    netWorthDelta,
    netWorthDeltaPct,
    currentMonth: currentMonthPrefix,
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
    snapshots: snapshotRows.map((s) => ({
      id: s.id,
      date: s.date,
      label: s.label,
      totalAssets: s.totalAssets,
      totalLiabilities: s.totalLiabilities,
      netWorth: s.netWorth,
    })),
    recentTransactions: txRows.slice(0, 6).map((tx) => ({
      id: tx.id,
      accountId: tx.accountId,
      accountName: accountMap.get(tx.accountId)?.name ?? "Account",
      type: tx.type as TransactionType,
      category: tx.category,
      description: tx.description,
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
      transactions: txRows.length,
    },
  };
}
