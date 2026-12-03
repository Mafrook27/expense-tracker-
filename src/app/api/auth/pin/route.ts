import { NextRequest, NextResponse } from "next/server";
import { disablePinSchema } from "@/features/auth/schemas";
import { disablePin } from "@/features/auth/service";
import { handleAuthError, requireApiAuth } from "@/features/auth/session";
import { assertSameOrigin } from "@/shared/security/origin";

export const dynamic = "force-dynamic";

export async function DELETE(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const ctx = await requireApiAuth();
    let body: unknown = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }
    const parsed = disablePinSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid request" },
        { status: 400 }
      );
    }

    const res = await disablePin({
      userId: ctx.user.id,
      currentPin: parsed.data.currentPin,
      password: parsed.data.password,
    });
    return NextResponse.json({ ok: true, ...res });
  } catch (error) {
    const handled = handleAuthError(error);
    if (handled) return handled;
    console.error("DELETE /api/auth/pin error:", error);
    return NextResponse.json({ error: "Failed to disable PIN" }, { status: 500 });
  }
}
