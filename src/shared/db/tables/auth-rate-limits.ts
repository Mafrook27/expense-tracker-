import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const authRateLimits = sqliteTable("auth_rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(0),
  resetAt: text("reset_at").notNull(),
});

export type AuthRateLimitRow = typeof authRateLimits.$inferSelect;
