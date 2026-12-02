import { NextRequest, NextResponse } from "next/server";
import { createLiabilitySchema } from "@/features/liabilities/schemas";
import { createLiability, listLiabilities } from "@/features/liabilities/service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = await listLiabilities();
    return NextResponse.json(result);
  } catch (error) {
    console.error("GET /api/liabilities error:", error);
    return NextResponse.json(
      { error: "Failed to fetch liabilities" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = createLiabilitySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid liability payload" },
        { status: 400 }
      );
    }
    const created = await createLiability(parsed.data);
    return NextResponse.json({ liability: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/liabilities error:", error);
    return NextResponse.json(
      { error: "Failed to create liability" },
      { status: 500 }
    );
  }
}
