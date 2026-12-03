import { real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const assets = sqliteTable("assets", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().default("usr-demo"),
  name: text("name").notNull(),
  category: text("category").notNull(), // REAL_ESTATE | EQUITY | DEBT | COMMODITIES | CASH_SAVINGS | CRYPTO | OTHER
  subType: text("sub_type").notNull(),
  investedAmount: real("invested_amount").notNull().default(0),
  currentValue: real("current_value").notNull().default(0),
  currency: text("currency").notNull().default("INR"),
  geography: text("geography").notNull().default("India"),
  institution: text("institution"),
  accountId: text("account_id"),
  tags: text("tags").notNull().default(""),
  updatedAt: text("updated_at").notNull(),
});

export type AssetRow = typeof assets.$inferSelect;
