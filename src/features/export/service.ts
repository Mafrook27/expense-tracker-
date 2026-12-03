import { desc, eq } from "drizzle-orm";
import { db, ensureDbReady } from "@/shared/db/client";
import { accounts } from "@/shared/db/tables/accounts";
import { assets } from "@/shared/db/tables/assets";
import { budgets } from "@/shared/db/tables/budgets";
import { goals } from "@/shared/db/tables/goals";
import { liabilities } from "@/shared/db/tables/liabilities";
import { recurringRules } from "@/shared/db/tables/recurring-rules";
import { snapshots } from "@/shared/db/tables/snapshots";
import { transactions } from "@/shared/db/tables/transactions";
import { decryptField, decryptRequiredField } from "@/shared/security/crypto";

function csvEscape(value: string | number | boolean | null | undefined): string {
  const s = value === null || value === undefined ? "" : String(value);
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replaceAll('"', '""')}"`;
  }
  return s;
}

export async function exportTransactionsCsv(userId: string): Promise<string> {
  await ensureDbReady();
  const [accountRows, txRows] = await Promise.all([
    db.select().from(accounts).where(eq(accounts.userId, userId)),
    db
      .select()
      .from(transactions)
      .where(eq(transactions.userId, userId))
      .orderBy(desc(transactions.date), desc(transactions.createdAt)),
  ]);
  const accountMap = new Map(
    accountRows.map((a) => [
      a.id,
      decryptRequiredField(a.name, `${userId}:accounts:name`),
    ])
  );

  const header = [
    "Date",
    "Type",
    "Category",
    "Description",
    "Amount",
    "Currency",
    "Account",
    "Recurring",
    "Tags",
    "Notes",
  ].join(",");

  const lines = txRows.map((tx) =>
    [
      csvEscape(tx.date),
      csvEscape(tx.type),
      csvEscape(tx.category),
      csvEscape(
        decryptRequiredField(tx.description, `${userId}:transactions:description`)
      ),
      csvEscape(tx.amount),
      csvEscape(tx.currency),
      csvEscape(accountMap.get(tx.accountId) ?? tx.accountId),
      csvEscape(tx.isRecurring),
      csvEscape(decryptRequiredField(tx.tags ?? "", `${userId}:transactions:tags`)),
      csvEscape(decryptField(tx.notes, `${userId}:transactions:notes`)),
    ].join(",")
  );

  return [header, ...lines].join("\n");
}

export async function exportFullBackupJson(userId: string): Promise<string> {
  await ensureDbReady();
  const [
    accountRows,
    txRows,
    assetRows,
    liabilityRows,
    snapshotRows,
    budgetRows,
    recurringRows,
    goalRows,
  ] = await Promise.all([
    db.select().from(accounts).where(eq(accounts.userId, userId)),
    db
      .select()
      .from(transactions)
      .where(eq(transactions.userId, userId))
      .orderBy(desc(transactions.date), desc(transactions.createdAt)),
    db.select().from(assets).where(eq(assets.userId, userId)),
    db.select().from(liabilities).where(eq(liabilities.userId, userId)),
    db.select().from(snapshots).where(eq(snapshots.userId, userId)),
    db.select().from(budgets).where(eq(budgets.userId, userId)),
    db.select().from(recurringRules).where(eq(recurringRules.userId, userId)),
    db.select().from(goals).where(eq(goals.userId, userId)),
  ]);

  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      accounts: accountRows.map((a) => ({
        ...a,
        name: decryptRequiredField(a.name, `${userId}:accounts:name`),
        institution: decryptRequiredField(
          a.institution,
          `${userId}:accounts:institution`
        ),
        accountMask: decryptField(a.accountMask, `${userId}:accounts:accountMask`),
      })),
      transactions: txRows.map((tx) => ({
        ...tx,
        description: decryptRequiredField(
          tx.description,
          `${userId}:transactions:description`
        ),
        tags: decryptRequiredField(tx.tags ?? "", `${userId}:transactions:tags`),
        notes: decryptField(tx.notes, `${userId}:transactions:notes`),
      })),
      assets: assetRows.map((a) => ({
        ...a,
        name: decryptRequiredField(a.name, `${userId}:assets:name`),
        institution: decryptField(a.institution, `${userId}:assets:institution`),
        tags: decryptRequiredField(a.tags ?? "", `${userId}:assets:tags`),
      })),
      liabilities: liabilityRows.map((l) => ({
        ...l,
        name: decryptRequiredField(l.name, `${userId}:liabilities:name`),
      })),
      snapshots: snapshotRows.map((s) => ({
        ...s,
        label: decryptField(s.label, `${userId}:snapshots:label`),
      })),
      budgets: budgetRows,
      recurringRules: recurringRows.map((r) => ({
        ...r,
        description: decryptRequiredField(
          r.description,
          `${userId}:recurring_rules:description`
        ),
      })),
      goals: goalRows.map((g) => ({
        ...g,
        name: decryptRequiredField(g.name, `${userId}:goals:name`),
        notes: decryptField(g.notes, `${userId}:goals:notes`),
      })),
    },
    null,
    2
  );
}
