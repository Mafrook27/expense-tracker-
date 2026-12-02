import { NextRequest, NextResponse } from "next/server";
import { createAccountSchema } from "@/features/accounts/schemas";
import { createAccount, listAccounts } from "@/features/accounts/service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = await listAccounts();
    return NextResponse.json(result);
  } catch (error) {
    console.error("GET /api/accounts error:", error);
    return NextResponse.json({ error: "Failed to fetch accounts" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = createAccountSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid account payload" },
        { status: 400 }
      );
    }
    const created = await createAccount(parsed.data);
    return NextResponse.json({ account: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/accounts error:", error);
    return NextResponse.json({ error: "Failed to create account" }, { status: 500 });
  }
}
