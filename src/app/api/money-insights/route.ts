import { NextResponse } from "next/server";
import { getMoneyInsights } from "@/features/money-insights/service";

export async function GET() {
  const payload = await getMoneyInsights();
  return NextResponse.json(payload);
}
