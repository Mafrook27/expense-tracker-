import { NextRequest, NextResponse } from "next/server";
import { setupPinSchema } from "@/features/auth/schemas";
import { setupOrUpdatePin } from "@/features/auth/service";
import { handleAuthError, requireApiAuth } from "@/features/auth/session";
import { assertSameOrigin } from "@/shared/security/origin";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const ctx = await requireApiAuth();
    const raw = await req.json();
    const parsed = setupPinSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid PIN configuration" },
        { status: 400 }
      );
    }

    const result = await setupOrUpdatePin({
      userId: ctx.user.id,
      sessionId: ctx.sessionId,
      input: parsed.data,
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    const handled = handleAuthError(error);
    if (handled) return handled;
    console.error("POST /api/auth/pin/setup error:", error);
    return NextResponse.json({ error: "Failed to save PIN" }, { status: 500 });
  }
}
