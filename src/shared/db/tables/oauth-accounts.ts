import { sqliteTable, text } from "drizzle-orm/sqlite-core";
import { users } from "./users";

export const oauthAccounts = sqliteTable("oauth_accounts", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  provider: text("provider").notNull(), // "google"
  providerAccountId: text("provider_account_id").notNull(),
  email: text("email"),
  createdAt: text("created_at").notNull(),
});

export type OAuthAccountRow = typeof oauthAccounts.$inferSelect;
