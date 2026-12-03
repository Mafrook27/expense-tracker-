import { NextRequest, NextResponse } from "next/server";
import { verifyPinSchema } from "@/features/auth/schemas";
import { verifyPinForSession } from "@/features/auth/service";
import {
  AuthError,
  clearSessionCookie,
  getSession,
  handleAuthError,
} from "@/features/auth/session";
import { assertSameOrigin } from "@/shared/security/origin";
import { checkRateLimit, getClientIp } from "@/shared/security/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ctx = await getSession();
  if (!ctx) {
    return NextResponse.json(
      { error: "Authentication required", code: "UNAUTHENTICATED" },
      { status: 401 }
    );
  }

  const ip = getClientIp(req);
  const rate = await checkRateLimit(`pin:${ip}:${ctx.user.id}`, 10, 15 * 60);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many PIN verification attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  try {
    const raw = await req.json();
    const parsed = verifyPinSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid PIN format" },
        { status: 400 }
      );
    }

    const result = await verifyPinForSession({
      userId: ctx.user.id,
      sessionId: ctx.sessionId,
      pin: parsed.data.pin,
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    if (error instanceof AuthError && error.code === "UNAUTHENTICATED") {
      await clearSessionCookie();
    }
    const handled = handleAuthError(error);
    if (handled) return handled;
    console.error("POST /api/auth/pin/verify error:", error);
    return NextResponse.json({ error: "PIN verification failed" }, { status: 500 });
  }
}
