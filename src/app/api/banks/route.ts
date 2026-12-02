import { NextResponse } from "next/server";
import {
  INDIAN_BANKS_CATALOG,
  mergeRemoteBanksData,
  type IndianBankCategory,
} from "@/shared/data/indian-banks";

const BANKS_URL =
  "https://cdn.jsdelivr.net/gh/praveenpuglia/indian-banks/data/banks.json";
const TYPES_URL =
  "https://cdn.jsdelivr.net/gh/praveenpuglia/indian-banks/data/types.json";

export async function GET() {
  try {
    const [banksRes, typesRes] = await Promise.all([
      fetch(BANKS_URL, {
        next: { revalidate: 86400 },
        signal: AbortSignal.timeout(4000),
      }),
      fetch(TYPES_URL, {
        next: { revalidate: 86400 },
        signal: AbortSignal.timeout(4000),
      }),
    ]);

    if (!banksRes.ok || !typesRes.ok) {
      throw new Error("Upstream CDN non-200");
    }

    const banksJson = (await banksRes.json()) as Record<string, string>;
    const typesJson = (await typesRes.json()) as Record<
      string,
      IndianBankCategory
    >;

    const banks = mergeRemoteBanksData(banksJson, typesJson);
    return NextResponse.json(
      { banks, source: "live", count: banks.length },
      { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } }
    );
  } catch {
    return NextResponse.json({
      banks: INDIAN_BANKS_CATALOG,
      source: "bundled",
      count: INDIAN_BANKS_CATALOG.length,
    });
  }
}
