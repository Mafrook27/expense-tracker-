import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const financialProfile = sqliteTable("financial_profile", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().default("usr-demo"),
  monthlyIncome: real("monthly_income").notNull().default(170000),
  monthlyExpense: real("monthly_expense").notNull().default(45000),
  termInsuranceCover: real("term_insurance_cover").notNull().default(0),
  healthInsuranceCover: real("health_insurance_cover").notNull().default(0),
  dependents: integer("dependents").notNull().default(2),
  updatedAt: text("updated_at").notNull(),
});

export type FinancialProfileRow = typeof financialProfile.$inferSelect;
