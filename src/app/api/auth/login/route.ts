import { NextRequest, NextResponse } from "next/server";
import { loginSchema } from "@/features/auth/schemas";
import { loginWithEmail } from "@/features/auth/service";
import { createSession, handleAuthError } from "@/features/auth/session";
import { assertSameOrigin } from "@/shared/security/origin";
import { checkRateLimit, getClientIp } from "@/shared/security/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ip = getClientIp(req);
  const ipRate = await checkRateLimit(`login-ip:${ip}`, 20, 15 * 60);
  if (!ipRate.allowed) {
    return NextResponse.json(
      { error: "Too many sign-in attempts. Please wait a few minutes." },
      { status: 429, headers: { "Retry-After": String(ipRate.retryAfterSec) } }
    );
  }

  try {
    const raw = await req.json();
    const parsed = loginSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid credentials" },
        { status: 400 }
      );
    }

    const acctRate = await checkRateLimit(
      `login-acct:${ip}:${parsed.data.email}`,
      8,
      15 * 60
    );
    if (!acctRate.allowed) {
      return NextResponse.json(
        { error: "Too many failed attempts for this account. Try again later." },
        { status: 429, headers: { "Retry-After": String(acctRate.retryAfterSec) } }
      );
    }

    const result = await loginWithEmail(parsed.data);
    await createSession({
      userId: result.userId,
      authMethod: "password",
      req,
      // Password login counts as strong verification for the active session
      pinVerified: true,
    });

    return NextResponse.json({
      ok: true,
      hasPin: result.hasPin,
    });
  } catch (error) {
    const handled = handleAuthError(error);
    if (handled) return handled;
    console.error("POST /api/auth/login error:", error);
    return NextResponse.json(
      { error: "Sign in failed" },
      { status: 500 }
    );
  }
}
