import { eq, lt } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { db, ensureDbReady } from "@/shared/db/client";
import { authRateLimits } from "@/shared/db/tables/auth-rate-limits";

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "local";
}

export async function checkRateLimit(
  key: string,
  maxAttempts: number,
  windowSeconds: number
): Promise<{ allowed: boolean; retryAfterSec: number }> {
  await ensureDbReady();
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  // Opportunistic cleanup of stale windows
  await db.delete(authRateLimits).where(lt(authRateLimits.resetAt, nowIso));

  const [existing] = await db
    .select()
    .from(authRateLimits)
    .where(eq(authRateLimits.key, key))
    .limit(1);

  if (!existing || Date.parse(existing.resetAt) <= nowMs) {
    const resetAt = new Date(nowMs + windowSeconds * 1000).toISOString();
    await db
      .insert(authRateLimits)
      .values({ key, count: 1, resetAt })
      .onConflictDoUpdate({
        target: authRateLimits.key,
        set: { count: 1, resetAt },
      });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (existing.count >= maxAttempts) {
    const retryAfterSec = Math.max(
      1,
      Math.ceil((Date.parse(existing.resetAt) - nowMs) / 1000)
    );
    return { allowed: false, retryAfterSec };
  }

  await db
    .update(authRateLimits)
    .set({ count: existing.count + 1 })
    .where(eq(authRateLimits.key, key));

  return { allowed: true, retryAfterSec: 0 };
}
