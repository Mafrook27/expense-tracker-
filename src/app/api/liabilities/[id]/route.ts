import { NextRequest, NextResponse } from "next/server";
import { recordAutoSnapshot } from "@/features/snapshots/auto";
import { handleAuthError, requireApiAuth } from "@/features/auth/session";
import { updateLiabilitySchema } from "@/features/liabilities/schemas";
import {
  deleteLiability,
  LiabilityServiceError,
  updateLiability,
} from "@/features/liabilities/service";
import { assertSameOrigin } from "@/shared/security/origin";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const { user } = await requireApiAuth();
    const { id } = await context.params;
    const raw = await req.json();
    const parsed = updateLiabilitySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid liability payload" },
        { status: 400 }
      );
    }
    const updated = await updateLiability(user.id, id, parsed.data);
    await recordAutoSnapshot(user.id);
    return NextResponse.json({ liability: updated });
  } catch (error) {
    const handled = handleAuthError(error);
    if (handled) return handled;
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
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const { user } = await requireApiAuth();
    const { id } = await context.params;
    const result = await deleteLiability(user.id, id);
    await recordAutoSnapshot(user.id);
    return NextResponse.json(result);
  } catch (error) {
    const handled = handleAuthError(error);
    if (handled) return handled;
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
