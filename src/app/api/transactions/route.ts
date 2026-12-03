import { NextRequest, NextResponse } from "next/server";
import { recordAutoSnapshot } from "@/features/snapshots/auto";
import { handleAuthError, requireApiAuth } from "@/features/auth/session";
import { createTransactionSchema } from "@/features/transactions/schemas";
import {
  createTransaction,
  listTransactions,
  TransactionServiceError,
} from "@/features/transactions/service";
import { assertSameOrigin } from "@/shared/security/origin";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { user } = await requireApiAuth();
    const params = req.nextUrl.searchParams;
    const result = await listTransactions(user.id, {
      type: params.get("type") ?? undefined,
      category: params.get("category") ?? undefined,
      accountId: params.get("accountId") ?? undefined,
      month: params.get("month") ?? undefined,
      q: params.get("q") ?? undefined,
    });
    return NextResponse.json(result);
  } catch (error) {
    const handled = handleAuthError(error);
    if (handled) return handled;
    console.error("GET /api/transactions error:", error);
    return NextResponse.json(
      { error: "Failed to fetch transactions" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const { user } = await requireApiAuth();
    const raw = await req.json();
    const parsed = createTransactionSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid transaction payload" },
        { status: 400 }
      );
    }

    const created = await createTransaction(user.id, parsed.data);
    await recordAutoSnapshot(user.id);
    return NextResponse.json({ transaction: created }, { status: 201 });
  } catch (error) {
    const handled = handleAuthError(error);
    if (handled) return handled;
    if (error instanceof TransactionServiceError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("POST /api/transactions error:", error);
    return NextResponse.json(
      { error: "Failed to create transaction" },
      { status: 500 }
    );
  }
}
