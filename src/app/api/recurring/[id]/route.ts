import { NextRequest, NextResponse } from "next/server";
import { handleAuthError, requireApiAuth } from "@/features/auth/session";
import { updateRecurringSchema } from "@/features/recurring/schemas";
import {
  deleteRecurringRule,
  RecurringServiceError,
  updateRecurringRule,
} from "@/features/recurring/service";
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
    const parsed = updateRecurringSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid recurring update" },
        { status: 400 }
      );
    }

    const rule = await updateRecurringRule(user.id, id, parsed.data);
    return NextResponse.json({ rule });
  } catch (err) {
    const handled = handleAuthError(err);
    if (handled) return handled;
    if (err instanceof RecurringServiceError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Could not update recurring rule" },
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
    await deleteRecurringRule(user.id, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const handled = handleAuthError(err);
    if (handled) return handled;
    if (err instanceof RecurringServiceError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Could not delete recurring rule" },
      { status: 500 }
    );
  }
}
