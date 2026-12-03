import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  avatarUrl: text("avatar_url"),
  passwordHash: text("password_hash"),
  emailVerified: integer("email_verified", { mode: "boolean" })
    .notNull()
    .default(false),
  pinHash: text("pin_hash"),
  pinLength: integer("pin_length").notNull().default(6),
  pinFailedAttempts: integer("pin_failed_attempts").notNull().default(0),
  pinLockedUntil: text("pin_locked_until"),
  pinIdleMinutes: integer("pin_idle_minutes").notNull().default(15),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export type UserRow = typeof users.$inferSelect;
