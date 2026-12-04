import { NextRequest, NextResponse } from "next/server";
import { requireEstateApiAccess } from "@/features/estate/guard";
import { badOrigin, estateErrorResponse, invalidPayload } from "@/features/estate/http";
import { updateEstateEntrySchema } from "@/features/estate/schemas";
import { deleteEstateEntry, updateEstateEntry } from "@/features/estate/service";
import { assertSameOrigin } from "@/shared/security/origin";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: Ctx) {
  if (!assertSameOrigin(request)) return badOrigin();
  try {
    const { user } = await requireEstateApiAccess();
    const { id } = await context.params;
    const parsed = updateEstateEntrySchema.safeParse(await request.json());
    if (!parsed.success) return invalidPayload(parsed.error, "Invalid entry update");
    await updateEstateEntry(user.id, id, parsed.data);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return estateErrorResponse(err, "Could not update entry");
  }
}

export async function DELETE(request: NextRequest, context: Ctx) {
  if (!assertSameOrigin(request)) return badOrigin();
  try {
    const { user } = await requireEstateApiAccess();
    const { id } = await context.params;
    await deleteEstateEntry(user.id, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return estateErrorResponse(err, "Could not delete entry");
  }
}
