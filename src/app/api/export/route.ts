import { NextRequest, NextResponse } from "next/server";
import {
  exportFullBackupJson,
  exportTransactionsCsv,
} from "@/features/export/service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const format = req.nextUrl.searchParams.get("format") ?? "csv";

    if (format === "json") {
      const body = await exportFullBackupJson();
      return new NextResponse(body, {
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": 'attachment; filename="outlay-backup.json"',
        },
      });
    }

    const csv = await exportTransactionsCsv();
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="outlay-transactions.csv"',
      },
    });
  } catch (error) {
    console.error("GET /api/export error:", error);
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}
