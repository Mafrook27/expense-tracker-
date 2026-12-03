import { and, desc, eq } from "drizzle-orm";
import { db, ensureDbReady } from "@/shared/db/client";
import { assets } from "@/shared/db/tables/assets";
import {
  decryptField,
  decryptRequiredField,
  encryptField,
  encryptRequiredField,
} from "@/shared/security/crypto";
import type { CreateAssetInput, UpdateAssetInput } from "./schemas";
import type { AssetCategory, AssetItem, AssetsFilters, ListAssetsResult } from "./types";

export class AssetServiceError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
  }
}

function enrichAsset(userId: string, row: typeof assets.$inferSelect): AssetItem {
  const gain = row.currentValue - row.investedAmount;
  const gainPct = row.investedAmount > 0 ? (gain / row.investedAmount) * 100 : 0;
  return {
    id: row.id,
    name: decryptRequiredField(row.name, `${userId}:assets:name`),
    category: row.category as AssetCategory,
    subType: row.subType,
    investedAmount: row.investedAmount,
    currentValue: row.currentValue,
    currency: row.currency,
    geography: row.geography,
    institution: decryptField(row.institution, `${userId}:assets:institution`),
    tags: decryptRequiredField(row.tags ?? "", `${userId}:assets:tags`),
    updatedAt: row.updatedAt,
    gain,
    gainPct,
  };
}

export async function listAssets(
  userId: string,
  filters: AssetsFilters = {}
): Promise<ListAssetsResult> {
  await ensureDbReady();

  const allRaw = await db
    .select()
    .from(assets)
    .where(eq(assets.userId, userId))
    .orderBy(desc(assets.currentValue));

  const allItems = allRaw.map((r) => enrichAsset(userId, r));

  const tagSet = new Set<string>();
  for (const r of allItems) {
    for (const t of r.tags.split(",")) {
      const clean = t.trim();
      if (clean) tagSet.add(clean);
    }
  }

  let items = allItems;
  if (filters.category && filters.category !== "ALL") {
    items = items.filter((a) => a.category === filters.category);
  }
  const q = filters.q?.trim().toLowerCase();
  if (q) {
    items = items.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.subType.toLowerCase().includes(q) ||
        (a.institution ?? "").toLowerCase().includes(q)
    );
  }

  const tagFilter = filters.tag?.trim().toLowerCase();
  if (tagFilter && tagFilter !== "all") {
    items = items.filter((a) =>
      a.tags
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .includes(tagFilter)
    );
  }

  const totalInvested = items.reduce((s, a) => s + a.investedAmount, 0);
  const totalCurrentValue = items.reduce((s, a) => s + a.currentValue, 0);
  const totalGain = totalCurrentValue - totalInvested;
  const totalGainPct = totalInvested > 0 ? (totalGain / totalInvested) * 100 : 0;

  return {
    assets: items,
    summary: {
      count: items.length,
      totalInvested,
      totalCurrentValue,
      totalGain,
      totalGainPct,
      availableTags: Array.from(tagSet).sort(),
    },
  };
}

export async function createAsset(
  userId: string,
  data: CreateAssetInput
): Promise<AssetItem> {
  await ensureDbReady();
  const id = `ast-${crypto.randomUUID().slice(0, 8)}`;
  const nowIso = new Date().toISOString();

  await db.insert(assets).values({
    id,
    userId,
    name: encryptRequiredField(data.name, `${userId}:assets:name`),
    category: data.category,
    subType: data.subType,
    investedAmount: data.investedAmount,
    currentValue: data.currentValue,
    currency: data.currency,
    geography: data.geography,
    institution: encryptField(data.institution ?? null, `${userId}:assets:institution`),
    tags: encryptRequiredField(data.tags, `${userId}:assets:tags`),
    updatedAt: nowIso,
  });

  const [created] = await db
    .select()
    .from(assets)
    .where(and(eq(assets.id, id), eq(assets.userId, userId)))
    .limit(1);
  return enrichAsset(userId, created);
}

export async function updateAsset(
  userId: string,
  id: string,
  patch: UpdateAssetInput
): Promise<AssetItem> {
  await ensureDbReady();
  const [existing] = await db
    .select()
    .from(assets)
    .where(and(eq(assets.id, id), eq(assets.userId, userId)))
    .limit(1);
  if (!existing) {
    throw new AssetServiceError("Asset not found", 404);
  }

  await db
    .update(assets)
    .set({
      name:
        patch.name !== undefined
          ? encryptRequiredField(patch.name, `${userId}:assets:name`)
          : existing.name,
      category: patch.category ?? existing.category,
      subType: patch.subType ?? existing.subType,
      investedAmount: patch.investedAmount ?? existing.investedAmount,
      currentValue: patch.currentValue ?? existing.currentValue,
      currency: patch.currency ?? existing.currency,
      geography: patch.geography ?? existing.geography,
      institution:
        patch.institution !== undefined
          ? encryptField(patch.institution, `${userId}:assets:institution`)
          : existing.institution,
      tags:
        patch.tags !== undefined
          ? encryptRequiredField(patch.tags, `${userId}:assets:tags`)
          : existing.tags,
      updatedAt: new Date().toISOString(),
    })
    .where(and(eq(assets.id, id), eq(assets.userId, userId)));

  const [updated] = await db
    .select()
    .from(assets)
    .where(and(eq(assets.id, id), eq(assets.userId, userId)))
    .limit(1);
  return enrichAsset(userId, updated);
}

export async function deleteAsset(userId: string, id: string) {
  await ensureDbReady();
  const [existing] = await db
    .select()
    .from(assets)
    .where(and(eq(assets.id, id), eq(assets.userId, userId)))
    .limit(1);
  if (!existing) {
    throw new AssetServiceError("Asset not found", 404);
  }
  await db.delete(assets).where(and(eq(assets.id, id), eq(assets.userId, userId)));
  return { deletedId: id };
}
