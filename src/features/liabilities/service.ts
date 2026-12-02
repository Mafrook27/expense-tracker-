import { desc, eq } from "drizzle-orm";
import { db, ensureDbReady } from "@/shared/db/client";
import { liabilities } from "@/shared/db/tables/liabilities";
import type { CreateLiabilityInput, UpdateLiabilityInput } from "./schemas";
import type { LiabilityItem, LiabilityType, ListLiabilitiesResult } from "./types";

export class LiabilityServiceError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
  }
}

function enrichLiability(row: typeof liabilities.$inferSelect): LiabilityItem {
  const paidOffPct =
    row.principalAmount > 0
      ? Math.max(
          0,
          Math.min(
            100,
            ((row.principalAmount - row.outstandingBalance) / row.principalAmount) * 100
          )
        )
      : 0;
  return {
    id: row.id,
    name: row.name,
    type: row.type as LiabilityType,
    principalAmount: row.principalAmount,
    outstandingBalance: row.outstandingBalance,
    interestRate: row.interestRate,
    emiAmount: row.emiAmount,
    currency: row.currency,
    updatedAt: row.updatedAt,
    paidOffPct,
  };
}

export async function listLiabilities(): Promise<ListLiabilitiesResult> {
  await ensureDbReady();
  const rows = await db
    .select()
    .from(liabilities)
    .orderBy(desc(liabilities.outstandingBalance));

  const items = rows.map(enrichLiability);
  const totalPrincipal = items.reduce((s, l) => s + l.principalAmount, 0);
  const totalOutstanding = items.reduce((s, l) => s + l.outstandingBalance, 0);
  const totalMonthlyEmi = items.reduce((s, l) => s + l.emiAmount, 0);
  const weightedAprSum = items.reduce(
    (s, l) => s + l.outstandingBalance * l.interestRate,
    0
  );
  const weightedAvgApr =
    totalOutstanding > 0 ? weightedAprSum / totalOutstanding : 0;
  const overallPaidOffPct =
    totalPrincipal > 0
      ? Math.max(0, Math.min(100, ((totalPrincipal - totalOutstanding) / totalPrincipal) * 100))
      : 0;

  return {
    liabilities: items,
    summary: {
      count: items.length,
      totalPrincipal,
      totalOutstanding,
      totalMonthlyEmi,
      weightedAvgApr,
      overallPaidOffPct,
    },
  };
}

export async function createLiability(data: CreateLiabilityInput): Promise<LiabilityItem> {
  await ensureDbReady();
  const id = `lia-${crypto.randomUUID().slice(0, 8)}`;
  const nowIso = new Date().toISOString();

  await db.insert(liabilities).values({
    id,
    name: data.name,
    type: data.type,
    principalAmount: data.principalAmount,
    outstandingBalance: data.outstandingBalance,
    interestRate: data.interestRate,
    emiAmount: data.emiAmount,
    currency: data.currency,
    updatedAt: nowIso,
  });

  const [created] = await db
    .select()
    .from(liabilities)
    .where(eq(liabilities.id, id))
    .limit(1);
  return enrichLiability(created);
}

export async function updateLiability(
  id: string,
  patch: UpdateLiabilityInput
): Promise<LiabilityItem> {
  await ensureDbReady();
  const [existing] = await db
    .select()
    .from(liabilities)
    .where(eq(liabilities.id, id))
    .limit(1);
  if (!existing) {
    throw new LiabilityServiceError("Liability not found", 404);
  }

  await db
    .update(liabilities)
    .set({
      name: patch.name ?? existing.name,
      type: patch.type ?? existing.type,
      principalAmount: patch.principalAmount ?? existing.principalAmount,
      outstandingBalance: patch.outstandingBalance ?? existing.outstandingBalance,
      interestRate: patch.interestRate ?? existing.interestRate,
      emiAmount: patch.emiAmount ?? existing.emiAmount,
      currency: patch.currency ?? existing.currency,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(liabilities.id, id));

  const [updated] = await db
    .select()
    .from(liabilities)
    .where(eq(liabilities.id, id))
    .limit(1);
  return enrichLiability(updated);
}

export async function deleteLiability(id: string) {
  await ensureDbReady();
  const [existing] = await db
    .select()
    .from(liabilities)
    .where(eq(liabilities.id, id))
    .limit(1);
  if (!existing) {
    throw new LiabilityServiceError("Liability not found", 404);
  }
  await db.delete(liabilities).where(eq(liabilities.id, id));
  return { deletedId: id };
}
