import { NextRequest, NextResponse } from "next/server";
import { updateTransactionSchema } from "@/features/transactions/schemas";
import {
  deleteTransaction,
  TransactionServiceError,
  updateTransaction,
} from "@/features/transactions/service";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const raw = await req.json();
    const parsed = updateTransactionSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid update payload" },
        { status: 400 }
      );
    }

    const updated = await updateTransaction(id, parsed.data);
    return NextResponse.json({ transaction: updated });
  } catch (error) {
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
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const result = await deleteTransaction(id);
    return NextResponse.json(result);
  } catch (error) {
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
