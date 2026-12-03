import { NextResponse } from "next/server";
import { updateGoalSchema } from "@/features/goals/schemas";
import {
  deleteGoal,
  GoalServiceError,
  updateGoal,
} from "@/features/goals/service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateGoalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid goal update" },
        { status: 400 }
      );
    }

    const goal = await updateGoal(id, parsed.data);
    return NextResponse.json({ goal });
  } catch (err) {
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
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await deleteGoal(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof GoalServiceError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Could not delete goal" },
      { status: 500 }
    );
  }
}
