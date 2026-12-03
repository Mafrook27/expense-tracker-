import { NextRequest, NextResponse } from "next/server";
import { handleAuthError, requireApiAuth } from "@/features/auth/session";
import { createSnapshotSchema } from "@/features/snapshots/schemas";
import { createSnapshot, getPortfolioInsights } from "@/features/snapshots/service";
import { assertSameOrigin } from "@/shared/security/origin";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { user } = await requireApiAuth();
    const data = await getPortfolioInsights(user.id);
    return NextResponse.json(data);
  } catch (error) {
    const handled = handleAuthError(error);
    if (handled) return handled;
    console.error("GET /api/snapshots error:", error);
    return NextResponse.json(
      { error: "Failed to fetch portfolio insights" },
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
    const parsed = createSnapshotSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid snapshot payload" },
        { status: 400 }
      );
    }
    const created = await createSnapshot(user.id, parsed.data);
    return NextResponse.json({ snapshot: created }, { status: 201 });
  } catch (error) {
    const handled = handleAuthError(error);
    if (handled) return handled;
    console.error("POST /api/snapshots error:", error);
    return NextResponse.json(
      { error: "Failed to create snapshot" },
      { status: 500 }
    );
  }
}
