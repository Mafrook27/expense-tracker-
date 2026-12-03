import { NextRequest, NextResponse } from "next/server";
import { handleAuthError, requireApiAuth } from "@/features/auth/session";
import { updateFinancialProfileSchema } from "@/features/essentials/schemas";
import {
  getEssentialsHealth,
  updateFinancialProfile,
} from "@/features/essentials/service";
import { assertSameOrigin } from "@/shared/security/origin";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { user } = await requireApiAuth();
    const data = await getEssentialsHealth(user.id);
    return NextResponse.json(data);
  } catch (error) {
    const handled = handleAuthError(error);
    if (handled) return handled;
    console.error("GET /api/essentials error:", error);
    return NextResponse.json(
      { error: "Failed to load essentials health check" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const { user } = await requireApiAuth();
    const raw = await req.json();
    const parsed = updateFinancialProfileSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid financial profile" },
        { status: 400 }
      );
    }
    const updated = await updateFinancialProfile(user.id, parsed.data);
    return NextResponse.json(updated);
  } catch (error) {
    const handled = handleAuthError(error);
    if (handled) return handled;
    console.error("PATCH /api/essentials error:", error);
    return NextResponse.json(
      { error: "Failed to update financial profile" },
      { status: 500 }
    );
  }
}
