import { NextResponse } from "next/server";
import {
  postRecurringRuleForMonth,
  RecurringServiceError,
} from "@/features/recurring/service";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const result = await postRecurringRuleForMonth(id);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof RecurringServiceError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Could not post recurring transaction" },
      { status: 500 }
    );
  }
}
