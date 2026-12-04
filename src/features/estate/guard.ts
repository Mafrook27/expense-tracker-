import { notFound } from "next/navigation";
import { AuthError, requireApiAuth, requirePageAuth } from "@/features/auth/session";

/** Page guard: signed-in + allowed, otherwise a plain 404 (feature stays hidden). */
export async function requireEstatePageAccess() {
  const ctx = await requirePageAuth("/estate");
  if (!ctx.user.canAccessEstate) notFound();
  return ctx;
}

/** API guard: same rule; other users get 404 so the feature is not discoverable. */
export async function requireEstateApiAccess() {
  const ctx = await requireApiAuth();
  if (!ctx.user.canAccessEstate) {
    throw new AuthError("Not found", 404, "FORBIDDEN");
  }
  return ctx;
}
