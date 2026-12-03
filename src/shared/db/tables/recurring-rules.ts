import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { accounts } from "./accounts";

export const recurringRules = sqliteTable("recurring_rules", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().default("usr-demo"),
  accountId: text("account_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  category: text("category").notNull(),
  description: text("description").notNull(),
  amount: real("amount").notNull(),
  dayOfMonth: integer("day_of_month").notNull().default(1),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  lastPostedMonth: text("last_posted_month"),
  createdAt: text("created_at").notNull(),
});

export type RecurringRuleRow = typeof recurringRules.$inferSelect;
