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

async function hasColumn(table: string, column: string): Promise<boolean> {
  const info = await client.execute(`PRAGMA table_info(${table})`);
  return info.rows.some(
    (r) => String((r as Record<string, unknown>).name ?? "") === column
  );
}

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

async function migrateCompositeTablesIfNeeded() {
  if (!(await hasColumn("budgets", "user_id"))) {
    await client.executeMultiple(`
      CREATE TABLE budgets_v2 (
        user_id TEXT NOT NULL DEFAULT 'usr-demo',
        category TEXT NOT NULL,
        monthly_limit REAL NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (user_id, category)
      );
      INSERT INTO budgets_v2 (user_id, category, monthly_limit, updated_at)
      SELECT 'usr-demo', category, monthly_limit, updated_at FROM budgets;
      DROP TABLE budgets;
      ALTER TABLE budgets_v2 RENAME TO budgets;
    `);
  }

  if (!(await hasColumn("allocation_targets", "user_id"))) {
    await client.executeMultiple(`
      CREATE TABLE allocation_targets_v2 (
        user_id TEXT NOT NULL DEFAULT 'usr-demo',
        category TEXT NOT NULL,
        target_pct REAL NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (user_id, category)
      );
      INSERT INTO allocation_targets_v2 (user_id, category, target_pct, updated_at)
      SELECT 'usr-demo', category, target_pct, updated_at FROM allocation_targets;
      DROP TABLE allocation_targets;
      ALTER TABLE allocation_targets_v2 RENAME TO allocation_targets;
    `);
  }
}

async function bootstrapSchemaAndSeed() {
  await client.executeMultiple(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY NOT NULL,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      avatar_url TEXT,
      password_hash TEXT,
      email_verified INTEGER NOT NULL DEFAULT 0,
      pin_hash TEXT,
      pin_length INTEGER NOT NULL DEFAULT 6,
      pin_failed_attempts INTEGER NOT NULL DEFAULT 0,
      pin_locked_until TEXT,
      pin_idle_minutes INTEGER NOT NULL DEFAULT 15,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS oauth_accounts (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      provider TEXT NOT NULL,
      provider_account_id TEXT NOT NULL,
      email TEXT,
      created_at TEXT NOT NULL,
      UNIQUE(provider, provider_account_id)
    );
    CREATE INDEX IF NOT EXISTS idx_oauth_accounts_user ON oauth_accounts(user_id);
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      user_agent TEXT,
      ip_address TEXT,
      auth_method TEXT NOT NULL DEFAULT 'password',
      pin_verified_at TEXT,
      last_active_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      revoked_at TEXT,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
    CREATE TABLE IF NOT EXISTS auth_rate_limits (
      key TEXT PRIMARY KEY NOT NULL,
      count INTEGER NOT NULL DEFAULT 0,
      reset_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL DEFAULT 'usr-demo',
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
      user_id TEXT NOT NULL DEFAULT 'usr-demo',
      account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      type TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'INR',
      date TEXT NOT NULL,
      is_recurring INTEGER NOT NULL DEFAULT 0,
      tags TEXT NOT NULL DEFAULT '',
      notes TEXT,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
    CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
    CREATE TABLE IF NOT EXISTS assets (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL DEFAULT 'usr-demo',
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      sub_type TEXT NOT NULL,
      invested_amount REAL NOT NULL DEFAULT 0,
      current_value REAL NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT 'INR',
      geography TEXT NOT NULL DEFAULT 'India',
      institution TEXT,
      account_id TEXT,
      tags TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS liabilities (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL DEFAULT 'usr-demo',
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
      user_id TEXT NOT NULL DEFAULT 'usr-demo',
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
      user_id TEXT NOT NULL DEFAULT 'usr-demo',
      monthly_income REAL NOT NULL DEFAULT 170000,
      monthly_expense REAL NOT NULL DEFAULT 45000,
      term_insurance_cover REAL NOT NULL DEFAULT 0,
      health_insurance_cover REAL NOT NULL DEFAULT 0,
      dependents INTEGER NOT NULL DEFAULT 2,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS allocation_targets (
      user_id TEXT NOT NULL DEFAULT 'usr-demo',
      category TEXT NOT NULL,
      target_pct REAL NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (user_id, category)
    );
    CREATE TABLE IF NOT EXISTS sip_plans (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL DEFAULT 'usr-demo',
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'EQUITY',
      allocation_pct REAL NOT NULL DEFAULT 0,
      monthly_amount REAL NOT NULL DEFAULT 0,
      monthly_budget REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS budgets (
      user_id TEXT NOT NULL DEFAULT 'usr-demo',
      category TEXT NOT NULL,
      monthly_limit REAL NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (user_id, category)
    );
    CREATE TABLE IF NOT EXISTS recurring_rules (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL DEFAULT 'usr-demo',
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
      user_id TEXT NOT NULL DEFAULT 'usr-demo',
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'GENERAL',
      target_amount REAL NOT NULL DEFAULT 0,
      current_amount REAL NOT NULL DEFAULT 0,
      monthly_contribution REAL NOT NULL DEFAULT 0,
      target_date TEXT NOT NULL,
      notes TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS estate_accounts (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL,
      institution TEXT NOT NULL,
      account_label TEXT,
      expected_amount REAL NOT NULL DEFAULT 0,
      amount_status TEXT NOT NULL DEFAULT 'APPROX',
      status TEXT NOT NULL DEFAULT 'PENDING',
      notes TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS estate_entries (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL,
      kind TEXT NOT NULL,
      estate_account_id TEXT,
      date TEXT,
      party TEXT,
      holder TEXT,
      amount REAL NOT NULL,
      notes TEXT,
      created_at TEXT NOT NULL
    );
  `);

  await ensureColumns("accounts", [
    {
      name: "user_id",
      alterSql: "ALTER TABLE accounts ADD COLUMN user_id TEXT NOT NULL DEFAULT 'usr-demo'",
    },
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
      name: "user_id",
      alterSql: "ALTER TABLE assets ADD COLUMN user_id TEXT NOT NULL DEFAULT 'usr-demo'",
    },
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
      name: "user_id",
      alterSql: "ALTER TABLE transactions ADD COLUMN user_id TEXT NOT NULL DEFAULT 'usr-demo'",
    },
    {
      name: "tags",
      alterSql: "ALTER TABLE transactions ADD COLUMN tags TEXT NOT NULL DEFAULT ''",
    },
  ]);

  const tenantTables = [
    "liabilities",
    "snapshots",
    "financial_profile",
    "sip_plans",
    "recurring_rules",
    "goals",
  ];
  for (const tbl of tenantTables) {
    await ensureColumns(tbl, [
      {
        name: "user_id",
        alterSql: `ALTER TABLE ${tbl} ADD COLUMN user_id TEXT NOT NULL DEFAULT 'usr-demo'`,
      },
    ]);
  }

  await migrateCompositeTablesIfNeeded();

  await client.executeMultiple(`
    CREATE INDEX IF NOT EXISTS idx_accounts_user_id ON accounts(user_id);
    CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);
    CREATE INDEX IF NOT EXISTS idx_assets_user_id ON assets(user_id);
    CREATE INDEX IF NOT EXISTS idx_liabilities_user_id ON liabilities(user_id);
    CREATE INDEX IF NOT EXISTS idx_snapshots_user_id ON snapshots(user_id);
    CREATE INDEX IF NOT EXISTS idx_financial_profile_user_id ON financial_profile(user_id);
    CREATE INDEX IF NOT EXISTS idx_sip_plans_user_id ON sip_plans(user_id);
    CREATE INDEX IF NOT EXISTS idx_recurring_rules_user_id ON recurring_rules(user_id);
    CREATE INDEX IF NOT EXISTS idx_goals_user_id ON goals(user_id);
    CREATE INDEX IF NOT EXISTS idx_budgets_user_id ON budgets(user_id);
    CREATE INDEX IF NOT EXISTS idx_allocation_targets_user_id ON allocation_targets(user_id);
    CREATE INDEX IF NOT EXISTS idx_estate_accounts_user_id ON estate_accounts(user_id);
    CREATE INDEX IF NOT EXISTS idx_estate_entries_user_id ON estate_entries(user_id);
  `);

  if (!isProductionApp) {
    await seedDatabaseIfEmpty(db);
  }
}

export const isProductionApp =
  process.env.VERCEL_ENV === "production" ||
  process.env.NEXT_PUBLIC_APP_ENV === "production";

export async function ensureDbReady() {
  // A file database on Vercel is temporary, so production data would be lost.
  if (process.env.VERCEL_ENV === "production" && databaseUrl.startsWith("file:")) {
    throw new Error(
      "Production database not configured: set a valid TURSO_DATABASE_URL (libsql://…) and TURSO_AUTH_TOKEN."
    );
  }
  if (!initPromise) {
    initPromise = bootstrapSchemaAndSeed().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}
