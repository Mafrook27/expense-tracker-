"use client";

import Link from "next/link";
import {
  HiArrowDownTray,
  HiArrowUpRight,
  HiBanknotes,
  HiCamera,
  HiOutlineArrowDownTray,
  HiOutlineArrowUpRight,
  HiOutlineBanknotes,
  HiOutlineCamera,
} from "react-icons/hi2";
import type { TransactionType } from "@/shared/lib/format";
import { SwapIcon } from "@/shared/ui/swap-icon";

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
          className="group surface-clay-interactive flex flex-col items-center justify-center gap-2 rounded-2xl px-3 py-4 text-center active:scale-[0.98]"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--terracotta-soft)] text-[var(--terracotta)] transition-transform duration-200 group-hover:scale-105">
            <SwapIcon
              outline={HiOutlineArrowUpRight}
              solid={HiArrowUpRight}
              className="h-4 w-4"
            />
          </span>
          <div>
            <p className="text-xs font-semibold text-[var(--foreground)]">Expense</p>
            <p className="text-[10px] text-[var(--muted-foreground)]">Log outflow</p>
          </div>
        </button>

        <Link
          href="/assets?new=1"
          className="group surface-clay-interactive flex flex-col items-center justify-center gap-2 rounded-2xl px-3 py-4 text-center active:scale-[0.98]"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-500/12 text-[#1E4D8C] transition-transform duration-200 group-hover:scale-105 dark:text-[#5A8FD6]">
            <SwapIcon
              outline={HiOutlineBanknotes}
              solid={HiBanknotes}
              className="h-4 w-4"
            />
          </span>
          <div>
            <p className="text-xs font-semibold text-[var(--foreground)]">Asset</p>
            <p className="text-[10px] text-[var(--muted-foreground)]">Add holding</p>
          </div>
        </Link>

        <Link
          href="/wealth-insights?tab=snapshots&new=1"
          className="group surface-clay-interactive flex flex-col items-center justify-center gap-2 rounded-2xl px-3 py-4 text-center active:scale-[0.98]"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-500/12 text-[#B7791F] transition-transform duration-200 group-hover:scale-105 dark:text-[#D4A030]">
            <SwapIcon
              outline={HiOutlineCamera}
              solid={HiCamera}
              className="h-4 w-4"
            />
          </span>
          <div>
            <p className="text-xs font-semibold text-[var(--foreground)]">Snapshot</p>
            <p className="text-[10px] text-[var(--muted-foreground)]">Save net worth</p>
          </div>
        </Link>

        <a
          href="/api/export?format=csv"
          className="group surface-clay-interactive flex flex-col items-center justify-center gap-2 rounded-2xl px-3 py-4 text-center active:scale-[0.98]"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-foreground)] transition-transform duration-200 group-hover:scale-105">
            <SwapIcon
              outline={HiOutlineArrowDownTray}
              solid={HiArrowDownTray}
              className="h-4 w-4"
            />
          </span>
          <div>
            <p className="text-xs font-semibold text-[var(--foreground)]">Export</p>
            <p className="text-[10px] text-[var(--muted-foreground)]">Download CSV</p>
          </div>
        </a>
      </div>
    </section>
  );
}
