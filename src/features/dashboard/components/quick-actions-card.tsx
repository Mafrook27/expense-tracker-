"use client";

import Link from "next/link";
import { ArrowUpRight, Camera, Coins, Upload } from "lucide-react";
import type { TransactionType } from "@/shared/lib/format";

interface QuickActionsCardProps {
  onOpenEntry: (type: TransactionType) => void;
}

export function QuickActionsCard({ onOpenEntry }: QuickActionsCardProps) {
  return (
    <section aria-label="Quick add">
      <h2 className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
        Quick Add
      </h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => onOpenEntry("EXPENSE")}
          className="flex flex-col items-center justify-center gap-2 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] px-3 py-4 text-xs font-medium text-[var(--foreground)] transition-colors hover:border-[var(--primary)]/40 hover:bg-[var(--secondary)]/50"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-red-500/10 text-[var(--destructive)]">
            <ArrowUpRight className="h-4 w-4" />
          </span>
          <span>Expense</span>
        </button>

        <Link
          href="/assets?new=1"
          className="flex flex-col items-center justify-center gap-2 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] px-3 py-4 text-xs font-medium text-[var(--foreground)] transition-colors hover:border-[var(--primary)]/40 hover:bg-[var(--secondary)]/50"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-500/10 text-[var(--chart-1)]">
            <Coins className="h-4 w-4" />
          </span>
          <span>Asset</span>
        </Link>

        <Link
          href="/wealth-insights?tab=snapshots&new=1"
          className="flex flex-col items-center justify-center gap-2 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] px-3 py-4 text-xs font-medium text-[var(--foreground)] transition-colors hover:border-[var(--primary)]/40 hover:bg-[var(--secondary)]/50"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-500/10 text-[var(--chart-3)]">
            <Camera className="h-4 w-4" />
          </span>
          <span>Snapshot</span>
        </Link>

        <a
          href="/api/export?format=csv"
          className="flex flex-col items-center justify-center gap-2 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] px-3 py-4 text-xs font-medium text-[var(--foreground)] transition-colors hover:border-[var(--primary)]/40 hover:bg-[var(--secondary)]/50"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-foreground)]">
            <Upload className="h-4 w-4" />
          </span>
          <span>Export</span>
        </a>
      </div>
    </section>
  );
}
