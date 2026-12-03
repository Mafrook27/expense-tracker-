import { and, asc, eq } from "drizzle-orm";
import { db, ensureDbReady } from "@/shared/db/client";
import { accounts } from "@/shared/db/tables/accounts";
import { assets } from "@/shared/db/tables/assets";
import { liabilities } from "@/shared/db/tables/liabilities";
import { snapshots } from "@/shared/db/tables/snapshots";
import { ASSET_CATEGORY_LABELS, formatMonthLabel } from "@/shared/lib/format";
import {
  decryptField,
  decryptRequiredField,
  encryptField,
} from "@/shared/security/crypto";
import { liabilityTotalsByType } from "./totals";
import type { CreateSnapshotInput, UpdateSnapshotInput } from "./schemas";
import type {
  HoldingRankItem,
  PortfolioInsightsPayload,
  SnapshotItem,
} from "./types";

export class SnapshotServiceError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
  }
}

async function computeLiveTotals(userId: string) {
  const [accountRows, assetRows, liabilityRows] = await Promise.all([
    db.select().from(accounts).where(eq(accounts.userId, userId)),
    db.select().from(assets).where(eq(assets.userId, userId)),
    db.select().from(liabilities).where(eq(liabilities.userId, userId)),
  ]);

  const positiveCash = accountRows
    .filter((a) => a.type !== "CREDIT_CARD" && a.balance > 0)
    .reduce((s, a) => s + a.balance, 0);

  const assetSum = assetRows.reduce((s, a) => s + a.currentValue, 0);
  const totalAssets = assetSum + positiveCash;

  const totalLiabilities = Array.from(
    liabilityTotalsByType(accountRows, liabilityRows).values()
  ).reduce((s, v) => s + v, 0);

  return {
    accountRows,
    assetRows: assetRows.map((a) => ({
      ...a,
      name: decryptRequiredField(a.name, `${userId}:assets:name`),
    })),
    liabilityRows,
    totalAssets,
    totalLiabilities,
    netWorth: totalAssets - totalLiabilities,
  };
}

export async function getPortfolioInsights(
  userId: string
): Promise<PortfolioInsightsPayload> {
  await ensureDbReady();

  const [live, snapshotRows] = await Promise.all([
    computeLiveTotals(userId),
    db
      .select()
      .from(snapshots)
      .where(eq(snapshots.userId, userId))
      .orderBy(asc(snapshots.date), asc(snapshots.createdAt)),
  ]);

  const portfolioInvested = live.assetRows.reduce((s, a) => s + a.investedAmount, 0);
  const portfolioCurrentValue = live.assetRows.reduce((s, a) => s + a.currentValue, 0);
  const portfolioGain = portfolioCurrentValue - portfolioInvested;
  const portfolioGainPct =
    portfolioInvested > 0 ? (portfolioGain / portfolioInvested) * 100 : 0;

  const byCatMap = new Map<string, { invested: number; current: number }>();
  for (const a of live.assetRows) {
    const prev = byCatMap.get(a.category) ?? { invested: 0, current: 0 };
    byCatMap.set(a.category, {
      invested: prev.invested + a.investedAmount,
      current: prev.current + a.currentValue,
    });
  }

  const byAssetClass = Array.from(byCatMap.entries())
    .map(([category, v]) => {
      const gain = v.current - v.invested;
      const gainPct = v.invested > 0 ? (gain / v.invested) * 100 : 0;
      const sharePct =
        portfolioCurrentValue > 0 ? (v.current / portfolioCurrentValue) * 100 : 0;
      return {
        category,
        label: ASSET_CATEGORY_LABELS[category] ?? category,
        investedAmount: v.invested,
        currentValue: v.current,
        gain,
        gainPct,
        sharePct,
      };
    })
    .sort((a, b) => b.currentValue - a.currentValue);

  const holdings: HoldingRankItem[] = live.assetRows.map((a) => {
    const gain = a.currentValue - a.investedAmount;
    const gainPct = a.investedAmount > 0 ? (gain / a.investedAmount) * 100 : 0;
    const sharePct =
      portfolioCurrentValue > 0 ? (a.currentValue / portfolioCurrentValue) * 100 : 0;
    return {
      id: a.id,
      name: a.name,
      category: a.category,
      subType: a.subType,
      investedAmount: a.investedAmount,
      currentValue: a.currentValue,
      gain,
      gainPct,
      sharePct,
    };
  });

  const biggestHoldings = [...holdings]
    .sort((a, b) => b.currentValue - a.currentValue)
    .slice(0, 5);
  const bestPerformers = [...holdings]
    .sort((a, b) => b.gainPct - a.gainPct)
    .slice(0, 5);

  const enrichedSnapshots: SnapshotItem[] = snapshotRows.map((row, idx) => {
    const prev = idx > 0 ? snapshotRows[idx - 1] : null;
    const delta = prev ? row.netWorth - prev.netWorth : null;
    const deltaPct =
      prev && prev.netWorth !== 0 && delta !== null
        ? (delta / Math.abs(prev.netWorth)) * 100
        : null;
    return {
      id: row.id,
      date: row.date,
      label: decryptField(row.label, `${userId}:snapshots:label`),
      totalAssets: row.totalAssets,
      totalLiabilities: row.totalLiabilities,
      netWorth: row.netWorth,
      currency: row.currency,
      createdAt: row.createdAt,
      delta,
      deltaPct,
    };
  });

  const first = enrichedSnapshots[0];
  const last = enrichedSnapshots[enrichedSnapshots.length - 1];
  const growth = first && last ? last.netWorth - first.netWorth : 0;
  const growthPct =
    first && first.netWorth !== 0 ? (growth / Math.abs(first.netWorth)) * 100 : 0;

  let bestMonthLabel: string | null = null;
  let bestMonthGain = 0;
  const monthEnd = new Map<string, number>();
  for (const s of enrichedSnapshots) monthEnd.set(s.date.slice(0, 7), s.netWorth);
  let previousClose = first?.netWorth ?? 0;
  for (const [month, close] of monthEnd) {
    const gain = close - previousClose;
    if (gain > bestMonthGain) {
      bestMonthGain = gain;
      bestMonthLabel = formatMonthLabel(`${month}-01`);
    }
    previousClose = close;
  }

  const avgChangePerSnapshot =
    enrichedSnapshots.length > 1 ? growth / (enrichedSnapshots.length - 1) : 0;

  return {
    currentNetWorth: live.netWorth,
    currentTotalAssets: live.totalAssets,
    currentTotalLiabilities: live.totalLiabilities,
    portfolioInvested,
    portfolioCurrentValue,
    portfolioGain,
    portfolioGainPct,
    byAssetClass,
    biggestHoldings,
    bestPerformers,
    snapshots: enrichedSnapshots,
    snapshotStats: {
      count: enrichedSnapshots.length,
      growth,
      growthPct,
      bestMonthLabel,
      bestMonthGain,
      avgChangePerSnapshot,
    },
  };
}

export async function createSnapshot(
  userId: string,
  input: CreateSnapshotInput,
  autoId?: string
) {
  await ensureDbReady();
  const id = autoId ?? `snap-${crypto.randomUUID().slice(0, 8)}`;
  const nowIso = new Date().toISOString();

  let totalAssets = 0;
  let totalLiabilities = 0;
  // A live capture holds today's balances, so it can only be dated today.
  let date = nowIso.slice(0, 10);

  if (input.mode === "live") {
    const live = await computeLiveTotals(userId);
    totalAssets = live.totalAssets;
    totalLiabilities = live.totalLiabilities;
  } else {
    date = input.date;
    totalAssets = input.totalAssets;
    totalLiabilities = input.totalLiabilities;
  }

  const netWorth = totalAssets - totalLiabilities;

  const insert = db.insert(snapshots).values({
    id,
    userId,
    date,
    label: encryptField(input.label ?? null, `${userId}:snapshots:label`),
    totalAssets,
    totalLiabilities,
    netWorth,
    currency: "INR",
    createdAt: nowIso,
  });
  // Same-day auto snapshots overwrite the totals and keep any label.
  await (autoId
    ? insert.onConflictDoUpdate({
        target: snapshots.id,
        set: { totalAssets, totalLiabilities, netWorth },
      })
    : insert);

  const [created] = await db
    .select()
    .from(snapshots)
    .where(and(eq(snapshots.id, id), eq(snapshots.userId, userId)))
    .limit(1);
  return {
    ...created,
    label: decryptField(created.label, `${userId}:snapshots:label`),
  };
}

export async function updateSnapshot(
  userId: string,
  id: string,
  patch: UpdateSnapshotInput
) {
  await ensureDbReady();
  const [existing] = await db
    .select()
    .from(snapshots)
    .where(and(eq(snapshots.id, id), eq(snapshots.userId, userId)))
    .limit(1);

  if (!existing) {
    throw new SnapshotServiceError("Snapshot not found", 404);
  }

  const nextAssets = patch.totalAssets ?? existing.totalAssets;
  const nextLiabilities = patch.totalLiabilities ?? existing.totalLiabilities;

  await db
    .update(snapshots)
    .set({
      date: patch.date ?? existing.date,
      label:
        patch.label !== undefined
          ? encryptField(patch.label, `${userId}:snapshots:label`)
          : existing.label,
      totalAssets: nextAssets,
      totalLiabilities: nextLiabilities,
      netWorth: nextAssets - nextLiabilities,
    })
    .where(and(eq(snapshots.id, id), eq(snapshots.userId, userId)));

  const [updated] = await db
    .select()
    .from(snapshots)
    .where(and(eq(snapshots.id, id), eq(snapshots.userId, userId)))
    .limit(1);
  return {
    ...updated,
    label: decryptField(updated.label, `${userId}:snapshots:label`),
  };
}

export async function deleteSnapshot(userId: string, id: string) {
  await ensureDbReady();
  const [existing] = await db
    .select()
    .from(snapshots)
    .where(and(eq(snapshots.id, id), eq(snapshots.userId, userId)))
    .limit(1);
  if (!existing) {
    throw new SnapshotServiceError("Snapshot not found", 404);
  }
  await db
    .delete(snapshots)
    .where(and(eq(snapshots.id, id), eq(snapshots.userId, userId)));
  return { deletedId: id };
}
