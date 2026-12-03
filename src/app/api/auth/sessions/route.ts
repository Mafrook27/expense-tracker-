import { NextRequest, NextResponse } from "next/server";
import {
  listUserSessions,
  revokeUserSessionById,
} from "@/features/auth/service";
import {
  handleAuthError,
  requireApiAuth,
  revokeAllUserSessions,
} from "@/features/auth/session";
import { assertSameOrigin } from "@/shared/security/origin";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const ctx = await requireApiAuth();
    const list = await listUserSessions(ctx.user.id, ctx.sessionId);
    return NextResponse.json({ sessions: list });
  } catch (error) {
    const handled = handleAuthError(error);
    if (handled) return handled;
    console.error("GET /api/auth/sessions error:", error);
    return NextResponse.json(
      { error: "Failed to load sessions" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const ctx = await requireApiAuth();
    const sessionId = req.nextUrl.searchParams.get("id");
    if (sessionId) {
      await revokeUserSessionById(ctx.user.id, sessionId);
      return NextResponse.json({ ok: true, revokedId: sessionId });
    }

    await revokeAllUserSessions(ctx.user.id);
    return NextResponse.json({ ok: true, revokedAll: true });
  } catch (error) {
    const handled = handleAuthError(error);
    if (handled) return handled;
    console.error("DELETE /api/auth/sessions error:", error);
    return NextResponse.json(
      { error: "Failed to revoke sessions" },
      { status: 500 }
    );
  }
}
