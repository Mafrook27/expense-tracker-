import { NextRequest, NextResponse } from "next/server";
import {
  createSipPlanSchema,
  updateSipBudgetSchema,
  updateTargetsSchema,
} from "@/features/allocation/schemas";
import {
  createSipInstrument,
  deleteSipInstrument,
  getAllocationOverview,
  saveAllocationTargets,
  setMonthlySipBudget,
} from "@/features/allocation/service";
import { handleAuthError, requireApiAuth } from "@/features/auth/session";
import { assertSameOrigin } from "@/shared/security/origin";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { user } = await requireApiAuth();
    const data = await getAllocationOverview(user.id);
    return NextResponse.json(data);
  } catch (error) {
    const handled = handleAuthError(error);
    if (handled) return handled;
    console.error("GET /api/allocation error:", error);
    return NextResponse.json({ error: "Failed to load allocation" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const { user } = await requireApiAuth();
    const body = await request.json();
    const parsed = updateTargetsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid targets" },
        { status: 400 }
      );
    }
    const updated = await saveAllocationTargets(user.id, parsed.data.targets);
    return NextResponse.json(updated);
  } catch (error) {
    const handled = handleAuthError(error);
    if (handled) return handled;
    console.error("PATCH /api/allocation error:", error);
    return NextResponse.json({ error: "Failed to update targets" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const { user } = await requireApiAuth();
    const body = await request.json();
    if (body?.action === "setBudget") {
      const parsed = updateSipBudgetSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid budget" }, { status: 400 });
      }
      const updated = await setMonthlySipBudget(user.id, parsed.data.monthlyBudget);
      return NextResponse.json(updated);
    }

    const parsed = createSipPlanSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid SIP input" },
        { status: 400 }
      );
    }
    const updated = await createSipInstrument(user.id, parsed.data);
    return NextResponse.json(updated, { status: 201 });
  } catch (error) {
    const handled = handleAuthError(error);
    if (handled) return handled;
    console.error("POST /api/allocation error:", error);
    return NextResponse.json({ error: "Failed to save SIP plan" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const { user } = await requireApiAuth();
    const { searchParams } = new URL(request.url);
    const sipId = searchParams.get("sipId");
    if (!sipId) {
      return NextResponse.json({ error: "Missing sipId" }, { status: 400 });
    }
    const updated = await deleteSipInstrument(user.id, sipId);
    return NextResponse.json(updated);
  } catch (error) {
    const handled = handleAuthError(error);
    if (handled) return handled;
    console.error("DELETE /api/allocation error:", error);
    return NextResponse.json({ error: "Failed to remove SIP" }, { status: 500 });
  }
}
