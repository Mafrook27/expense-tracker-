import { NextRequest, NextResponse } from "next/server";
import { updateLiabilitySchema } from "@/features/liabilities/schemas";
import {
  deleteLiability,
  LiabilityServiceError,
  updateLiability,
} from "@/features/liabilities/service";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const raw = await req.json();
    const parsed = updateLiabilitySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid liability payload" },
        { status: 400 }
      );
    }
    const updated = await updateLiability(id, parsed.data);
    return NextResponse.json({ liability: updated });
  } catch (error) {
    if (error instanceof LiabilityServiceError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("PATCH /api/liabilities/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update liability" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const result = await deleteLiability(id);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof LiabilityServiceError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("DELETE /api/liabilities/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete liability" },
      { status: 500 }
    );
  }
}
