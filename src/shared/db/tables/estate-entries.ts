import { real, sqliteTable, text } from "drizzle-orm/sqlite-core";

/**
 * Money already recovered: withdrawals from an estate account, loans repaid
 * to the deceased, and other amounts received.
 */
export const estateEntries = sqliteTable("estate_entries", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  kind: text("kind").notNull(),
  estateAccountId: text("estate_account_id"),
  date: text("date"),
  party: text("party"),
  holder: text("holder"),
  amount: real("amount").notNull(),
  notes: text("notes"),
  createdAt: text("created_at").notNull(),
});

export type EstateEntryRow = typeof estateEntries.$inferSelect;
