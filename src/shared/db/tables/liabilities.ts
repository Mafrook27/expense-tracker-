import { real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const liabilities = sqliteTable("liabilities", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().default("usr-demo"),
  name: text("name").notNull(),
  type: text("type").notNull(), // HOME_LOAN | VEHICLE_LOAN | PERSONAL_LOAN | CREDIT_CARD | OTHER
  principalAmount: real("principal_amount").notNull().default(0),
  outstandingBalance: real("outstanding_balance").notNull().default(0),
  interestRate: real("interest_rate").notNull().default(0),
  emiAmount: real("emi_amount").notNull().default(0),
  currency: text("currency").notNull().default("INR"),
  updatedAt: text("updated_at").notNull(),
});

export type LiabilityRow = typeof liabilities.$inferSelect;
