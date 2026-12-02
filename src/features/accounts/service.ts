import { asc, desc, eq, sql } from "drizzle-orm";
import { resolveIndianBank } from "@/shared/data/indian-banks";
import { db, ensureDbReady } from "@/shared/db/client";
import { accounts } from "@/shared/db/tables/accounts";
import { assets } from "@/shared/db/tables/assets";
import { transactions } from "@/shared/db/tables/transactions";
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

export async function listAccounts(): Promise<ListAccountsResult> {
  await ensureDbReady();

  const [accountRows, txCountRows, assetRows] = await Promise.all([
    db.select().from(accounts).orderBy(asc(accounts.createdAt)),
    db
      .select({
        accountId: transactions.accountId,
        cnt: sql<number>`count(*)`,
      })
      .from(transactions)
      .groupBy(transactions.accountId),
    db.select().from(assets),
  ]);

  const txCountMap = new Map(txCountRows.map((r) => [r.accountId, Number(r.cnt)]));

  const items: AccountItem[] = accountRows.map((a) => {
    const groupType = (a.groupType || inferGroupType(a.type as AccountType)) as AccountGroupType;
    const matchedHoldings =
      groupType === "BROKER"
        ? assetRows.filter(
            (h) =>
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

export async function createAccount(data: CreateAccountInput) {
  await ensureDbReady();
  const id = `acc-${crypto.randomUUID().slice(0, 8)}`;
  const nowIso = new Date().toISOString();
  const groupType = data.groupType ?? inferGroupType(data.type);

  if (data.isDefault) {
    await db.update(accounts).set({ isDefault: false });
  }

  const resolvedSlug =
    data.bankSlug?.trim().toLowerCase() ||
    resolveIndianBank(null, data.institution)?.slug ||
    null;

  await db.insert(accounts).values({
    id,
    name: data.name,
    type: data.type,
    groupType,
    institution: data.institution,
    bankSlug: resolvedSlug,
    accountMask: data.accountMask ?? null,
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
    .where(eq(accounts.id, id))
    .limit(1);
  return created;
}

export async function updateAccount(id: string, patch: UpdateAccountInput) {
  await ensureDbReady();
  const [existing] = await db
    .select()
    .from(accounts)
    .where(eq(accounts.id, id))
    .limit(1);

  if (!existing) {
    throw new AccountServiceError("Account not found", 404);
  }

  if (patch.isDefault === true) {
    await db.update(accounts).set({ isDefault: false });
  }

  const nextType = patch.type ?? (existing.type as AccountType);
  const nextGroup = patch.groupType ?? (patch.type ? inferGroupType(nextType) : existing.groupType);
  const nextInstitution = patch.institution ?? existing.institution;
  const nextBankSlug =
    patch.bankSlug !== undefined
      ? patch.bankSlug
      : patch.institution !== undefined
        ? (resolveIndianBank(null, nextInstitution)?.slug ?? null)
        : existing.bankSlug;

  await db
    .update(accounts)
    .set({
      name: patch.name ?? existing.name,
      type: nextType,
      groupType: nextGroup,
      institution: nextInstitution,
      bankSlug: nextBankSlug,
      accountMask:
        patch.accountMask !== undefined ? patch.accountMask : existing.accountMask,
      isDefault: patch.isDefault !== undefined ? patch.isDefault : existing.isDefault,
      isEmergency:
        patch.isEmergency !== undefined ? patch.isEmergency : existing.isEmergency,
      accentColor: patch.accentColor ?? existing.accentColor,
      balance: patch.balance ?? existing.balance,
      currency: patch.currency ?? existing.currency,
    })
    .where(eq(accounts.id, id));

  const [updated] = await db
    .select()
    .from(accounts)
    .where(eq(accounts.id, id))
    .limit(1);
  return updated;
}

export async function deleteAccount(id: string) {
  await ensureDbReady();
  const all = await db.select({ id: accounts.id }).from(accounts);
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
  await db.delete(accounts).where(eq(accounts.id, id));
  return { deletedId: id };
}

export async function getAccountDetail(
  id: string
): Promise<AccountDetailPayload | null> {
  await ensureDbReady();

  const [row] = await db.select().from(accounts).where(eq(accounts.id, id)).limit(1);
  if (!row) return null;

  const groupType = (row.groupType ||
    inferGroupType(row.type as AccountType)) as AccountGroupType;

  const [txRows, assetRows] = await Promise.all([
    db
      .select()
      .from(transactions)
      .where(eq(transactions.accountId, id))
      .orderBy(desc(transactions.date), desc(transactions.createdAt)),
    db.select().from(assets),
  ]);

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
      description: t.description,
      amount: t.amount,
      date: t.date,
      notes: t.notes,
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
