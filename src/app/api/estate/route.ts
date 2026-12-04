import { NextResponse } from "next/server";
import { requireEstateApiAccess } from "@/features/estate/guard";
import { estateErrorResponse } from "@/features/estate/http";
import { getEstate } from "@/features/estate/service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { user } = await requireEstateApiAccess();
    return NextResponse.json(await getEstate(user.id), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    return estateErrorResponse(err, "Failed to load recovery panel");
  }
}
