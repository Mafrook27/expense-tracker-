import { NextResponse } from "next/server";
import { db, ensureDbReady } from "@/shared/db/client";
import { resetAndSeedDatabase } from "@/shared/db/seed";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    await ensureDbReady();
    await resetAndSeedDatabase(db);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("POST /api/seed error:", error);
    return NextResponse.json(
      { error: "Failed to reset sample data" },
      { status: 500 }
    );
  }
}
