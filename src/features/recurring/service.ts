import { asc, eq } from "drizzle-orm";
import { db, ensureDbReady } from "@/shared/db/client";
import { accounts } from "@/shared/db/tables/accounts";
import { recurringRules } from "@/shared/db/tables/recurring-rules";
import type { TransactionType } from "@/shared/lib/format";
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

export async function listRecurringRules(): Promise<RecurringPayload> {
  await ensureDbReady();

  const currentMonth = new Date().toISOString().slice(0, 7);

  const [ruleRows, accountRows] = await Promise.all([
    db.select().from(recurringRules).orderBy(asc(recurringRules.dayOfMonth)),
    db.select().from(accounts).orderBy(asc(accounts.name)),
  ]);

  const accountMap = new Map(accountRows.map((a) => [a.id, a.name]));

  const rules: RecurringRuleItem[] = ruleRows.map((r) => ({
    id: r.id,
    accountId: r.accountId,
    accountName: accountMap.get(r.accountId) ?? "Account",
    type: r.type as TransactionType,
    category: r.category,
    description: r.description,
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

export async function createRecurringRule(data: CreateRecurringInput) {
  await ensureDbReady();

  const [acc] = await db
    .select({ id: accounts.id })
    .from(accounts)
    .where(eq(accounts.id, data.accountId))
    .limit(1);

  if (!acc) {
    throw new RecurringServiceError("Selected account not found", 404);
  }

  const id = `rec-${crypto.randomUUID().slice(0, 8)}`;
  const nowIso = new Date().toISOString();

  await db.insert(recurringRules).values({
    id,
    accountId: data.accountId,
    type: data.type,
    category: data.category,
    description: data.description,
    amount: data.amount,
    dayOfMonth: data.dayOfMonth,
    active: data.active,
    lastPostedMonth: null,
    createdAt: nowIso,
  });

  const [created] = await db
    .select()
    .from(recurringRules)
    .where(eq(recurringRules.id, id))
    .limit(1);

  return created;
}

export async function updateRecurringRule(id: string, patch: UpdateRecurringInput) {
  await ensureDbReady();

  const [existing] = await db
    .select()
    .from(recurringRules)
    .where(eq(recurringRules.id, id))
    .limit(1);

  if (!existing) {
    throw new RecurringServiceError("Recurring rule not found", 404);
  }

  await db
    .update(recurringRules)
    .set({
      ...(patch.accountId !== undefined ? { accountId: patch.accountId } : {}),
      ...(patch.type !== undefined ? { type: patch.type } : {}),
      ...(patch.category !== undefined ? { category: patch.category } : {}),
      ...(patch.description !== undefined ? { description: patch.description } : {}),
      ...(patch.amount !== undefined ? { amount: patch.amount } : {}),
      ...(patch.dayOfMonth !== undefined ? { dayOfMonth: patch.dayOfMonth } : {}),
      ...(patch.active !== undefined ? { active: patch.active } : {}),
    })
    .where(eq(recurringRules.id, id));

  const [updated] = await db
    .select()
    .from(recurringRules)
    .where(eq(recurringRules.id, id))
    .limit(1);

  return updated;
}

export async function deleteRecurringRule(id: string) {
  await ensureDbReady();
  const [existing] = await db
    .select()
    .from(recurringRules)
    .where(eq(recurringRules.id, id))
    .limit(1);

  if (!existing) {
    throw new RecurringServiceError("Recurring rule not found", 404);
  }

  await db.delete(recurringRules).where(eq(recurringRules.id, id));
}

export async function postRecurringRuleForMonth(id: string) {
  await ensureDbReady();

  const [rule] = await db
    .select()
    .from(recurringRules)
    .where(eq(recurringRules.id, id))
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

  const createdTx = await createTransaction({
    accountId: rule.accountId,
    type: rule.type as TransactionType,
    category: rule.category,
    description: rule.description,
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
    .where(eq(recurringRules.id, id));

  return { transaction: createdTx, month: currentMonth };
}
