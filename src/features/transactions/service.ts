import { and, desc, eq, like, or, sql } from "drizzle-orm";
import { db, ensureDbReady } from "@/shared/db/client";
import { accounts } from "@/shared/db/tables/accounts";
import { transactions } from "@/shared/db/tables/transactions";
import type { TransactionType } from "@/shared/lib/format";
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

export async function listTransactions(
  filters: LedgerFilters = {}
): Promise<ListTransactionsResult> {
  await ensureDbReady();

  const conditions = [];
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
  const q = filters.q?.trim();
  if (q) {
    const pattern = `%${q}%`;
    conditions.push(
      or(
        like(transactions.description, pattern),
        like(transactions.category, pattern),
        like(transactions.notes, pattern)
      )
    );
  }

  const [accountRows, rows] = await Promise.all([
    db.select().from(accounts),
    conditions.length > 0
      ? db
          .select()
          .from(transactions)
          .where(and(...conditions))
          .orderBy(desc(transactions.date), desc(transactions.createdAt))
      : db
          .select()
          .from(transactions)
          .orderBy(desc(transactions.date), desc(transactions.createdAt)),
  ]);

  const accountMap = new Map(accountRows.map((a) => [a.id, a]));

  let inflow = 0;
  let outflow = 0;
  let invested = 0;

  const enriched: LedgerTransaction[] = rows.map((row) => {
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
      notes: row.notes,
    };
  });

  return {
    transactions: enriched,
    accounts: accountRows.map((a) => ({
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

export async function createTransaction(data: CreateTransactionInput) {
  await ensureDbReady();

  const [existingAccount] = await db
    .select()
    .from(accounts)
    .where(eq(accounts.id, data.accountId))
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
      accountId: data.accountId,
      type: data.type,
      category: data.category,
      description: data.description,
      amount: data.amount,
      currency: data.currency,
      date: data.date,
      isRecurring: data.isRecurring,
      tags: data.tags ?? "",
      notes: data.notes ?? null,
      createdAt: nowIso,
    });

    if (delta !== 0) {
      await tx
        .update(accounts)
        .set({ balance: sql`${accounts.balance} + ${delta}` })
        .where(eq(accounts.id, data.accountId));
    }
  });

  const [created] = await db
    .select()
    .from(transactions)
    .where(eq(transactions.id, id))
    .limit(1);

  return created;
}

export async function updateTransaction(id: string, patch: UpdateTransactionInput) {
  await ensureDbReady();

  const [existing] = await db
    .select()
    .from(transactions)
    .where(eq(transactions.id, id))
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
      .where(eq(accounts.id, nextAccountId))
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
        .where(eq(accounts.id, existing.accountId));
    }
    if (newDelta !== 0) {
      await tx
        .update(accounts)
        .set({ balance: sql`${accounts.balance} + ${newDelta}` })
        .where(eq(accounts.id, nextAccountId));
    }

    await tx
      .update(transactions)
      .set({
        accountId: nextAccountId,
        type: nextType,
        category: patch.category ?? existing.category,
        description: patch.description ?? existing.description,
        amount: nextAmount,
        currency: patch.currency ?? existing.currency,
        date: patch.date ?? existing.date,
        isRecurring:
          patch.isRecurring !== undefined ? patch.isRecurring : existing.isRecurring,
        notes: patch.notes !== undefined ? patch.notes : existing.notes,
      })
      .where(eq(transactions.id, id));
  });

  const [updated] = await db
    .select()
    .from(transactions)
    .where(eq(transactions.id, id))
    .limit(1);

  return updated;
}

export async function deleteTransaction(id: string) {
  await ensureDbReady();

  const [existing] = await db
    .select()
    .from(transactions)
    .where(eq(transactions.id, id))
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
        .where(eq(accounts.id, existing.accountId));
    }
    await tx.delete(transactions).where(eq(transactions.id, id));
  });

  return { deletedId: id };
}
