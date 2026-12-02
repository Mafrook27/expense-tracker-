"use client";

import type { SupportedCurrency } from "@/shared/config/brand";
import { formatMoney, type NumberFormatMode } from "@/shared/lib/format";
import type { LedgerSummary } from "@/features/transactions/types";

interface LedgerSummaryStripProps {
  summary: LedgerSummary;
  currency: SupportedCurrency;
  numberMode: NumberFormatMode;
  privacyMode: boolean;
}

export function LedgerSummaryStrip({
  summary,
  currency,
  numberMode,
  privacyMode,
}: LedgerSummaryStripProps) {
  const totalVolume = summary.inflow + summary.outflow + summary.invested;
  const inflowPct = totalVolume > 0 ? (summary.inflow / totalVolume) * 100 : 0;
  const outflowPct = totalVolume > 0 ? (summary.outflow / totalVolume) * 100 : 0;
  const investedPct = totalVolume > 0 ? (summary.invested / totalVolume) * 100 : 0;

  return (
    <section className="surface-clay rounded-2xl p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
          Cash Flow Summary
        </p>
        <span className="chip-pill tabular-nums">
          {summary.count} {summary.count === 1 ? "entry" : "entries"}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
            Inflow
          </p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-[var(--primary)]">
            {formatMoney(summary.inflow, {
              currency,
              mode: numberMode,
              masked: privacyMode,
            })}
          </p>
        </div>

        <div>
          <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
            Outflow
          </p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-[var(--destructive)]">
            {formatMoney(summary.outflow, {
              currency,
              mode: numberMode,
              masked: privacyMode,
            })}
          </p>
        </div>

        <div>
          <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
            Invested
          </p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-[var(--chart-1)]">
            {formatMoney(summary.invested, {
              currency,
              mode: numberMode,
              masked: privacyMode,
            })}
          </p>
        </div>

        <div>
          <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
            Net Flow
          </p>
          <p
            className={`mt-1 text-xl font-semibold tabular-nums ${
              summary.net >= 0
                ? "text-[var(--foreground)]"
                : "text-[var(--destructive)]"
            }`}
          >
            {formatMoney(summary.net, {
              currency,
              mode: numberMode,
              signed: true,
              masked: privacyMode,
            })}
          </p>
        </div>
      </div>

      {/* Slim proportional flow bar */}
      <div
        aria-hidden="true"
        className="mt-4 flex h-1.5 w-full overflow-hidden rounded-full bg-[var(--secondary)]"
      >
        {totalVolume > 0 ? (
          <>
            {inflowPct > 0 ? (
              <div
                style={{ width: `${inflowPct}%` }}
                className="h-full bg-[var(--primary)] transition-all duration-300"
              />
            ) : null}
            {investedPct > 0 ? (
              <div
                style={{ width: `${investedPct}%` }}
                className="h-full bg-[var(--chart-1)] transition-all duration-300"
              />
            ) : null}
            {outflowPct > 0 ? (
              <div
                style={{ width: `${outflowPct}%` }}
                className="h-full bg-[var(--terracotta)] transition-all duration-300"
              />
            ) : null}
          </>
        ) : null}
      </div>
    </section>
  );
}
