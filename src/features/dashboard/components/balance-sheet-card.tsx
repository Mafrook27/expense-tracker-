"use client";

import type { SupportedCurrency } from "@/shared/config/brand";
import { formatMoney, type NumberFormatMode } from "@/shared/lib/format";
import { CardHeader, CardRoot, CardTitle } from "@/shared/ui/card";
import type { DashboardPayload } from "@/features/dashboard/types";

interface BalanceSheetCardProps {
  totalAssets: number;
  totalLiabilities: number;
  assetBreakdown: DashboardPayload["assetBreakdown"];
  liabilityBreakdown: DashboardPayload["liabilityBreakdown"];
  currency: SupportedCurrency;
  numberMode: NumberFormatMode;
}

export function BalanceSheetCard({
  totalAssets,
  totalLiabilities,
  assetBreakdown,
  liabilityBreakdown,
  currency,
  numberMode,
}: BalanceSheetCardProps) {
  const totalSplit = totalAssets + totalLiabilities;
  const assetsPct = totalSplit > 0 ? Math.round((totalAssets / totalSplit) * 100) : 0;
  const liabilitiesPct = totalSplit > 0 ? 100 - assetsPct : 0;

  return (
    <CardRoot>
      <CardHeader className="items-center">
        <CardTitle>Balance Sheet</CardTitle>
        <span className="text-[11px] tabular-nums text-[var(--muted-foreground)]">
          {assetsPct}% / {liabilitiesPct}%
        </span>
      </CardHeader>

      <div className="mt-3 flex h-2 w-full overflow-hidden rounded-full bg-[var(--secondary)]">
        <div style={{ width: `${assetsPct}%` }} className="bg-[var(--primary)]" />
        <div
          style={{ width: `${liabilitiesPct}%` }}
          className="bg-[var(--destructive)]"
        />
      </div>

      <div className="mt-4 space-y-3">
        <div>
          <div className="flex items-center justify-between text-xs font-medium">
            <span className="text-[var(--muted-foreground)]">Assets</span>
            <span className="tabular-nums text-[var(--primary)]">
              {formatMoney(totalAssets, { currency, mode: numberMode })}
            </span>
          </div>
          <ul className="mt-1.5 space-y-1 text-xs text-[var(--muted-foreground)]">
            {assetBreakdown.slice(0, 4).map((a) => (
              <li key={a.category} className="flex justify-between">
                <span>{a.label}</span>
                <span className="tabular-nums text-[var(--foreground)]">
                  {formatMoney(a.amount, { currency, mode: numberMode })}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="border-t border-[var(--border)] pt-3">
          <div className="flex items-center justify-between text-xs font-medium">
            <span className="text-[var(--muted-foreground)]">Liabilities</span>
            <span className="tabular-nums text-[var(--destructive)]">
              {formatMoney(totalLiabilities, { currency, mode: numberMode })}
            </span>
          </div>
          <ul className="mt-1.5 space-y-1 text-xs text-[var(--muted-foreground)]">
            {liabilityBreakdown.map((l) => (
              <li key={l.type} className="flex justify-between">
                <span>{l.label}</span>
                <span className="tabular-nums text-[var(--foreground)]">
                  {formatMoney(l.amount, { currency, mode: numberMode })}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </CardRoot>
  );
}
