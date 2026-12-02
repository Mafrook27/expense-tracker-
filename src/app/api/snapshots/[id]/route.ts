import { NextRequest, NextResponse } from "next/server";
import { updateSnapshotSchema } from "@/features/snapshots/schemas";
import {
  deleteSnapshot,
  SnapshotServiceError,
  updateSnapshot,
} from "@/features/snapshots/service";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const raw = await req.json();
    const parsed = updateSnapshotSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid snapshot update" },
        { status: 400 }
      );
    }
    const updated = await updateSnapshot(id, parsed.data);
    return NextResponse.json({ snapshot: updated });
  } catch (error) {
    if (error instanceof SnapshotServiceError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("PATCH /api/snapshots/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update snapshot" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const result = await deleteSnapshot(id);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof SnapshotServiceError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("DELETE /api/snapshots/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete snapshot" },
      { status: 500 }
    );
  }
}
