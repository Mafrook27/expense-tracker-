import { and, desc, eq, like, sql } from "drizzle-orm";
import { db, ensureDbReady } from "@/shared/db/client";
import { accounts } from "@/shared/db/tables/accounts";
import { transactions } from "@/shared/db/tables/transactions";
import type { TransactionType } from "@/shared/lib/format";
import {
  decryptField,
  decryptRequiredField,
  encryptField,
  encryptRequiredField,
} from "@/shared/security/crypto";
import {
  accountBalanceDelta,
  type CreateTransactionInput,
  type UpdateTransactionInput,
} from "./schemas";
import type {
  LedgerFilters,
  LedgerTransaction,
  ListTransactionsResult,
} from "./types";

export class TransactionServiceError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
  }
}

function decryptTxRow(userId: string, row: typeof transactions.$inferSelect) {
  return {
    ...row,
    description: decryptRequiredField(
      row.description,
      `${userId}:transactions:description`
    ),
    tags: decryptRequiredField(row.tags ?? "", `${userId}:transactions:tags`),
    notes: decryptField(row.notes, `${userId}:transactions:notes`),
  };
}

export async function listTransactions(
  userId: string,
  filters: LedgerFilters = {}
): Promise<ListTransactionsResult> {
  await ensureDbReady();

  const conditions = [eq(transactions.userId, userId)];
  if (filters.type && filters.type !== "ALL") {
    conditions.push(eq(transactions.type, filters.type));
  }
  if (filters.category && filters.category !== "ALL") {
    conditions.push(eq(transactions.category, filters.category));
  }
  if (filters.accountId && filters.accountId !== "ALL") {
    conditions.push(eq(transactions.accountId, filters.accountId));
  }
  if (filters.month && filters.month !== "ALL") {
    conditions.push(like(transactions.date, `${filters.month}%`));
  }

  const [accountRows, rows] = await Promise.all([
    db.select().from(accounts).where(eq(accounts.userId, userId)),
    db
      .select()
      .from(transactions)
      .where(and(...conditions))
      .orderBy(desc(transactions.date), desc(transactions.createdAt)),
  ]);

  const accountMap = new Map(
    accountRows.map((a) => [
      a.id,
      {
        ...a,
        name: decryptRequiredField(a.name, `${userId}:accounts:name`),
      },
    ])
  );

  const decryptedRows = rows.map((row) => decryptTxRow(userId, row));
  const q = filters.q?.trim().toLowerCase();
  const filteredRows = q
    ? decryptedRows.filter(
        (r) =>
          r.description.toLowerCase().includes(q) ||
          r.category.toLowerCase().includes(q) ||
          (r.notes ?? "").toLowerCase().includes(q) ||
          r.tags.toLowerCase().includes(q)
      )
    : decryptedRows;

  let inflow = 0;
  let outflow = 0;
  let invested = 0;

  const enriched: LedgerTransaction[] = filteredRows.map((row) => {
    if (row.type === "INCOME") inflow += row.amount;
    else if (row.type === "EXPENSE") outflow += row.amount;
    else if (row.type === "INVESTMENT") invested += row.amount;

    return {
      id: row.id,
      accountId: row.accountId,
      accountName: accountMap.get(row.accountId)?.name ?? "Account",
      type: row.type as TransactionType,
      category: row.category,
      description: row.description,
      amount: row.amount,
      currency: row.currency,
      date: row.date,
      isRecurring: row.isRecurring,
      tags: row.tags,
      notes: row.notes,
    };
  });

  return {
    transactions: enriched,
    accounts: Array.from(accountMap.values()).map((a) => ({
      id: a.id,
      name: a.name,
      type: a.type,
      balance: a.balance,
      currency: a.currency,
    })),
    summary: {
      count: enriched.length,
      inflow,
      outflow,
      invested,
      net: inflow - outflow,
    },
  };
}

export async function createTransaction(
  userId: string,
  data: CreateTransactionInput
) {
  await ensureDbReady();

  const [existingAccount] = await db
    .select()
    .from(accounts)
    .where(and(eq(accounts.id, data.accountId), eq(accounts.userId, userId)))
    .limit(1);

  if (!existingAccount) {
    throw new TransactionServiceError("Selected account not found", 404);
  }

  const id = `tx-${crypto.randomUUID().slice(0, 8)}`;
  const nowIso = new Date().toISOString();
  const delta = accountBalanceDelta(data.type, data.amount);

  await db.transaction(async (tx) => {
    await tx.insert(transactions).values({
      id,
      userId,
      accountId: data.accountId,
      type: data.type,
      category: data.category,
      description: encryptRequiredField(
        data.description,
        `${userId}:transactions:description`
      ),
      amount: data.amount,
      currency: data.currency,
      date: data.date,
      isRecurring: data.isRecurring,
      tags: encryptRequiredField(data.tags ?? "", `${userId}:transactions:tags`),
      notes: encryptField(data.notes ?? null, `${userId}:transactions:notes`),
      createdAt: nowIso,
    });

    if (delta !== 0) {
      await tx
        .update(accounts)
        .set({ balance: sql`${accounts.balance} + ${delta}` })
        .where(and(eq(accounts.id, data.accountId), eq(accounts.userId, userId)));
    }
  });

  const [created] = await db
    .select()
    .from(transactions)
    .where(and(eq(transactions.id, id), eq(transactions.userId, userId)))
    .limit(1);

  return decryptTxRow(userId, created);
}

export async function updateTransaction(
  userId: string,
  id: string,
  patch: UpdateTransactionInput
) {
  await ensureDbReady();

  const [existing] = await db
    .select()
    .from(transactions)
    .where(and(eq(transactions.id, id), eq(transactions.userId, userId)))
    .limit(1);

  if (!existing) {
    throw new TransactionServiceError("Transaction not found", 404);
  }

  const nextType = patch.type ?? existing.type;
  const nextAmount = patch.amount ?? existing.amount;
  const nextAccountId = patch.accountId ?? existing.accountId;

  if (nextAccountId !== existing.accountId) {
    const [targetAccount] = await db
      .select()
      .from(accounts)
      .where(and(eq(accounts.id, nextAccountId), eq(accounts.userId, userId)))
      .limit(1);
    if (!targetAccount) {
      throw new TransactionServiceError("Target account not found", 404);
    }
  }

  const oldDelta = accountBalanceDelta(existing.type, existing.amount);
  const newDelta = accountBalanceDelta(nextType, nextAmount);

  await db.transaction(async (tx) => {
    if (oldDelta !== 0) {
      await tx
        .update(accounts)
        .set({ balance: sql`${accounts.balance} - ${oldDelta}` })
        .where(
          and(eq(accounts.id, existing.accountId), eq(accounts.userId, userId))
        );
    }
    if (newDelta !== 0) {
      await tx
        .update(accounts)
        .set({ balance: sql`${accounts.balance} + ${newDelta}` })
        .where(and(eq(accounts.id, nextAccountId), eq(accounts.userId, userId)));
    }

    await tx
      .update(transactions)
      .set({
        accountId: nextAccountId,
        type: nextType,
        category: patch.category ?? existing.category,
        description:
          patch.description !== undefined
            ? encryptRequiredField(
                patch.description,
                `${userId}:transactions:description`
              )
            : existing.description,
        amount: nextAmount,
        currency: patch.currency ?? existing.currency,
        date: patch.date ?? existing.date,
        isRecurring:
          patch.isRecurring !== undefined ? patch.isRecurring : existing.isRecurring,
        tags:
          patch.tags !== undefined
            ? encryptRequiredField(patch.tags, `${userId}:transactions:tags`)
            : existing.tags,
        notes:
          patch.notes !== undefined
            ? encryptField(patch.notes, `${userId}:transactions:notes`)
            : existing.notes,
      })
      .where(and(eq(transactions.id, id), eq(transactions.userId, userId)));
  });

  const [updated] = await db
    .select()
    .from(transactions)
    .where(and(eq(transactions.id, id), eq(transactions.userId, userId)))
    .limit(1);

  return decryptTxRow(userId, updated);
}

export async function deleteTransaction(userId: string, id: string) {
  await ensureDbReady();

  const [existing] = await db
    .select()
    .from(transactions)
    .where(and(eq(transactions.id, id), eq(transactions.userId, userId)))
    .limit(1);

  if (!existing) {
    throw new TransactionServiceError("Transaction not found", 404);
  }

  const oldDelta = accountBalanceDelta(existing.type, existing.amount);

  await db.transaction(async (tx) => {
    if (oldDelta !== 0) {
      await tx
        .update(accounts)
        .set({ balance: sql`${accounts.balance} - ${oldDelta}` })
        .where(
          and(eq(accounts.id, existing.accountId), eq(accounts.userId, userId))
        );
    }
    await tx
      .delete(transactions)
      .where(and(eq(transactions.id, id), eq(transactions.userId, userId)));
  });

  return { deletedId: id };
}
