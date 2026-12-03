import { NextResponse } from "next/server";
import { createRecurringSchema } from "@/features/recurring/schemas";
import {
  createRecurringRule,
  listRecurringRules,
  RecurringServiceError,
} from "@/features/recurring/service";

export async function GET() {
  const payload = await listRecurringRules();
  return NextResponse.json(payload);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createRecurringSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid recurring payload" },
        { status: 400 }
      );
    }

    const rule = await createRecurringRule(parsed.data);
    return NextResponse.json({ rule }, { status: 201 });
  } catch (err) {
    if (err instanceof RecurringServiceError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Could not create recurring rule" },
      { status: 500 }
    );
  }
}
