import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const accounts = sqliteTable("accounts", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().default("usr-demo"),
  name: text("name").notNull(),
  type: text("type").notNull(), // SAVINGS | CHECKING | CREDIT_CARD | CASH | BROKER
  groupType: text("group_type").notNull().default("BANK"), // BANK | BROKER | CREDIT_CARD | CASH
  institution: text("institution").notNull(),
  bankSlug: text("bank_slug"),
  accountMask: text("account_mask"),
  isDefault: integer("is_default", { mode: "boolean" }).notNull().default(false),
  isEmergency: integer("is_emergency", { mode: "boolean" }).notNull().default(false),
  accentColor: text("accent_color").notNull().default("#2563EB"),
  balance: real("balance").notNull().default(0),
  currency: text("currency").notNull().default("INR"),
  createdAt: text("created_at").notNull(),
});

export type AccountRow = typeof accounts.$inferSelect;
