"use client";

import { useState } from "react";
import Link from "next/link";
import { HiChevronDown, HiChevronRight } from "react-icons/hi2";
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
            <HiChevronDown className="h-4 w-4 text-[var(--muted-foreground)]" />
          ) : (
            <HiChevronRight className="h-4 w-4 text-[var(--muted-foreground)]" />
          )}
          <span className="font-editorial text-lg font-semibold text-[var(--foreground)]">
            Wealth
          </span>
        </div>
        <span className="chip-pill tabular-nums text-[var(--muted-foreground)]">
          {assetsPct}% / {liabilitiesPct}%
        </span>
      </button>

      {expanded ? (
        <div className="mt-3.5 space-y-4">
          <div className="flex h-2 w-full overflow-hidden rounded-full bg-[var(--secondary)]">
            <div style={{ width: `${assetsPct}%` }} className="bg-[var(--primary)]" />
            <div
              style={{ width: `${liabilitiesPct}%` }}
              className="bg-[var(--terracotta)]"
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
            <div className="mt-2 flex flex-wrap gap-1.5">
              {assetBreakdown.map((a) => (
                <Link
                  key={a.category}
                  href={
                    a.category === "CASH_SAVINGS"
                      ? "/accounts"
                      : `/assets?category=${a.category}`
                  }
                  className="chip-pill transition-colors hover:border-[var(--primary)]/40 hover:bg-[var(--accent)]"
                >
                  <span>{a.label}</span>
                  <span className="font-semibold tabular-nums">
                    {formatMoney(a.amount, {
                      currency,
                      mode: numberMode,
                      masked: privacyMode,
                    })}
                  </span>
                </Link>
              ))}
            </div>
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
            {liabilityBreakdown.length === 0 ? (
              <p className="mt-1.5 text-[11px] text-[var(--muted-foreground)]">
                Zero debt recorded.
              </p>
            ) : (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {liabilityBreakdown.map((l) => (
                  <Link
                    key={l.type}
                    href={l.type === "CREDIT_CARD" ? "/accounts" : "/liabilities"}
                    className="chip-pill transition-colors hover:border-[var(--terracotta)]/50"
                  >
                    <span>{l.label}</span>
                    <span className="font-semibold tabular-nums text-[var(--destructive)]">
                      {formatMoney(l.amount, {
                        currency,
                        mode: numberMode,
                        masked: privacyMode,
                      })}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-2.5 text-xs font-medium">
            <Link href="/allocation" className="text-[var(--primary)] hover:underline">
              Allocation →
            </Link>
            <Link href="/assets" className="text-[var(--primary)] hover:underline">
              Assets →
            </Link>
            <Link href="/liabilities" className="text-[var(--primary)] hover:underline">
              Liabilities →
            </Link>
          </div>
        </div>
      ) : null}
    </CardRoot>
  );
}
