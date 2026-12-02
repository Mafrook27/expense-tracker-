import { NextRequest, NextResponse } from "next/server";
import { createAssetSchema } from "@/features/assets/schemas";
import { createAsset, listAssets } from "@/features/assets/service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const params = req.nextUrl.searchParams;
    const result = await listAssets({
      category: params.get("category") ?? undefined,
      tag: params.get("tag") ?? undefined,
      q: params.get("q") ?? undefined,
    });
    return NextResponse.json(result);
  } catch (error) {
    console.error("GET /api/assets error:", error);
    return NextResponse.json({ error: "Failed to fetch assets" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = createAssetSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid asset payload" },
        { status: 400 }
      );
    }
    const created = await createAsset(parsed.data);
    return NextResponse.json({ asset: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/assets error:", error);
    return NextResponse.json({ error: "Failed to create asset" }, { status: 500 });
  }
}
