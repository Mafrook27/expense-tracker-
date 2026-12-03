import { real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const snapshots = sqliteTable("snapshots", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().default("usr-demo"),
  date: text("date").notNull(), // ISO YYYY-MM-DD
  label: text("label"),
  totalAssets: real("total_assets").notNull(),
  totalLiabilities: real("total_liabilities").notNull(),
  netWorth: real("net_worth").notNull(),
  currency: text("currency").notNull().default("INR"),
  createdAt: text("created_at").notNull(),
});

export type SnapshotRow = typeof snapshots.$inferSelect;
