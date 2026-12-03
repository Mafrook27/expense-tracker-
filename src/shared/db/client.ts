import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";
import { seedDatabaseIfEmpty } from "./seed";

function cleanEnv(value: string | undefined): string {
  const trimmed = (value ?? "").trim();
  if (!trimmed || trimmed === "[SENSITIVE]") return "";
  return trimmed;
}

function isValidDbUrl(value: string): boolean {
  return /^(file:|libsql:|https?:|wss?:)/i.test(value);
}

const tursoUrl = cleanEnv(process.env.TURSO_DATABASE_URL);
const envDbUrl = cleanEnv(process.env.DATABASE_URL);
const defaultLocalUrl =
  process.env.VERCEL && process.platform !== "win32"
    ? "file:/tmp/outlay.db"
    : "file:./data/outlay.db";

const databaseUrl = isValidDbUrl(tursoUrl)
  ? tursoUrl
  : isValidDbUrl(envDbUrl)
    ? envDbUrl
    : defaultLocalUrl;

const databaseAuthToken =
  cleanEnv(process.env.TURSO_AUTH_TOKEN) ||
  cleanEnv(process.env.DATABASE_AUTH_TOKEN) ||
  undefined;

if (databaseUrl.startsWith("file:")) {
  const filePart = databaseUrl.slice("file:".length);
  const fullPath = filePart.startsWith("/")
    ? filePart
    : resolve(/*turbopackIgnore: true*/ process.cwd(), filePart);
  mkdirSync(dirname(fullPath), { recursive: true });
}

const client = createClient({
  url: databaseUrl,
  authToken: databaseAuthToken,
});

export const db = drizzle(client, { schema });

let initPromise: Promise<void> | null = null;

async function ensureColumns(
  table: string,
  requiredColumns: { name: string; alterSql: string }[]
) {
  const info = await client.execute(`PRAGMA table_info(${table})`);
  const existing = new Set(
    info.rows.map((r) => String((r as Record<string, unknown>).name ?? ""))
  );
  for (const col of requiredColumns) {
    if (!existing.has(col.name)) {
      await client.execute(col.alterSql);
    }
  }
}

async function bootstrapSchemaAndSeed() {
  await client.executeMultiple(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      group_type TEXT NOT NULL DEFAULT 'BANK',
      institution TEXT NOT NULL,
      bank_slug TEXT,
      account_mask TEXT,
      is_default INTEGER NOT NULL DEFAULT 0,
      is_emergency INTEGER NOT NULL DEFAULT 0,
      accent_color TEXT NOT NULL DEFAULT '#2563EB',
      balance REAL NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT 'INR',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY NOT NULL,
      account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      type TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'INR',
      date TEXT NOT NULL,
      is_recurring INTEGER NOT NULL DEFAULT 0,
      notes TEXT,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
    CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
    CREATE TABLE IF NOT EXISTS assets (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      sub_type TEXT NOT NULL,
      invested_amount REAL NOT NULL DEFAULT 0,
      current_value REAL NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT 'INR',
      geography TEXT NOT NULL DEFAULT 'India',
      institution TEXT,
      tags TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS liabilities (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      principal_amount REAL NOT NULL DEFAULT 0,
      outstanding_balance REAL NOT NULL DEFAULT 0,
      interest_rate REAL NOT NULL DEFAULT 0,
      emi_amount REAL NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT 'INR',
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS snapshots (
      id TEXT PRIMARY KEY NOT NULL,
      date TEXT NOT NULL,
      label TEXT,
      total_assets REAL NOT NULL,
      total_liabilities REAL NOT NULL,
      net_worth REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'INR',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS financial_profile (
      id TEXT PRIMARY KEY NOT NULL,
      monthly_income REAL NOT NULL DEFAULT 170000,
      monthly_expense REAL NOT NULL DEFAULT 45000,
      term_insurance_cover REAL NOT NULL DEFAULT 0,
      health_insurance_cover REAL NOT NULL DEFAULT 0,
      dependents INTEGER NOT NULL DEFAULT 2,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS allocation_targets (
      category TEXT PRIMARY KEY NOT NULL,
      target_pct REAL NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sip_plans (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'EQUITY',
      allocation_pct REAL NOT NULL DEFAULT 0,
      monthly_amount REAL NOT NULL DEFAULT 0,
      monthly_budget REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS budgets (
      category TEXT PRIMARY KEY NOT NULL,
      monthly_limit REAL NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS recurring_rules (
      id TEXT PRIMARY KEY NOT NULL,
      account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      type TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      amount REAL NOT NULL,
      day_of_month INTEGER NOT NULL DEFAULT 1,
      active INTEGER NOT NULL DEFAULT 1,
      last_posted_month TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS goals (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'GENERAL',
      target_amount REAL NOT NULL DEFAULT 0,
      current_amount REAL NOT NULL DEFAULT 0,
      monthly_contribution REAL NOT NULL DEFAULT 0,
      target_date TEXT NOT NULL,
      notes TEXT,
      created_at TEXT NOT NULL
    );
  `);

  await ensureColumns("accounts", [
    {
      name: "group_type",
      alterSql: "ALTER TABLE accounts ADD COLUMN group_type TEXT NOT NULL DEFAULT 'BANK'",
    },
    {
      name: "account_mask",
      alterSql: "ALTER TABLE accounts ADD COLUMN account_mask TEXT",
    },
    {
      name: "bank_slug",
      alterSql: "ALTER TABLE accounts ADD COLUMN bank_slug TEXT",
    },
    {
      name: "is_default",
      alterSql: "ALTER TABLE accounts ADD COLUMN is_default INTEGER NOT NULL DEFAULT 0",
    },
    {
      name: "is_emergency",
      alterSql: "ALTER TABLE accounts ADD COLUMN is_emergency INTEGER NOT NULL DEFAULT 0",
    },
    {
      name: "accent_color",
      alterSql:
        "ALTER TABLE accounts ADD COLUMN accent_color TEXT NOT NULL DEFAULT '#2563EB'",
    },
  ]);

  await ensureColumns("assets", [
    {
      name: "tags",
      alterSql: "ALTER TABLE assets ADD COLUMN tags TEXT NOT NULL DEFAULT ''",
    },
    {
      name: "account_id",
      alterSql: "ALTER TABLE assets ADD COLUMN account_id TEXT",
    },
  ]);

  await ensureColumns("transactions", [
    {
      name: "tags",
      alterSql: "ALTER TABLE transactions ADD COLUMN tags TEXT NOT NULL DEFAULT ''",
    },
  ]);

  if (!isProductionApp) {
    await seedDatabaseIfEmpty(db);
  }
}

export const isProductionApp =
  process.env.VERCEL_ENV === "production" ||
  process.env.NEXT_PUBLIC_APP_ENV === "production";

export async function ensureDbReady() {
  if (!initPromise) {
    initPromise = bootstrapSchemaAndSeed().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}
