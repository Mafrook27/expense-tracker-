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
  return (
    <section className="grid grid-cols-2 gap-3 sm:grid-cols-5">
      <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] p-3">
        <p className="text-[11px] uppercase tracking-wide text-[var(--muted-foreground)]">
          Entries
        </p>
        <p className="mt-1 text-lg font-semibold tabular-nums">{summary.count}</p>
      </div>
      <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] p-3">
        <p className="text-[11px] uppercase tracking-wide text-[var(--muted-foreground)]">
          Inflow
        </p>
        <p className="mt-1 text-lg font-semibold tabular-nums text-[var(--primary)]">
          {formatMoney(summary.inflow, {
            currency,
            mode: numberMode,
            masked: privacyMode,
          })}
        </p>
      </div>
      <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] p-3">
        <p className="text-[11px] uppercase tracking-wide text-[var(--muted-foreground)]">
          Outflow
        </p>
        <p className="mt-1 text-lg font-semibold tabular-nums text-[var(--destructive)]">
          {formatMoney(summary.outflow, {
            currency,
            mode: numberMode,
            masked: privacyMode,
          })}
        </p>
      </div>
      <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] p-3">
        <p className="text-[11px] uppercase tracking-wide text-[var(--muted-foreground)]">
          Invested
        </p>
        <p className="mt-1 text-lg font-semibold tabular-nums text-[var(--chart-1)]">
          {formatMoney(summary.invested, {
            currency,
            mode: numberMode,
            masked: privacyMode,
          })}
        </p>
      </div>
      <div className="col-span-2 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] p-3 sm:col-span-1">
        <p className="text-[11px] uppercase tracking-wide text-[var(--muted-foreground)]">
          Net Flow
        </p>
        <p className="mt-1 text-lg font-semibold tabular-nums text-[var(--foreground)]">
          {formatMoney(summary.net, {
            currency,
            mode: numberMode,
            signed: true,
            masked: privacyMode,
          })}
        </p>
      </div>
    </section>
  );
}
