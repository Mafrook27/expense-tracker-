import { NextRequest, NextResponse } from "next/server";
import { handleAuthError, requireApiAuth } from "@/features/auth/session";
import { createRecurringSchema } from "@/features/recurring/schemas";
import {
  createRecurringRule,
  listRecurringRules,
  RecurringServiceError,
} from "@/features/recurring/service";
import { assertSameOrigin } from "@/shared/security/origin";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { user } = await requireApiAuth();
    const payload = await listRecurringRules(user.id);
    return NextResponse.json(payload);
  } catch (error) {
    const handled = handleAuthError(error);
    if (handled) return handled;
    return NextResponse.json(
      { error: "Failed to load recurring rules" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const { user } = await requireApiAuth();
    const body = await request.json();
    const parsed = createRecurringSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid recurring payload" },
        { status: 400 }
      );
    }

    const rule = await createRecurringRule(user.id, parsed.data);
    return NextResponse.json({ rule }, { status: 201 });
  } catch (err) {
    const handled = handleAuthError(err);
    if (handled) return handled;
    if (err instanceof RecurringServiceError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Could not create recurring rule" },
      { status: 500 }
    );
  }
}
