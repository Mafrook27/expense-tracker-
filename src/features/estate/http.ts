import { NextResponse } from "next/server";
import type { ZodError } from "zod";
import { handleAuthError } from "@/features/auth/session";
import { EstateServiceError } from "./service";

/** Maps auth, validation and service errors to JSON responses for /api/estate/**. */
export function estateErrorResponse(err: unknown, fallback: string) {
  const handled = handleAuthError(err);
  if (handled) return handled;
  if (err instanceof EstateServiceError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  console.error(fallback, err);
  return NextResponse.json({ error: fallback }, { status: 500 });
}

export function invalidPayload(error: ZodError, fallback: string) {
  return NextResponse.json({ error: error.issues[0]?.message ?? fallback }, { status: 400 });
}

export function badOrigin() {
  return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
}
