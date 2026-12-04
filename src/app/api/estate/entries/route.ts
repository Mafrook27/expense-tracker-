import { NextRequest, NextResponse } from "next/server";
import { requireEstateApiAccess } from "@/features/estate/guard";
import { badOrigin, estateErrorResponse, invalidPayload } from "@/features/estate/http";
import { createEstateEntrySchema } from "@/features/estate/schemas";
import { createEstateEntry } from "@/features/estate/service";
import { assertSameOrigin } from "@/shared/security/origin";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!assertSameOrigin(request)) return badOrigin();
  try {
    const { user } = await requireEstateApiAccess();
    const parsed = createEstateEntrySchema.safeParse(await request.json());
    if (!parsed.success) return invalidPayload(parsed.error, "Invalid entry");
    const created = await createEstateEntry(user.id, parsed.data);
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    return estateErrorResponse(err, "Could not add entry");
  }
}
