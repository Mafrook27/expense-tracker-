import { real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const goals = sqliteTable("goals", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().default("usr-demo"),
  name: text("name").notNull(),
  category: text("category").notNull().default("GENERAL"),
  targetAmount: real("target_amount").notNull().default(0),
  currentAmount: real("current_amount").notNull().default(0),
  monthlyContribution: real("monthly_contribution").notNull().default(0),
  targetDate: text("target_date").notNull(),
  notes: text("notes"),
  createdAt: text("created_at").notNull(),
});

export type GoalRow = typeof goals.$inferSelect;
