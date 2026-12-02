"use client";

import { Download, Plus, RefreshCw } from "lucide-react";
import type { TransactionType } from "@/shared/lib/format";
import { CardRoot } from "@/shared/ui/card";

interface QuickActionsCardProps {
  onOpenEntry: (type: TransactionType) => void;
  onResetSample: () => void;
  resetting: boolean;
}

export function QuickActionsCard({
  onOpenEntry,
  onResetSample,
  resetting,
}: QuickActionsCardProps) {
  return (
    <CardRoot className="p-4">
      <h2 className="text-xs font-medium uppercase tracking-wider text-[var(--muted-foreground)]">
        Quick Actions
      </h2>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onOpenEntry("EXPENSE")}
          className="flex items-center justify-center gap-1.5 rounded-[var(--radius)] bg-[var(--primary)] px-3 py-2 text-xs font-medium text-[var(--primary-foreground)] hover:opacity-90"
        >
          <Plus className="h-3.5 w-3.5" />
          Log Expense
        </button>
        <button
          type="button"
          onClick={() => onOpenEntry("INCOME")}
          className="flex items-center justify-center gap-1.5 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--secondary)]"
        >
          <Plus className="h-3.5 w-3.5" />
          Log Income
        </button>
        <a
          href="/api/export?format=csv"
          className="flex items-center justify-center gap-1.5 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--secondary)]"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </a>
        <button
          type="button"
          onClick={onResetSample}
          disabled={resetting}
          className="flex items-center justify-center gap-1.5 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs font-medium text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)] disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${resetting ? "animate-spin" : ""}`} />
          Reset Demo
        </button>
      </div>
    </CardRoot>
  );
}
