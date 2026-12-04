import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

/**
 * Accounts of a deceased family member that are being claimed/recovered.
 * Private feature: only users allowed by `src/features/estate/access.ts`.
 */
export const estateAccounts = sqliteTable("estate_accounts", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  institution: text("institution").notNull(),
  accountLabel: text("account_label"),
  expectedAmount: real("expected_amount").notNull().default(0),
  amountStatus: text("amount_status").notNull().default("APPROX"),
  status: text("status").notNull().default("PENDING"),
  notes: text("notes"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export type EstateAccountRow = typeof estateAccounts.$inferSelect;
