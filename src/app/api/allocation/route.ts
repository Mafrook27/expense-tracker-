import { NextResponse } from "next/server";
import {
  createSipPlanSchema,
  updateSipBudgetSchema,
  updateTargetsSchema,
} from "@/features/allocation/schemas";
import {
  createSipInstrument,
  deleteSipInstrument,
  getAllocationOverview,
  saveAllocationTargets,
  setMonthlySipBudget,
} from "@/features/allocation/service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getAllocationOverview();
    return NextResponse.json(data);
  } catch (error) {
    console.error("GET /api/allocation error:", error);
    return NextResponse.json({ error: "Failed to load allocation" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const parsed = updateTargetsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid targets" },
        { status: 400 }
      );
    }
    const updated = await saveAllocationTargets(parsed.data.targets);
    return NextResponse.json(updated);
  } catch (error) {
    console.error("PATCH /api/allocation error:", error);
    return NextResponse.json({ error: "Failed to update targets" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (body?.action === "setBudget") {
      const parsed = updateSipBudgetSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid budget" }, { status: 400 });
      }
      const updated = await setMonthlySipBudget(parsed.data.monthlyBudget);
      return NextResponse.json(updated);
    }

    const parsed = createSipPlanSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid SIP input" },
        { status: 400 }
      );
    }
    const updated = await createSipInstrument(parsed.data);
    return NextResponse.json(updated, { status: 201 });
  } catch (error) {
    console.error("POST /api/allocation error:", error);
    return NextResponse.json({ error: "Failed to save SIP plan" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const sipId = searchParams.get("sipId");
    if (!sipId) {
      return NextResponse.json({ error: "Missing sipId" }, { status: 400 });
    }
    const updated = await deleteSipInstrument(sipId);
    return NextResponse.json(updated);
  } catch (error) {
    console.error("DELETE /api/allocation error:", error);
    return NextResponse.json({ error: "Failed to remove SIP" }, { status: 500 });
  }
}
