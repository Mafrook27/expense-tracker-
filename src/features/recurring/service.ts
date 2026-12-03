import { and, asc, eq } from "drizzle-orm";
import { db, ensureDbReady } from "@/shared/db/client";
import { accounts } from "@/shared/db/tables/accounts";
import { recurringRules } from "@/shared/db/tables/recurring-rules";
import type { TransactionType } from "@/shared/lib/format";
import { decryptRequiredField, encryptRequiredField } from "@/shared/security/crypto";
import { createTransaction } from "@/features/transactions/service";
import type { CreateRecurringInput, UpdateRecurringInput } from "./schemas";
import type { RecurringPayload, RecurringRuleItem } from "./types";

export class RecurringServiceError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export async function listRecurringRules(
  userId: string
): Promise<RecurringPayload> {
  await ensureDbReady();

  const currentMonth = new Date().toISOString().slice(0, 7);

  const [ruleRows, rawAccounts] = await Promise.all([
    db
      .select()
      .from(recurringRules)
      .where(eq(recurringRules.userId, userId))
      .orderBy(asc(recurringRules.dayOfMonth)),
    db.select().from(accounts).where(eq(accounts.userId, userId)),
  ]);

  const accountRows = rawAccounts
    .map((a) => ({
      ...a,
      name: decryptRequiredField(a.name, `${userId}:accounts:name`),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const accountMap = new Map(accountRows.map((a) => [a.id, a.name]));

  const rules: RecurringRuleItem[] = ruleRows.map((r) => ({
    id: r.id,
    accountId: r.accountId,
    accountName: accountMap.get(r.accountId) ?? "Account",
    type: r.type as TransactionType,
    category: r.category,
    description: decryptRequiredField(
      r.description,
      `${userId}:recurring_rules:description`
    ),
    amount: r.amount,
    dayOfMonth: r.dayOfMonth,
    active: r.active,
    lastPostedMonth: r.lastPostedMonth,
    isPostedThisMonth: r.lastPostedMonth === currentMonth,
  }));

  const activeList = rules.filter((r) => r.active);
  const monthlyBills = activeList
    .filter((r) => r.type === "EXPENSE")
    .reduce((s, r) => s + r.amount, 0);
  const monthlyIncome = activeList
    .filter((r) => r.type === "INCOME")
    .reduce((s, r) => s + r.amount, 0);
  const monthlyInvestments = activeList
    .filter((r) => r.type === "INVESTMENT")
    .reduce((s, r) => s + r.amount, 0);
  const pendingCount = activeList.filter((r) => !r.isPostedThisMonth).length;

  return {
    currentMonth,
    rules,
    accounts: accountRows.map((a) => ({
      id: a.id,
      name: a.name,
      type: a.type,
      balance: a.balance,
      currency: a.currency,
    })),
    summary: {
      totalRules: rules.length,
      activeRules: activeList.length,
      monthlyBills,
      monthlyIncome,
      monthlyInvestments,
      pendingCount,
    },
  };
}

export async function createRecurringRule(
  userId: string,
  data: CreateRecurringInput
) {
  await ensureDbReady();

  const [acc] = await db
    .select({ id: accounts.id })
    .from(accounts)
    .where(and(eq(accounts.id, data.accountId), eq(accounts.userId, userId)))
    .limit(1);

  if (!acc) {
    throw new RecurringServiceError("Selected account not found", 404);
  }

  const id = `rec-${crypto.randomUUID().slice(0, 8)}`;
  const nowIso = new Date().toISOString();

  await db.insert(recurringRules).values({
    id,
    userId,
    accountId: data.accountId,
    type: data.type,
    category: data.category,
    description: encryptRequiredField(
      data.description,
      `${userId}:recurring_rules:description`
    ),
    amount: data.amount,
    dayOfMonth: data.dayOfMonth,
    active: data.active,
    lastPostedMonth: null,
    createdAt: nowIso,
  });

  const [created] = await db
    .select()
    .from(recurringRules)
    .where(and(eq(recurringRules.id, id), eq(recurringRules.userId, userId)))
    .limit(1);

  return {
    ...created,
    description: decryptRequiredField(
      created.description,
      `${userId}:recurring_rules:description`
    ),
  };
}

export async function updateRecurringRule(
  userId: string,
  id: string,
  patch: UpdateRecurringInput
) {
  await ensureDbReady();

  const [existing] = await db
    .select()
    .from(recurringRules)
    .where(and(eq(recurringRules.id, id), eq(recurringRules.userId, userId)))
    .limit(1);

  if (!existing) {
    throw new RecurringServiceError("Recurring rule not found", 404);
  }

  if (patch.accountId !== undefined) {
    const [acc] = await db
      .select({ id: accounts.id })
      .from(accounts)
      .where(and(eq(accounts.id, patch.accountId), eq(accounts.userId, userId)))
      .limit(1);
    if (!acc) {
      throw new RecurringServiceError("Selected account not found", 404);
    }
  }

  await db
    .update(recurringRules)
    .set({
      ...(patch.accountId !== undefined ? { accountId: patch.accountId } : {}),
      ...(patch.type !== undefined ? { type: patch.type } : {}),
      ...(patch.category !== undefined ? { category: patch.category } : {}),
      ...(patch.description !== undefined
        ? {
            description: encryptRequiredField(
              patch.description,
              `${userId}:recurring_rules:description`
            ),
          }
        : {}),
      ...(patch.amount !== undefined ? { amount: patch.amount } : {}),
      ...(patch.dayOfMonth !== undefined ? { dayOfMonth: patch.dayOfMonth } : {}),
      ...(patch.active !== undefined ? { active: patch.active } : {}),
    })
    .where(and(eq(recurringRules.id, id), eq(recurringRules.userId, userId)));

  const [updated] = await db
    .select()
    .from(recurringRules)
    .where(and(eq(recurringRules.id, id), eq(recurringRules.userId, userId)))
    .limit(1);

  return {
    ...updated,
    description: decryptRequiredField(
      updated.description,
      `${userId}:recurring_rules:description`
    ),
  };
}

export async function deleteRecurringRule(userId: string, id: string) {
  await ensureDbReady();
  const [existing] = await db
    .select()
    .from(recurringRules)
    .where(and(eq(recurringRules.id, id), eq(recurringRules.userId, userId)))
    .limit(1);

  if (!existing) {
    throw new RecurringServiceError("Recurring rule not found", 404);
  }

  await db
    .delete(recurringRules)
    .where(and(eq(recurringRules.id, id), eq(recurringRules.userId, userId)));
}

export async function postRecurringRuleForMonth(userId: string, id: string) {
  await ensureDbReady();

  const [rule] = await db
    .select()
    .from(recurringRules)
    .where(and(eq(recurringRules.id, id), eq(recurringRules.userId, userId)))
    .limit(1);

  if (!rule) {
    throw new RecurringServiceError("Recurring rule not found", 404);
  }

  const currentMonth = new Date().toISOString().slice(0, 7);
  if (rule.lastPostedMonth === currentMonth) {
    throw new RecurringServiceError(
      `Already posted for ${currentMonth}`,
      409
    );
  }

  const paddedDay = String(Math.min(28, Math.max(1, rule.dayOfMonth))).padStart(
    2,
    "0"
  );
  const postDate = `${currentMonth}-${paddedDay}`;
  const description = decryptRequiredField(
    rule.description,
    `${userId}:recurring_rules:description`
  );

  const createdTx = await createTransaction(userId, {
    accountId: rule.accountId,
    type: rule.type as TransactionType,
    category: rule.category,
    description,
    amount: rule.amount,
    currency: "INR",
    date: postDate,
    isRecurring: true,
    tags: "recurring",
    notes: "Posted from Recurring template",
  });

  await db
    .update(recurringRules)
    .set({ lastPostedMonth: currentMonth })
    .where(and(eq(recurringRules.id, id), eq(recurringRules.userId, userId)));

  return { transaction: createdTx, month: currentMonth };
}
