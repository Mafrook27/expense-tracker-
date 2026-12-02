import { NextRequest, NextResponse } from "next/server";
import { updateAccountSchema } from "@/features/accounts/schemas";
import {
  AccountServiceError,
  deleteAccount,
  updateAccount,
} from "@/features/accounts/service";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const raw = await req.json();
    const parsed = updateAccountSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid account payload" },
        { status: 400 }
      );
    }
    const updated = await updateAccount(id, parsed.data);
    return NextResponse.json({ account: updated });
  } catch (error) {
    if (error instanceof AccountServiceError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("PATCH /api/accounts/[id] error:", error);
    return NextResponse.json({ error: "Failed to update account" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const result = await deleteAccount(id);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof AccountServiceError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("DELETE /api/accounts/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete account" }, { status: 500 });
  }
}
