import { NextRequest, NextResponse } from "next/server";
import { recordAutoSnapshot } from "@/features/snapshots/auto";
import { handleAuthError, requireApiAuth } from "@/features/auth/session";
import { updateTransactionSchema } from "@/features/transactions/schemas";
import {
  deleteTransaction,
  TransactionServiceError,
  updateTransaction,
} from "@/features/transactions/service";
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
    const parsed = updateTransactionSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid update payload" },
        { status: 400 }
      );
    }

    const updated = await updateTransaction(user.id, id, parsed.data);
    await recordAutoSnapshot(user.id);
    return NextResponse.json({ transaction: updated });
  } catch (error) {
    const handled = handleAuthError(error);
    if (handled) return handled;
    if (error instanceof TransactionServiceError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("PATCH /api/transactions/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update transaction" },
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
    const result = await deleteTransaction(user.id, id);
    await recordAutoSnapshot(user.id);
    return NextResponse.json(result);
  } catch (error) {
    const handled = handleAuthError(error);
    if (handled) return handled;
    if (error instanceof TransactionServiceError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("DELETE /api/transactions/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete transaction" },
      { status: 500 }
    );
  }
}
