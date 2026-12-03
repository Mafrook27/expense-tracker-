"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, Sparkles, X } from "lucide-react";
import type { DashboardQuickFix } from "@/features/dashboard/types";

export function QuickFixesCard({ fixes }: { fixes: DashboardQuickFix[] }) {
  const [dismissedIds, setDismissedIds] = useState<Record<string, boolean>>({});

  const visibleFixes = fixes.filter((f) => !dismissedIds[f.id]);
  if (visibleFixes.length === 0) return null;

  return (
    <section aria-label="A few quick fixes" className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--secondary)] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--foreground)]">
          A Few Quick Fixes
        </span>
      </div>

      <div className="space-y-2.5">
        {visibleFixes.map((fix) => {
          const isWarn = fix.severity === "warning";
          return (
            <div
              key={fix.id}
              className="surface-clay flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3.5"
            >
              <div className="flex min-w-[220px] flex-1 items-start gap-3">
                <span
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                    isWarn
                      ? "bg-amber-500/15 text-[#B7791F] dark:text-[#FCBB00]"
                      : "bg-[var(--accent)] text-[var(--accent-foreground)]"
                  }`}
                >
                  {isWarn ? (
                    <AlertTriangle className="h-4 w-4" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--foreground)]">
                    {fix.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                    {fix.description}
                  </p>
                </div>
              </div>

              <div className="ml-auto flex shrink-0 items-center gap-2">
                <Link
                  href={fix.href}
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-1.5 text-xs font-semibold text-[var(--foreground)] transition-colors hover:bg-[var(--secondary)]"
                >
                  {fix.actionLabel} →
                </Link>
                <button
                  type="button"
                  aria-label={`Dismiss ${fix.title}`}
                  onClick={() =>
                    setDismissedIds((prev) => ({ ...prev, [fix.id]: true }))
                  }
                  className="rounded-lg p-1.5 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
