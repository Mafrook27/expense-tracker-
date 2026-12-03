import { NextRequest, NextResponse } from "next/server";
import { handleAuthError, requireApiAuth } from "@/features/auth/session";
import { db, ensureDbReady, isProductionApp } from "@/shared/db/client";
import { clearAllData, resetAndSeedDatabase } from "@/shared/db/seed";
import { assertSameOrigin } from "@/shared/security/origin";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  if (isProductionApp) {
    return NextResponse.json(
      { error: "Sample data seeding is disabled in production" },
      { status: 403 }
    );
  }

  try {
    const { user } = await requireApiAuth();
    await ensureDbReady();
    await resetAndSeedDatabase(db, user.id);
    return NextResponse.json({ ok: true, mode: "seeded" });
  } catch (error) {
    const handled = handleAuthError(error);
    if (handled) return handled;
    console.error("POST /api/seed error:", error);
    return NextResponse.json(
      { error: "Failed to reset sample data" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const { user } = await requireApiAuth();

    let confirmToken = "";
    try {
      const body = (await req.json()) as { confirm?: string };
      confirmToken = body?.confirm ?? "";
    } catch {
      confirmToken = "";
    }

    if (confirmToken !== "CLEAR_MY_DATA") {
      return NextResponse.json(
        { error: "Explicit confirmation required to clear account data" },
        { status: 400 }
      );
    }

    await ensureDbReady();
    await clearAllData(db, user.id);
    return NextResponse.json({ ok: true, mode: "cleared" });
  } catch (error) {
    const handled = handleAuthError(error);
    if (handled) return handled;
    console.error("DELETE /api/seed error:", error);
    return NextResponse.json(
      { error: "Failed to clear all data" },
      { status: 500 }
    );
  }
}
