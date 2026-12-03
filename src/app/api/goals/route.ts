import { NextRequest, NextResponse } from "next/server";
import { handleAuthError, requireApiAuth } from "@/features/auth/session";
import { createGoalSchema } from "@/features/goals/schemas";
import { createGoal, GoalServiceError, listGoals } from "@/features/goals/service";
import { assertSameOrigin } from "@/shared/security/origin";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { user } = await requireApiAuth();
    const payload = await listGoals(user.id);
    return NextResponse.json(payload);
  } catch (error) {
    const handled = handleAuthError(error);
    if (handled) return handled;
    return NextResponse.json({ error: "Failed to load goals" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const { user } = await requireApiAuth();
    const body = await request.json();
    const parsed = createGoalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid goal payload" },
        { status: 400 }
      );
    }

    const goal = await createGoal(user.id, parsed.data);
    return NextResponse.json({ goal }, { status: 201 });
  } catch (err) {
    const handled = handleAuthError(err);
    if (handled) return handled;
    if (err instanceof GoalServiceError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Could not create goal" },
      { status: 500 }
    );
  }
}
