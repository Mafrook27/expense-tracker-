import { createSnapshot } from "./service";

/**
 * Records today's net worth after a balance-changing request. One row per user
 * per day. A failure here must not fail the change that already succeeded.
 */
export async function recordAutoSnapshot(userId: string) {
  try {
    await createSnapshot(userId, { mode: "live" }, `snap-auto-${userId}-${new Date().toISOString().slice(0, 10)}`);
  } catch (error) {
    console.error("Auto snapshot failed:", error);
  }
}
