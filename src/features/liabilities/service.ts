import { and, desc, eq } from "drizzle-orm";
import { db, ensureDbReady } from "@/shared/db/client";
import { liabilities } from "@/shared/db/tables/liabilities";
import { decryptRequiredField, encryptRequiredField } from "@/shared/security/crypto";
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

function enrichLiability(
  userId: string,
  row: typeof liabilities.$inferSelect
): LiabilityItem {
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
    name: decryptRequiredField(row.name, `${userId}:liabilities:name`),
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

export async function listLiabilities(userId: string): Promise<ListLiabilitiesResult> {
  await ensureDbReady();
  const rows = await db
    .select()
    .from(liabilities)
    .where(eq(liabilities.userId, userId))
    .orderBy(desc(liabilities.outstandingBalance));

  const items = rows.map((r) => enrichLiability(userId, r));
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

export async function createLiability(
  userId: string,
  data: CreateLiabilityInput
): Promise<LiabilityItem> {
  await ensureDbReady();
  const id = `lia-${crypto.randomUUID().slice(0, 8)}`;
  const nowIso = new Date().toISOString();

  await db.insert(liabilities).values({
    id,
    userId,
    name: encryptRequiredField(data.name, `${userId}:liabilities:name`),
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
    .where(and(eq(liabilities.id, id), eq(liabilities.userId, userId)))
    .limit(1);
  return enrichLiability(userId, created);
}

export async function updateLiability(
  userId: string,
  id: string,
  patch: UpdateLiabilityInput
): Promise<LiabilityItem> {
  await ensureDbReady();
  const [existing] = await db
    .select()
    .from(liabilities)
    .where(and(eq(liabilities.id, id), eq(liabilities.userId, userId)))
    .limit(1);
  if (!existing) {
    throw new LiabilityServiceError("Liability not found", 404);
  }

  await db
    .update(liabilities)
    .set({
      name:
        patch.name !== undefined
          ? encryptRequiredField(patch.name, `${userId}:liabilities:name`)
          : existing.name,
      type: patch.type ?? existing.type,
      principalAmount: patch.principalAmount ?? existing.principalAmount,
      outstandingBalance: patch.outstandingBalance ?? existing.outstandingBalance,
      interestRate: patch.interestRate ?? existing.interestRate,
      emiAmount: patch.emiAmount ?? existing.emiAmount,
      currency: patch.currency ?? existing.currency,
      updatedAt: new Date().toISOString(),
    })
    .where(and(eq(liabilities.id, id), eq(liabilities.userId, userId)));

  const [updated] = await db
    .select()
    .from(liabilities)
    .where(and(eq(liabilities.id, id), eq(liabilities.userId, userId)))
    .limit(1);
  return enrichLiability(userId, updated);
}

export async function deleteLiability(userId: string, id: string) {
  await ensureDbReady();
  const [existing] = await db
    .select()
    .from(liabilities)
    .where(and(eq(liabilities.id, id), eq(liabilities.userId, userId)))
    .limit(1);
  if (!existing) {
    throw new LiabilityServiceError("Liability not found", 404);
  }
  await db
    .delete(liabilities)
    .where(and(eq(liabilities.id, id), eq(liabilities.userId, userId)));
  return { deletedId: id };
}
