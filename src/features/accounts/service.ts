import { and, asc, desc, eq, sql } from "drizzle-orm";
import { resolveIndianBank } from "@/shared/data/indian-banks";
import { db, ensureDbReady } from "@/shared/db/client";
import { accounts } from "@/shared/db/tables/accounts";
import { assets } from "@/shared/db/tables/assets";
import { transactions } from "@/shared/db/tables/transactions";
import {
  decryptField,
  decryptRequiredField,
  encryptField,
  encryptRequiredField,
} from "@/shared/security/crypto";
import {
  inferGroupType,
  type CreateAccountInput,
  type UpdateAccountInput,
} from "./schemas";
import type {
  AccountDetailPayload,
  AccountGroupType,
  AccountItem,
  AccountType,
  ListAccountsResult,
} from "./types";

export class AccountServiceError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
  }
}

function decryptAccountRow(userId: string, row: typeof accounts.$inferSelect) {
  return {
    ...row,
    name: decryptRequiredField(row.name, `${userId}:accounts:name`),
    institution: decryptRequiredField(
      row.institution,
      `${userId}:accounts:institution`
    ),
    accountMask: decryptField(row.accountMask, `${userId}:accounts:accountMask`),
  };
}

export async function listAccounts(userId: string): Promise<ListAccountsResult> {
  await ensureDbReady();

  const [rawAccounts, txCountRows, rawAssets] = await Promise.all([
    db
      .select()
      .from(accounts)
      .where(eq(accounts.userId, userId))
      .orderBy(asc(accounts.createdAt)),
    db
      .select({
        accountId: transactions.accountId,
        cnt: sql<number>`count(*)`,
      })
      .from(transactions)
      .where(eq(transactions.userId, userId))
      .groupBy(transactions.accountId),
    db.select().from(assets).where(eq(assets.userId, userId)),
  ]);

  const accountRows = rawAccounts.map((a) => decryptAccountRow(userId, a));
  const assetRows = rawAssets.map((h) => ({
    ...h,
    institution: decryptField(h.institution, `${userId}:assets:institution`),
  }));
  const txCountMap = new Map(txCountRows.map((r) => [r.accountId, Number(r.cnt)]));

  const items: AccountItem[] = accountRows.map((a) => {
    const groupType = (a.groupType ||
      inferGroupType(a.type as AccountType)) as AccountGroupType;
    const matchedHoldings =
      groupType === "BROKER"
        ? assetRows.filter(
            (h) =>
              h.accountId === a.id ||
              (h.institution ?? "").toLowerCase().includes(a.institution.toLowerCase()) ||
              (h.institution ?? "").toLowerCase().includes(a.name.toLowerCase())
          )
        : [];
    const holdingsValue = matchedHoldings.reduce((s, h) => s + h.currentValue, 0);

    return {
      id: a.id,
      name: a.name,
      type: a.type as AccountType,
      groupType,
      institution: a.institution,
      bankSlug: a.bankSlug ?? resolveIndianBank(null, a.institution)?.slug ?? null,
      accountMask: a.accountMask,
      isDefault: a.isDefault,
      isEmergency: a.isEmergency,
      accentColor: a.accentColor || "#2563EB",
      balance: a.balance,
      currency: a.currency,
      createdAt: a.createdAt,
      transactionCount: txCountMap.get(a.id) ?? 0,
      holdingsCount: matchedHoldings.length,
      holdingsValue,
    };
  });

  const liquidCash = items
    .filter((a) => a.type !== "CREDIT_CARD" && a.balance > 0)
    .reduce((s, a) => s + a.balance, 0);

  const creditCardDues = items
    .filter((a) => a.type === "CREDIT_CARD" && a.balance < 0)
    .reduce((s, a) => s + Math.abs(a.balance), 0);

  return {
    accounts: items,
    summary: {
      count: items.length,
      liquidCash,
      creditCardDues,
      netLiquid: liquidCash - creditCardDues,
    },
  };
}

export async function createAccount(userId: string, data: CreateAccountInput) {
  await ensureDbReady();
  const id = `acc-${crypto.randomUUID().slice(0, 8)}`;
  const nowIso = new Date().toISOString();
  const groupType = data.groupType ?? inferGroupType(data.type);

  if (data.isDefault) {
    await db
      .update(accounts)
      .set({ isDefault: false })
      .where(eq(accounts.userId, userId));
  }

  const resolvedSlug =
    data.bankSlug?.trim().toLowerCase() ||
    resolveIndianBank(null, data.institution)?.slug ||
    null;

  await db.insert(accounts).values({
    id,
    userId,
    name: encryptRequiredField(data.name, `${userId}:accounts:name`),
    type: data.type,
    groupType,
    institution: encryptRequiredField(
      data.institution,
      `${userId}:accounts:institution`
    ),
    bankSlug: resolvedSlug,
    accountMask: encryptField(
      data.accountMask ?? null,
      `${userId}:accounts:accountMask`
    ),
    isDefault: data.isDefault,
    isEmergency: data.isEmergency,
    accentColor: data.accentColor,
    balance: data.balance,
    currency: data.currency,
    createdAt: nowIso,
  });

  const [created] = await db
    .select()
    .from(accounts)
    .where(and(eq(accounts.id, id), eq(accounts.userId, userId)))
    .limit(1);
  return decryptAccountRow(userId, created);
}

export async function updateAccount(
  userId: string,
  id: string,
  patch: UpdateAccountInput
) {
  await ensureDbReady();
  const [existing] = await db
    .select()
    .from(accounts)
    .where(and(eq(accounts.id, id), eq(accounts.userId, userId)))
    .limit(1);

  if (!existing) {
    throw new AccountServiceError("Account not found", 404);
  }

  if (patch.isDefault === true) {
    await db
      .update(accounts)
      .set({ isDefault: false })
      .where(eq(accounts.userId, userId));
  }

  const decExisting = decryptAccountRow(userId, existing);
  const nextType = patch.type ?? (existing.type as AccountType);
  const nextGroup =
    patch.groupType ?? (patch.type ? inferGroupType(nextType) : existing.groupType);
  const nextInstitutionPlain = patch.institution ?? decExisting.institution;
  const nextBankSlug =
    patch.bankSlug !== undefined
      ? patch.bankSlug
      : patch.institution !== undefined
        ? (resolveIndianBank(null, nextInstitutionPlain)?.slug ?? null)
        : existing.bankSlug;

  await db
    .update(accounts)
    .set({
      name:
        patch.name !== undefined
          ? encryptRequiredField(patch.name, `${userId}:accounts:name`)
          : existing.name,
      type: nextType,
      groupType: nextGroup,
      institution:
        patch.institution !== undefined
          ? encryptRequiredField(
              patch.institution,
              `${userId}:accounts:institution`
            )
          : existing.institution,
      bankSlug: nextBankSlug,
      accountMask:
        patch.accountMask !== undefined
          ? encryptField(patch.accountMask, `${userId}:accounts:accountMask`)
          : existing.accountMask,
      isDefault: patch.isDefault !== undefined ? patch.isDefault : existing.isDefault,
      isEmergency:
        patch.isEmergency !== undefined ? patch.isEmergency : existing.isEmergency,
      accentColor: patch.accentColor ?? existing.accentColor,
      balance: patch.balance ?? existing.balance,
      currency: patch.currency ?? existing.currency,
    })
    .where(and(eq(accounts.id, id), eq(accounts.userId, userId)));

  const [updated] = await db
    .select()
    .from(accounts)
    .where(and(eq(accounts.id, id), eq(accounts.userId, userId)))
    .limit(1);
  return decryptAccountRow(userId, updated);
}

export async function deleteAccount(userId: string, id: string) {
  await ensureDbReady();
  const all = await db
    .select({ id: accounts.id })
    .from(accounts)
    .where(eq(accounts.userId, userId));
  if (all.length <= 1) {
    throw new AccountServiceError(
      "At least one account must remain in the workspace.",
      400
    );
  }
  const exists = all.some((a) => a.id === id);
  if (!exists) {
    throw new AccountServiceError("Account not found", 404);
  }
  await db
    .delete(accounts)
    .where(and(eq(accounts.id, id), eq(accounts.userId, userId)));
  return { deletedId: id };
}

export async function getAccountDetail(
  userId: string,
  id: string
): Promise<AccountDetailPayload | null> {
  await ensureDbReady();

  const [rawRow] = await db
    .select()
    .from(accounts)
    .where(and(eq(accounts.id, id), eq(accounts.userId, userId)))
    .limit(1);
  if (!rawRow) return null;

  const row = decryptAccountRow(userId, rawRow);
  const groupType = (row.groupType ||
    inferGroupType(row.type as AccountType)) as AccountGroupType;

  const [txRows, rawAssetRows] = await Promise.all([
    db
      .select()
      .from(transactions)
      .where(and(eq(transactions.accountId, id), eq(transactions.userId, userId)))
      .orderBy(desc(transactions.date), desc(transactions.createdAt)),
    db.select().from(assets).where(eq(assets.userId, userId)),
  ]);

  const assetRows = rawAssetRows.map((h) => ({
    ...h,
    name: decryptRequiredField(h.name, `${userId}:assets:name`),
    institution: decryptField(h.institution, `${userId}:assets:institution`),
  }));

  const matchedHoldings =
    groupType === "BROKER"
      ? assetRows.filter(
          (h) =>
            h.accountId === id ||
            (h.institution ?? "").toLowerCase().includes(row.institution.toLowerCase()) ||
            (h.institution ?? "").toLowerCase().includes(row.name.toLowerCase())
        )
      : [];

  const holdingsValue = matchedHoldings.reduce((s, h) => s + h.currentValue, 0);

  return {
    account: {
      id: row.id,
      name: row.name,
      type: row.type as AccountType,
      groupType,
      institution: row.institution,
      bankSlug: row.bankSlug ?? resolveIndianBank(null, row.institution)?.slug ?? null,
      accountMask: row.accountMask,
      isDefault: row.isDefault,
      isEmergency: row.isEmergency,
      accentColor: row.accentColor || "#2563EB",
      balance: row.balance,
      currency: row.currency,
      createdAt: row.createdAt,
      transactionCount: txRows.length,
      holdingsCount: matchedHoldings.length,
      holdingsValue,
    },
    transactions: txRows.map((t) => ({
      id: t.id,
      type: t.type,
      category: t.category,
      description: decryptRequiredField(
        t.description,
        `${userId}:transactions:description`
      ),
      amount: t.amount,
      date: t.date,
      notes: decryptField(t.notes, `${userId}:transactions:notes`),
    })),
    holdings: matchedHoldings.map((h) => ({
      id: h.id,
      name: h.name,
      category: h.category,
      subType: h.subType,
      investedAmount: h.investedAmount,
      currentValue: h.currentValue,
    })),
  };
}
