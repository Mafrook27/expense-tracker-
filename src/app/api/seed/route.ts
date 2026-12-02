import { NextResponse } from "next/server";
import { db, ensureDbReady, isProductionApp } from "@/shared/db/client";
import { clearAllData, resetAndSeedDatabase } from "@/shared/db/seed";

export const dynamic = "force-dynamic";

export async function POST() {
  if (isProductionApp) {
    return NextResponse.json(
      { error: "Sample data seeding is disabled in production" },
      { status: 403 }
    );
  }

  try {
    await ensureDbReady();
    await resetAndSeedDatabase(db);
    return NextResponse.json({ ok: true, mode: "seeded" });
  } catch (error) {
    console.error("POST /api/seed error:", error);
    return NextResponse.json(
      { error: "Failed to reset sample data" },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    await ensureDbReady();
    await clearAllData(db);
    return NextResponse.json({ ok: true, mode: "cleared" });
  } catch (error) {
    console.error("DELETE /api/seed error:", error);
    return NextResponse.json(
      { error: "Failed to clear all data" },
      { status: 500 }
    );
  }
}
