import { NextResponse } from "next/server";
import { upsertBudgetSchema } from "@/features/budgets/schemas";
import {
  deleteBudget,
  getBudgetsOverview,
  upsertBudget,
} from "@/features/budgets/service";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const month = searchParams.get("month") ?? undefined;
  const payload = await getBudgetsOverview(month);
  return NextResponse.json(payload);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = upsertBudgetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid budget payload" },
        { status: 400 }
      );
    }

    await upsertBudget(parsed.data.category, parsed.data.monthlyLimit);
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save budget" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category")?.trim();
  if (!category) {
    return NextResponse.json({ error: "Category is required" }, { status: 400 });
  }

  await deleteBudget(category);
  return NextResponse.json({ ok: true });
}
