import { and, asc, eq } from "drizzle-orm";
import { db, ensureDbReady } from "@/shared/db/client";
import { accounts } from "@/shared/db/tables/accounts";
import { allocationTargets } from "@/shared/db/tables/allocation-targets";
import { assets } from "@/shared/db/tables/assets";
import { sipPlans } from "@/shared/db/tables/sip-plans";
import { ASSET_CATEGORY_LABELS, formatMoney } from "@/shared/lib/format";
import { decryptRequiredField, encryptRequiredField } from "@/shared/security/crypto";
import type {
  AllocationInsight,
  AllocationPayload,
  AllocationTargetRowItem,
  GeographySlice,
} from "./types";

const ALLOCATION_CATEGORIES: {
  category: string;
  label: string;
  color: string;
  defaultTarget: number;
}[] = [
  { category: "EQUITY", label: "Equity", color: "#2563EB", defaultTarget: 55 },
  { category: "DEBT", label: "Debt", color: "#0D9488", defaultTarget: 20 },
  { category: "REAL_ESTATE", label: "Real Estate", color: "#EA580C", defaultTarget: 10 },
  { category: "COMMODITIES", label: "Commodities", color: "#B7791F", defaultTarget: 10 },
  { category: "CASH_SAVINGS", label: "Cash & Savings", color: "#475569", defaultTarget: 5 },
];

export async function getAllocationOverview(
  userId: string
): Promise<AllocationPayload> {
  await ensureDbReady();

  const [assetRows, accountRows, targetRows, sipRows] = await Promise.all([
    db.select().from(assets).where(eq(assets.userId, userId)),
    db.select().from(accounts).where(eq(accounts.userId, userId)),
    db.select().from(allocationTargets).where(eq(allocationTargets.userId, userId)),
    db
      .select()
      .from(sipPlans)
      .where(eq(sipPlans.userId, userId))
      .orderBy(asc(sipPlans.createdAt)),
  ]);

  const targetMap = new Map(targetRows.map((r) => [r.category, r.targetPct]));
  const valueMap = new Map<string, number>();

  for (const a of assetRows) {
    valueMap.set(a.category, (valueMap.get(a.category) ?? 0) + a.currentValue);
  }

  const bankCash = accountRows
    .filter((a) => a.type !== "CREDIT_CARD" && a.balance > 0)
    .reduce((sum, a) => sum + a.balance, 0);
  if (bankCash > 0) {
    valueMap.set("CASH_SAVINGS", (valueMap.get("CASH_SAVINGS") ?? 0) + bankCash);
  }

  const totalAssetValue = Array.from(valueMap.values()).reduce((s, v) => s + v, 0);

  const rows: AllocationTargetRowItem[] = ALLOCATION_CATEGORIES.map((cfg) => {
    const actualValue = valueMap.get(cfg.category) ?? 0;
    const actualPct = totalAssetValue > 0 ? (actualValue / totalAssetValue) * 100 : 0;
    const targetPct = targetMap.get(cfg.category) ?? cfg.defaultTarget;
    const targetValue = (totalAssetValue * targetPct) / 100;
    const gapPct = actualPct - targetPct;
    const actionDelta = targetValue - actualValue;
    return {
      category: cfg.category,
      label: cfg.label,
      color: cfg.color,
      actualValue,
      actualPct,
      targetPct,
      targetValue,
      gapPct,
      actionDelta,
    };
  });

  for (const [cat, val] of valueMap.entries()) {
    if (!ALLOCATION_CATEGORIES.some((c) => c.category === cat) && val > 0) {
      const actualPct = totalAssetValue > 0 ? (val / totalAssetValue) * 100 : 0;
      const targetPct = targetMap.get(cat) ?? 0;
      const targetValue = (totalAssetValue * targetPct) / 100;
      rows.push({
        category: cat,
        label: ASSET_CATEGORY_LABELS[cat] ?? cat,
        color: "#7C3AED",
        actualValue: val,
        actualPct,
        targetPct,
        targetValue,
        gapPct: actualPct - targetPct,
        actionDelta: targetValue - val,
      });
    }
  }

  const offTargetCount = rows.filter((r) => Math.abs(r.gapPct) > 5).length;

  const insights: AllocationInsight[] = [];
  if (totalAssetValue > 0) {
    const heaviest = [...rows].sort((a, b) => b.actualPct - a.actualPct)[0];
    if (heaviest && heaviest.actualPct >= 65) {
      insights.push({
        id: "tilt",
        severity: "warning",
        title: `Heavy ${heaviest.label} tilt`,
        description: `${heaviest.actualPct.toFixed(1)}% in one category. High concentration increases risk during downturns.`,
      });
    }

    const zeroBuckets = rows.filter((r) => r.targetPct > 0 && r.actualValue === 0);
    if (zeroBuckets.length > 0) {
      const neededTotal = zeroBuckets.reduce((s, r) => s + r.targetValue, 0);
      insights.push({
        id: "empty-targets",
        severity: "warning",
        title: `No ${zeroBuckets.map((z) => z.label).join(" & ")}`,
        description: `You have set targets but have nothing allocated. ${formatMoney(neededTotal)} needed to close those gaps.`,
      });
    }

    const biggestUnderweight = [...rows]
      .filter((r) => r.actionDelta > 0)
      .sort((a, b) => b.actionDelta - a.actionDelta)[0];
    if (biggestUnderweight) {
      insights.push({
        id: "boost",
        severity: "info",
        title: `Boost ${biggestUnderweight.label}`,
        description: `Underweight by ${Math.abs(biggestUnderweight.gapPct).toFixed(1)}%. Adding ${formatMoney(biggestUnderweight.actionDelta)} brings it to ${biggestUnderweight.targetPct}%.`,
      });
      insights.push({
        id: "next-sip",
        severity: "info",
        title: "Next investment",
        description: `Route your next SIP or lump-sum to ${biggestUnderweight.label} for the fastest rebalance impact.`,
      });
    }
  }

  const buildGeo = (onlyEquity: boolean): GeographySlice[] => {
    const map = new Map<string, number>();
    for (const a of assetRows) {
      if (onlyEquity && a.category !== "EQUITY") continue;
      const reg = a.geography?.trim() || "India";
      map.set(reg, (map.get(reg) ?? 0) + a.currentValue);
    }
    if (!onlyEquity && bankCash > 0) {
      map.set("India", (map.get("India") ?? 0) + bankCash);
    }
    const tot = Array.from(map.values()).reduce((s, v) => s + v, 0);
    return Array.from(map.entries())
      .map(([region, value]) => ({
        region,
        value,
        pct: tot > 0 ? (value / tot) * 100 : 0,
      }))
      .sort((a, b) => b.value - a.value);
  };

  const decSipRows = sipRows.map((s) => ({
    ...s,
    name: decryptRequiredField(s.name, `${userId}:sip_plans:name`),
  }));

  const monthlySipBudget =
    decSipRows.find((s) => s.monthlyBudget > 0)?.monthlyBudget ??
    decSipRows.reduce((sum, s) => sum + s.monthlyAmount, 0);

  return {
    totalAssetValue,
    offTargetCount,
    rows,
    insights,
    geographyAll: buildGeo(false),
    geographyEquity: buildGeo(true),
    monthlySipBudget,
    sipPlans: decSipRows,
  };
}

export async function saveAllocationTargets(
  userId: string,
  targets: { category: string; targetPct: number }[]
) {
  await ensureDbReady();
  const nowIso = new Date().toISOString();

  for (const t of targets) {
    await db
      .insert(allocationTargets)
      .values({
        userId,
        category: t.category,
        targetPct: t.targetPct,
        updatedAt: nowIso,
      })
      .onConflictDoUpdate({
        target: [allocationTargets.userId, allocationTargets.category],
        set: { targetPct: t.targetPct, updatedAt: nowIso },
      });
  }
  return getAllocationOverview(userId);
}

export async function setMonthlySipBudget(
  userId: string,
  monthlyBudget: number
) {
  await ensureDbReady();
  const existing = await db
    .select()
    .from(sipPlans)
    .where(eq(sipPlans.userId, userId));

  if (existing.length === 0) {
    await db.insert(sipPlans).values({
      id: `sip-budget-${crypto.randomUUID().slice(0, 6)}`,
      userId,
      name: encryptRequiredField("Core Monthly SIP", `${userId}:sip_plans:name`),
      category: "EQUITY",
      allocationPct: 100,
      monthlyAmount: monthlyBudget,
      monthlyBudget,
      createdAt: new Date().toISOString(),
    });
  } else {
    for (const row of existing) {
      await db
        .update(sipPlans)
        .set({
          monthlyBudget,
          monthlyAmount:
            row.allocationPct > 0
              ? Math.round((monthlyBudget * row.allocationPct) / 100)
              : row.monthlyAmount,
        })
        .where(and(eq(sipPlans.id, row.id), eq(sipPlans.userId, userId)));
    }
  }
  return getAllocationOverview(userId);
}

export async function createSipInstrument(
  userId: string,
  input: {
    name: string;
    category: string;
    allocationPct: number;
    monthlyAmount: number;
    monthlyBudget: number;
  }
) {
  await ensureDbReady();
  const existing = await db
    .select()
    .from(sipPlans)
    .where(eq(sipPlans.userId, userId));
  const budget =
    input.monthlyBudget > 0
      ? input.monthlyBudget
      : (existing[0]?.monthlyBudget ?? input.monthlyAmount);
  const resolvedAmount =
    input.monthlyAmount > 0
      ? input.monthlyAmount
      : Math.round((budget * input.allocationPct) / 100);

  await db.insert(sipPlans).values({
    id: `sip-${crypto.randomUUID().slice(0, 8)}`,
    userId,
    name: encryptRequiredField(input.name, `${userId}:sip_plans:name`),
    category: input.category,
    allocationPct: input.allocationPct,
    monthlyAmount: resolvedAmount,
    monthlyBudget: budget,
    createdAt: new Date().toISOString(),
  });
  return getAllocationOverview(userId);
}

export async function deleteSipInstrument(userId: string, id: string) {
  await ensureDbReady();
  await db
    .delete(sipPlans)
    .where(and(eq(sipPlans.id, id), eq(sipPlans.userId, userId)));
  return getAllocationOverview(userId);
}
