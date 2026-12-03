import { real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const budgets = sqliteTable("budgets", {
  category: text("category").primaryKey(),
  monthlyLimit: real("monthly_limit").notNull().default(0),
  updatedAt: text("updated_at").notNull(),
});

export type BudgetRow = typeof budgets.$inferSelect;
