import { primaryKey, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const allocationTargets = sqliteTable(
  "allocation_targets",
  {
    userId: text("user_id").notNull().default("usr-demo"),
    category: text("category").notNull(),
    targetPct: real("target_pct").notNull().default(0),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.category] })]
);

export type AllocationTargetRow = typeof allocationTargets.$inferSelect;
