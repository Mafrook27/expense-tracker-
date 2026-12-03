import { NextResponse } from "next/server";
import { handleAuthError, requireApiAuth } from "@/features/auth/session";
import { getDashboardSummary } from "@/features/dashboard/service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { user } = await requireApiAuth();
    const summary = await getDashboardSummary(user.id);
    return NextResponse.json(summary);
  } catch (error) {
    const handled = handleAuthError(error);
    if (handled) return handled;
    console.error("GET /api/dashboard error:", error);
    return NextResponse.json(
      { error: "Failed to load dashboard summary" },
      { status: 500 }
    );
  }
}
