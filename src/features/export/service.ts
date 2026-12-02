import { desc } from "drizzle-orm";
import { db, ensureDbReady } from "@/shared/db/client";
import { accounts } from "@/shared/db/tables/accounts";
import { assets } from "@/shared/db/tables/assets";
import { liabilities } from "@/shared/db/tables/liabilities";
import { snapshots } from "@/shared/db/tables/snapshots";
import { transactions } from "@/shared/db/tables/transactions";

function csvEscape(value: string | number | boolean | null | undefined): string {
  const s = value === null || value === undefined ? "" : String(value);
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replaceAll('"', '""')}"`;
  }
  return s;
}

export async function exportTransactionsCsv(): Promise<string> {
  await ensureDbReady();
  const [accountRows, txRows] = await Promise.all([
    db.select().from(accounts),
    db
      .select()
      .from(transactions)
      .orderBy(desc(transactions.date), desc(transactions.createdAt)),
  ]);
  const accountMap = new Map(accountRows.map((a) => [a.id, a.name]));

  const header = [
    "Date",
    "Type",
    "Category",
    "Description",
    "Amount",
    "Currency",
    "Account",
    "Recurring",
    "Notes",
  ].join(",");

  const lines = txRows.map((tx) =>
    [
      csvEscape(tx.date),
      csvEscape(tx.type),
      csvEscape(tx.category),
      csvEscape(tx.description),
      csvEscape(tx.amount),
      csvEscape(tx.currency),
      csvEscape(accountMap.get(tx.accountId) ?? tx.accountId),
      csvEscape(tx.isRecurring),
      csvEscape(tx.notes),
    ].join(",")
  );

  return [header, ...lines].join("\n");
}

export async function exportFullBackupJson(): Promise<string> {
  await ensureDbReady();
  const [accountRows, txRows, assetRows, liabilityRows, snapshotRows] = await Promise.all([
    db.select().from(accounts),
    db
      .select()
      .from(transactions)
      .orderBy(desc(transactions.date), desc(transactions.createdAt)),
    db.select().from(assets),
    db.select().from(liabilities),
    db.select().from(snapshots),
  ]);

  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      accounts: accountRows,
      transactions: txRows,
      assets: assetRows,
      liabilities: liabilityRows,
      snapshots: snapshotRows,
    },
    null,
    2
  );
}
