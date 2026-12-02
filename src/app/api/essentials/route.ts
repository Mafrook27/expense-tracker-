import { NextRequest, NextResponse } from "next/server";
import { updateFinancialProfileSchema } from "@/features/essentials/schemas";
import {
  getEssentialsHealth,
  updateFinancialProfile,
} from "@/features/essentials/service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getEssentialsHealth();
    return NextResponse.json(data);
  } catch (error) {
    console.error("GET /api/essentials error:", error);
    return NextResponse.json(
      { error: "Failed to load essentials health check" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = updateFinancialProfileSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid financial profile" },
        { status: 400 }
      );
    }
    const updated = await updateFinancialProfile(parsed.data);
    return NextResponse.json(updated);
  } catch (error) {
    console.error("PATCH /api/essentials error:", error);
    return NextResponse.json(
      { error: "Failed to update financial profile" },
      { status: 500 }
    );
  }
}
