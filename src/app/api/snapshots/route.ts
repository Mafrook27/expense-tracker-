import { NextRequest, NextResponse } from "next/server";
import { createSnapshotSchema } from "@/features/snapshots/schemas";
import { createSnapshot, getPortfolioInsights } from "@/features/snapshots/service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getPortfolioInsights();
    return NextResponse.json(data);
  } catch (error) {
    console.error("GET /api/snapshots error:", error);
    return NextResponse.json(
      { error: "Failed to fetch portfolio insights" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = createSnapshotSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid snapshot payload" },
        { status: 400 }
      );
    }
    const created = await createSnapshot(parsed.data);
    return NextResponse.json({ snapshot: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/snapshots error:", error);
    return NextResponse.json(
      { error: "Failed to create snapshot" },
      { status: 500 }
    );
  }
}
