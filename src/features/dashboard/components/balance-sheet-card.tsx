"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { SupportedCurrency } from "@/shared/config/brand";
import { formatMoney, type NumberFormatMode } from "@/shared/lib/format";
import { CardRoot } from "@/shared/ui/card";
import type { DashboardPayload } from "@/features/dashboard/types";

interface BalanceSheetCardProps {
  totalAssets: number;
  totalLiabilities: number;
  assetBreakdown: DashboardPayload["assetBreakdown"];
  liabilityBreakdown: DashboardPayload["liabilityBreakdown"];
  currency: SupportedCurrency;
  numberMode: NumberFormatMode;
  privacyMode: boolean;
}

export function BalanceSheetCard({
  totalAssets,
  totalLiabilities,
  assetBreakdown,
  liabilityBreakdown,
  currency,
  numberMode,
  privacyMode,
}: BalanceSheetCardProps) {
  const [expanded, setExpanded] = useState(true);
  const totalSplit = totalAssets + totalLiabilities;
  const assetsPct = totalSplit > 0 ? Math.round((totalAssets / totalSplit) * 100) : 0;
  const liabilitiesPct = totalSplit > 0 ? 100 - assetsPct : 0;

  return (
    <CardRoot>
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between text-left"
      >
        <div className="flex items-center gap-2">
          {expanded ? (
            <ChevronDown className="h-4 w-4 text-[var(--muted-foreground)]" />
          ) : (
            <ChevronRight className="h-4 w-4 text-[var(--muted-foreground)]" />
          )}
          <span className="font-editorial text-lg font-semibold text-[var(--foreground)]">
            Wealth
          </span>
        </div>
        <span className="text-[11px] tabular-nums text-[var(--muted-foreground)]">
          {assetsPct}% assets · {liabilitiesPct}% liabilities
        </span>
      </button>

      {expanded ? (
        <div className="mt-3 space-y-4">
          <div className="flex h-2 w-full overflow-hidden rounded-full bg-[var(--secondary)]">
            <div style={{ width: `${assetsPct}%` }} className="bg-[var(--primary)]" />
            <div
              style={{ width: `${liabilitiesPct}%` }}
              className="bg-[var(--destructive)]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-medium">
              <Link href="/assets" className="text-[var(--muted-foreground)] hover:underline">
                Assets ({assetBreakdown.length})
              </Link>
              <span className="tabular-nums text-[var(--primary)]">
                {formatMoney(totalAssets, {
                  currency,
                  mode: numberMode,
                  masked: privacyMode,
                })}
              </span>
            </div>
            <ul className="mt-1.5 space-y-1 text-xs text-[var(--muted-foreground)]">
              {assetBreakdown.map((a) => (
                <li key={a.category}>
                  <Link
                    href={
                      a.category === "CASH_SAVINGS"
                        ? "/accounts"
                        : `/assets?category=${a.category}`
                    }
                    className="flex justify-between rounded px-1 py-0.5 hover:bg-[var(--secondary)]"
                  >
                    <span>{a.label}</span>
                    <span className="tabular-nums text-[var(--foreground)]">
                      {formatMoney(a.amount, {
                        currency,
                        mode: numberMode,
                        masked: privacyMode,
                      })}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-[var(--border)] pt-3">
            <div className="flex items-center justify-between text-xs font-medium">
              <Link
                href="/liabilities"
                className="text-[var(--muted-foreground)] hover:underline"
              >
                Liabilities ({liabilityBreakdown.length})
              </Link>
              <span className="tabular-nums text-[var(--destructive)]">
                {formatMoney(totalLiabilities, {
                  currency,
                  mode: numberMode,
                  masked: privacyMode,
                })}
              </span>
            </div>
            <ul className="mt-1.5 space-y-1 text-xs text-[var(--muted-foreground)]">
              {liabilityBreakdown.map((l) => (
                <li key={l.type}>
                  <Link
                    href={l.type === "CREDIT_CARD" ? "/accounts" : "/liabilities"}
                    className="flex justify-between rounded px-1 py-0.5 hover:bg-[var(--secondary)]"
                  >
                    <span>{l.label}</span>
                    <span className="tabular-nums text-[var(--foreground)]">
                      {formatMoney(l.amount, {
                        currency,
                        mode: numberMode,
                        masked: privacyMode,
                      })}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-2.5 text-xs font-medium">
            <Link href="/accounts" className="text-[var(--primary)] hover:underline">
              Accounts →
            </Link>
            <Link href="/assets" className="text-[var(--primary)] hover:underline">
              All assets →
            </Link>
            <Link href="/liabilities" className="text-[var(--primary)] hover:underline">
              All liabilities →
            </Link>
          </div>
        </div>
      ) : null}
    </CardRoot>
  );
}
