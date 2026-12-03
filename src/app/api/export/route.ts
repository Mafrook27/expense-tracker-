import { NextRequest, NextResponse } from "next/server";
import { handleAuthError, requireApiAuth } from "@/features/auth/session";
import {
  exportFullBackupJson,
  exportTransactionsCsv,
} from "@/features/export/service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { user } = await requireApiAuth();
    const format = req.nextUrl.searchParams.get("format") ?? "csv";

    if (format === "json") {
      const body = await exportFullBackupJson(user.id);
      return new NextResponse(body, {
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": 'attachment; filename="outlay-backup.json"',
          "Cache-Control": "no-store",
        },
      });
    }

    const csv = await exportTransactionsCsv(user.id);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="outlay-transactions.csv"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const handled = handleAuthError(error);
    if (handled) return handled;
    console.error("GET /api/export error:", error);
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}
