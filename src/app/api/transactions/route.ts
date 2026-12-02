import { NextRequest, NextResponse } from "next/server";
import { createTransactionSchema } from "@/features/transactions/schemas";
import {
  createTransaction,
  listTransactions,
  TransactionServiceError,
} from "@/features/transactions/service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const params = req.nextUrl.searchParams;
    const result = await listTransactions({
      type: params.get("type") ?? undefined,
      category: params.get("category") ?? undefined,
      accountId: params.get("accountId") ?? undefined,
      month: params.get("month") ?? undefined,
      q: params.get("q") ?? undefined,
    });
    return NextResponse.json(result);
  } catch (error) {
    console.error("GET /api/transactions error:", error);
    return NextResponse.json(
      { error: "Failed to fetch transactions" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = createTransactionSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid transaction payload" },
        { status: 400 }
      );
    }

    const created = await createTransaction(parsed.data);
    return NextResponse.json({ transaction: created }, { status: 201 });
  } catch (error) {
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
