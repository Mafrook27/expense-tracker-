import { primaryKey, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const budgets = sqliteTable(
  "budgets",
  {
    userId: text("user_id").notNull().default("usr-demo"),
    category: text("category").notNull(),
    monthlyLimit: real("monthly_limit").notNull().default(0),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.category] })]
);

export type BudgetRow = typeof budgets.$inferSelect;
