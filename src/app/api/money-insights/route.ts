import { NextResponse } from "next/server";
import { handleAuthError, requireApiAuth } from "@/features/auth/session";
import { getMoneyInsights } from "@/features/money-insights/service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { user } = await requireApiAuth();
    const payload = await getMoneyInsights(user.id);
    return NextResponse.json(payload);
  } catch (error) {
    const handled = handleAuthError(error);
    if (handled) return handled;
    console.error("GET /api/money-insights error:", error);
    return NextResponse.json(
      { error: "Failed to load money insights" },
      { status: 500 }
    );
  }
}
