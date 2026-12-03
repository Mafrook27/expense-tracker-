import { NextResponse } from "next/server";
import { isGoogleOAuthConfigured } from "@/features/auth/google";
import { getSession } from "@/features/auth/session";
import { isProductionApp } from "@/shared/db/client";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const ctx = await getSession();
    return NextResponse.json({
      authenticated: Boolean(ctx),
      status: ctx?.status ?? null,
      authMethod: ctx?.authMethod ?? null,
      user: ctx?.user ?? null,
      googleEnabled: isGoogleOAuthConfigured(),
      isDemoAvailable: !isProductionApp,
    });
  } catch (error) {
    console.error("GET /api/auth/me error:", error);
    return NextResponse.json(
      {
        authenticated: false,
        status: null,
        authMethod: null,
        user: null,
        googleEnabled: isGoogleOAuthConfigured(),
        isDemoAvailable: !isProductionApp,
      },
      { status: 200 }
    );
  }
}
