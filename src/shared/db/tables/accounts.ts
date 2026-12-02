import { real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const accounts = sqliteTable("accounts", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type").notNull(), // SAVINGS | CHECKING | CREDIT_CARD | CASH
  institution: text("institution").notNull(),
  balance: real("balance").notNull().default(0),
  currency: text("currency").notNull().default("INR"),
  createdAt: text("created_at").notNull(),
});

export type AccountRow = typeof accounts.$inferSelect;
