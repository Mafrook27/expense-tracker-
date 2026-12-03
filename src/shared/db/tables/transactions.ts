import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { accounts } from "./accounts";

export const transactions = sqliteTable("transactions", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().default("usr-demo"),
  accountId: text("account_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // EXPENSE | INCOME | INVESTMENT | TRANSFER
  category: text("category").notNull(),
  description: text("description").notNull(),
  amount: real("amount").notNull(),
  currency: text("currency").notNull().default("INR"),
  date: text("date").notNull(), // ISO YYYY-MM-DD
  isRecurring: integer("is_recurring", { mode: "boolean" }).notNull().default(false),
  tags: text("tags").notNull().default(""),
  notes: text("notes"),
  createdAt: text("created_at").notNull(),
});

export type TransactionRow = typeof transactions.$inferSelect;
