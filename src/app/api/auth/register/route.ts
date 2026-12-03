import { NextRequest, NextResponse } from "next/server";
import { registerSchema } from "@/features/auth/schemas";
import { registerWithEmail } from "@/features/auth/service";
import {
  createSession,
  handleAuthError,
} from "@/features/auth/session";
import { assertSameOrigin } from "@/shared/security/origin";
import { checkRateLimit, getClientIp } from "@/shared/security/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rate = await checkRateLimit(`register:${ip}`, 10, 15 * 60);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  try {
    const raw = await req.json();
    const parsed = registerSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid registration details" },
        { status: 400 }
      );
    }

    const created = await registerWithEmail(parsed.data);
    await createSession({
      userId: created.userId,
      authMethod: "password",
      req,
      pinVerified: true,
    });

    return NextResponse.json(
      {
        ok: true,
        userId: created.userId,
        hasPin: created.hasPin,
      },
      { status: 201 }
    );
  } catch (error) {
    const handled = handleAuthError(error);
    if (handled) return handled;
    console.error("POST /api/auth/register error:", error);
    return NextResponse.json(
      { error: "Failed to create account" },
      { status: 500 }
    );
  }
}
