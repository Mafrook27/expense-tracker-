import { NextRequest, NextResponse } from "next/server";
import { handleAuthError, requireApiAuth } from "@/features/auth/session";
import { updateGoalSchema } from "@/features/goals/schemas";
import {
  deleteGoal,
  GoalServiceError,
  updateGoal,
} from "@/features/goals/service";
import { assertSameOrigin } from "@/shared/security/origin";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const { user } = await requireApiAuth();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateGoalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid goal update" },
        { status: 400 }
      );
    }

    const goal = await updateGoal(user.id, id, parsed.data);
    return NextResponse.json({ goal });
  } catch (err) {
    const handled = handleAuthError(err);
    if (handled) return handled;
    if (err instanceof GoalServiceError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Could not update goal" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const { user } = await requireApiAuth();
    const { id } = await context.params;
    await deleteGoal(user.id, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const handled = handleAuthError(err);
    if (handled) return handled;
    if (err instanceof GoalServiceError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Could not delete goal" },
      { status: 500 }
    );
  }
}
