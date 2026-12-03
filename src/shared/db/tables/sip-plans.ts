import { real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const sipPlans = sqliteTable("sip_plans", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().default("usr-demo"),
  name: text("name").notNull(),
  category: text("category").notNull().default("EQUITY"),
  allocationPct: real("allocation_pct").notNull().default(0),
  monthlyAmount: real("monthly_amount").notNull().default(0),
  monthlyBudget: real("monthly_budget").notNull().default(0),
  createdAt: text("created_at").notNull(),
});

export type SipPlanRow = typeof sipPlans.$inferSelect;
