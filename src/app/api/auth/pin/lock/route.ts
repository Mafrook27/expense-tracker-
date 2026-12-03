import { NextRequest, NextResponse } from "next/server";
import { lockCurrentSession } from "@/features/auth/service";
import { getSession } from "@/features/auth/session";
import { assertSameOrigin } from "@/shared/security/origin";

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

  if (!ctx.user.hasPin) {
    return NextResponse.json(
      { error: "Set up a vault PIN first before locking" },
      { status: 400 }
    );
  }

  await lockCurrentSession(ctx.sessionId);
  return NextResponse.json({ ok: true, status: "LOCKED" });
}
