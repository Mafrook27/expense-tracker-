import { NextRequest, NextResponse } from "next/server";
import { handleAuthError, requireApiAuth } from "@/features/auth/session";
import { upsertBudgetSchema } from "@/features/budgets/schemas";
import {
  deleteBudget,
  getBudgetsOverview,
  upsertBudget,
} from "@/features/budgets/service";
import { assertSameOrigin } from "@/shared/security/origin";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { user } = await requireApiAuth();
    const { searchParams } = new URL(request.url);
    const month = searchParams.get("month") ?? undefined;
    const payload = await getBudgetsOverview(user.id, month);
    return NextResponse.json(payload);
  } catch (error) {
    const handled = handleAuthError(error);
    if (handled) return handled;
    console.error("GET /api/budgets error:", error);
    return NextResponse.json({ error: "Failed to load budgets" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const { user } = await requireApiAuth();
    const body = await request.json();
    const parsed = upsertBudgetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid budget payload" },
        { status: 400 }
      );
    }

    await upsertBudget(user.id, parsed.data.category, parsed.data.monthlyLimit);
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    const handled = handleAuthError(err);
    if (handled) return handled;
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save budget" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const { user } = await requireApiAuth();
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category")?.trim();
    if (!category) {
      return NextResponse.json({ error: "Category is required" }, { status: 400 });
    }

    await deleteBudget(user.id, category);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const handled = handleAuthError(err);
    if (handled) return handled;
    return NextResponse.json({ error: "Failed to delete budget" }, { status: 500 });
  }
}
