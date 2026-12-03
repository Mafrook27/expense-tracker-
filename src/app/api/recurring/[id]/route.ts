import { NextResponse } from "next/server";
import { updateRecurringSchema } from "@/features/recurring/schemas";
import {
  deleteRecurringRule,
  RecurringServiceError,
  updateRecurringRule,
} from "@/features/recurring/service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateRecurringSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid recurring update" },
        { status: 400 }
      );
    }

    const rule = await updateRecurringRule(id, parsed.data);
    return NextResponse.json({ rule });
  } catch (err) {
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
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await deleteRecurringRule(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof RecurringServiceError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Could not delete recurring rule" },
      { status: 500 }
    );
  }
}
