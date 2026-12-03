import { NextResponse } from "next/server";
import { createGoalSchema } from "@/features/goals/schemas";
import { createGoal, GoalServiceError, listGoals } from "@/features/goals/service";

export async function GET() {
  const payload = await listGoals();
  return NextResponse.json(payload);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createGoalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid goal payload" },
        { status: 400 }
      );
    }

    const goal = await createGoal(parsed.data);
    return NextResponse.json({ goal }, { status: 201 });
  } catch (err) {
    if (err instanceof GoalServiceError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Could not create goal" },
      { status: 500 }
    );
  }
}
