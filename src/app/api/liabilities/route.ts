import { NextRequest, NextResponse } from "next/server";
import { recordAutoSnapshot } from "@/features/snapshots/auto";
import { handleAuthError, requireApiAuth } from "@/features/auth/session";
import { createLiabilitySchema } from "@/features/liabilities/schemas";
import { createLiability, listLiabilities } from "@/features/liabilities/service";
import { assertSameOrigin } from "@/shared/security/origin";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { user } = await requireApiAuth();
    const result = await listLiabilities(user.id);
    return NextResponse.json(result);
  } catch (error) {
    const handled = handleAuthError(error);
    if (handled) return handled;
    console.error("GET /api/liabilities error:", error);
    return NextResponse.json(
      { error: "Failed to fetch liabilities" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const { user } = await requireApiAuth();
    const raw = await req.json();
    const parsed = createLiabilitySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid liability payload" },
        { status: 400 }
      );
    }
    const created = await createLiability(user.id, parsed.data);
    await recordAutoSnapshot(user.id);
    return NextResponse.json({ liability: created }, { status: 201 });
  } catch (error) {
    const handled = handleAuthError(error);
    if (handled) return handled;
    console.error("POST /api/liabilities error:", error);
    return NextResponse.json(
      { error: "Failed to create liability" },
      { status: 500 }
    );
  }
}
