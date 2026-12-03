import { NextRequest, NextResponse } from "next/server";
import { recordAutoSnapshot } from "@/features/snapshots/auto";
import { handleAuthError, requireApiAuth } from "@/features/auth/session";
import {
  postRecurringRuleForMonth,
  RecurringServiceError,
} from "@/features/recurring/service";
import { assertSameOrigin } from "@/shared/security/origin";

export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const { user } = await requireApiAuth();
    const { id } = await context.params;
    const result = await postRecurringRuleForMonth(user.id, id);
    await recordAutoSnapshot(user.id);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const handled = handleAuthError(err);
    if (handled) return handled;
    if (err instanceof RecurringServiceError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Could not post recurring transaction" },
      { status: 500 }
    );
  }
}
