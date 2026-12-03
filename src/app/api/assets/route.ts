import { NextRequest, NextResponse } from "next/server";
import { createAssetSchema } from "@/features/assets/schemas";
import { createAsset, listAssets } from "@/features/assets/service";
import { recordAutoSnapshot } from "@/features/snapshots/auto";
import { handleAuthError, requireApiAuth } from "@/features/auth/session";
import { assertSameOrigin } from "@/shared/security/origin";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { user } = await requireApiAuth();
    const params = req.nextUrl.searchParams;
    const result = await listAssets(user.id, {
      category: params.get("category") ?? undefined,
      tag: params.get("tag") ?? undefined,
      q: params.get("q") ?? undefined,
    });
    return NextResponse.json(result);
  } catch (error) {
    const handled = handleAuthError(error);
    if (handled) return handled;
    console.error("GET /api/assets error:", error);
    return NextResponse.json({ error: "Failed to fetch assets" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const { user } = await requireApiAuth();
    const raw = await req.json();
    const parsed = createAssetSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid asset payload" },
        { status: 400 }
      );
    }
    const created = await createAsset(user.id, parsed.data);
    await recordAutoSnapshot(user.id);
    return NextResponse.json({ asset: created }, { status: 201 });
  } catch (error) {
    const handled = handleAuthError(error);
    if (handled) return handled;
    console.error("POST /api/assets error:", error);
    return NextResponse.json({ error: "Failed to create asset" }, { status: 500 });
  }
}
