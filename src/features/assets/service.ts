import { and, desc, eq, like, or } from "drizzle-orm";
import { db, ensureDbReady } from "@/shared/db/client";
import { assets } from "@/shared/db/tables/assets";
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

function enrichAsset(row: typeof assets.$inferSelect): AssetItem {
  const gain = row.currentValue - row.investedAmount;
  const gainPct = row.investedAmount > 0 ? (gain / row.investedAmount) * 100 : 0;
  return {
    id: row.id,
    name: row.name,
    category: row.category as AssetCategory,
    subType: row.subType,
    investedAmount: row.investedAmount,
    currentValue: row.currentValue,
    currency: row.currency,
    geography: row.geography,
    institution: row.institution,
    tags: row.tags ?? "",
    updatedAt: row.updatedAt,
    gain,
    gainPct,
  };
}

export async function listAssets(filters: AssetsFilters = {}): Promise<ListAssetsResult> {
  await ensureDbReady();

  const conditions = [];
  if (filters.category && filters.category !== "ALL") {
    conditions.push(eq(assets.category, filters.category));
  }
  const q = filters.q?.trim();
  if (q) {
    const pattern = `%${q}%`;
    conditions.push(
      or(
        like(assets.name, pattern),
        like(assets.subType, pattern),
        like(assets.institution, pattern)
      )
    );
  }

  const allRows = await db.select().from(assets);
  const tagSet = new Set<string>();
  for (const r of allRows) {
    for (const t of (r.tags ?? "").split(",")) {
      const clean = t.trim();
      if (clean) tagSet.add(clean);
    }
  }

  const rows =
    conditions.length > 0
      ? await db
          .select()
          .from(assets)
          .where(and(...conditions))
          .orderBy(desc(assets.currentValue))
      : await db.select().from(assets).orderBy(desc(assets.currentValue));

  const tagFilter = filters.tag?.trim().toLowerCase();
  const filtered = tagFilter && tagFilter !== "all"
    ? rows.filter((r) =>
        (r.tags ?? "")
          .split(",")
          .map((t) => t.trim().toLowerCase())
          .includes(tagFilter)
      )
    : rows;

  const items = filtered.map(enrichAsset);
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

export async function createAsset(data: CreateAssetInput): Promise<AssetItem> {
  await ensureDbReady();
  const id = `ast-${crypto.randomUUID().slice(0, 8)}`;
  const nowIso = new Date().toISOString();

  await db.insert(assets).values({
    id,
    name: data.name,
    category: data.category,
    subType: data.subType,
    investedAmount: data.investedAmount,
    currentValue: data.currentValue,
    currency: data.currency,
    geography: data.geography,
    institution: data.institution ?? null,
    tags: data.tags,
    updatedAt: nowIso,
  });

  const [created] = await db.select().from(assets).where(eq(assets.id, id)).limit(1);
  return enrichAsset(created);
}

export async function updateAsset(id: string, patch: UpdateAssetInput): Promise<AssetItem> {
  await ensureDbReady();
  const [existing] = await db.select().from(assets).where(eq(assets.id, id)).limit(1);
  if (!existing) {
    throw new AssetServiceError("Asset not found", 404);
  }

  await db
    .update(assets)
    .set({
      name: patch.name ?? existing.name,
      category: patch.category ?? existing.category,
      subType: patch.subType ?? existing.subType,
      investedAmount: patch.investedAmount ?? existing.investedAmount,
      currentValue: patch.currentValue ?? existing.currentValue,
      currency: patch.currency ?? existing.currency,
      geography: patch.geography ?? existing.geography,
      institution:
        patch.institution !== undefined ? patch.institution : existing.institution,
      tags: patch.tags ?? existing.tags,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(assets.id, id));

  const [updated] = await db.select().from(assets).where(eq(assets.id, id)).limit(1);
  return enrichAsset(updated);
}

export async function deleteAsset(id: string) {
  await ensureDbReady();
  const [existing] = await db.select().from(assets).where(eq(assets.id, id)).limit(1);
  if (!existing) {
    throw new AssetServiceError("Asset not found", 404);
  }
  await db.delete(assets).where(eq(assets.id, id));
  return { deletedId: id };
}
