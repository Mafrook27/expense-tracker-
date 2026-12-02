import { real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const allocationTargets = sqliteTable("allocation_targets", {
  category: text("category").primaryKey(),
  targetPct: real("target_pct").notNull().default(0),
  updatedAt: text("updated_at").notNull(),
});

export type AllocationTargetRow = typeof allocationTargets.$inferSelect;
