import { NextRequest, NextResponse } from "next/server";
import {
  getSession,
  revokeAllUserSessions,
  revokeCurrentSession,
} from "@/features/auth/session";
import { assertSameOrigin } from "@/shared/security/origin";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    let allDevices = false;
    try {
      const body = (await req.json()) as { all?: boolean };
      allDevices = Boolean(body?.all);
    } catch {
      // Optional body
    }

    if (allDevices) {
      const ctx = await getSession();
      if (ctx) {
        await revokeAllUserSessions(ctx.user.id);
      } else {
        await revokeCurrentSession();
      }
    } else {
      await revokeCurrentSession();
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("POST /api/auth/logout error:", error);
    return NextResponse.json({ error: "Logout failed" }, { status: 500 });
  }
}
