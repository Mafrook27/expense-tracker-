import React from "react";
import { cn } from "@/shared/lib/cn";

export function SkeletonBlock({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("skeleton-shimmer rounded-md", className)}
    />
  );
}

export function KpiCardSkeleton() {
  return (
    <div className="surface-clay rounded-xl p-5">
      <SkeletonBlock className="h-3 w-24" />
      <SkeletonBlock className="mt-3 h-8 w-40" />
      <SkeletonBlock className="mt-2.5 h-3 w-32" />
    </div>
  );
}

export function ChartCardSkeleton({ heightClass = "h-48" }: { heightClass?: string }) {
  return (
    <div className="surface-clay rounded-xl p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-2">
          <SkeletonBlock className="h-4 w-32" />
          <SkeletonBlock className="h-3 w-48" />
        </div>
        <SkeletonBlock className="h-7 w-24 rounded-full" />
      </div>
      <SkeletonBlock className={cn("mt-4 w-full rounded-lg", heightClass)} />
    </div>
  );
}

export function ListCardSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="surface-clay rounded-xl p-5">
      <div className="flex items-center justify-between">
        <SkeletonBlock className="h-4 w-36" />
        <SkeletonBlock className="h-6 w-16 rounded-full" />
      </div>
      <div className="mt-4 space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="flex items-center justify-between rounded-lg border border-[var(--border)]/60 px-3 py-2.5"
          >
            <div className="flex items-center gap-3">
              <SkeletonBlock className="h-8 w-8 rounded-lg" />
              <div className="space-y-1.5">
                <SkeletonBlock className="h-3.5 w-32" />
                <SkeletonBlock className="h-2.5 w-20" />
              </div>
            </div>
            <SkeletonBlock className="h-4 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function PageShellSkeleton() {
  return (
    <div className="flex h-dvh w-full overflow-hidden overscroll-none bg-[var(--background)] md:gap-4 md:p-3">
      {/* Desktop sidebar skeleton */}
      <aside className="dock-shadow hidden h-full w-[252px] shrink-0 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 md:block">
        <SkeletonBlock className="h-12 w-full rounded-xl" />
        <SkeletonBlock className="mt-4 h-10 w-full rounded-xl" />
        <div className="mt-6 space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <SkeletonBlock key={i} className="h-9 w-full rounded-lg" />
          ))}
        </div>
        <SkeletonBlock className="mt-8 h-3 w-16" />
        <div className="mt-2.5 space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonBlock key={i} className="h-8 w-full rounded-lg" />
          ))}
        </div>
      </aside>

      {/* Main area skeleton */}
      <div className="flex h-full min-w-0 flex-1 flex-col gap-3 overflow-hidden">
        <div className="surface-glass z-20 flex h-12 shrink-0 items-center justify-end gap-2 border-b px-6 md:rounded-2xl md:border">
          <SkeletonBlock className="h-7 w-7 rounded-md" />
          <SkeletonBlock className="h-7 w-7 rounded-md" />
          <SkeletonBlock className="h-7 w-16 rounded-md" />
          <SkeletonBlock className="h-7 w-14 rounded-md" />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
          <main className="mx-auto w-full max-w-6xl space-y-5 px-4 py-4 sm:px-6 md:px-2 md:py-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-2">
              <SkeletonBlock className="h-8 w-44" />
              <SkeletonBlock className="h-3.5 w-64" />
            </div>
            <SkeletonBlock className="h-9 w-28 rounded-lg" />
          </div>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-8">
              <ChartCardSkeleton heightClass="h-52" />
              <ListCardSkeleton rows={4} />
            </div>
            <div className="space-y-5 lg:col-span-4">
              <KpiCardSkeleton />
              <ChartCardSkeleton heightClass="h-44" />
            </div>
          </div>
        </main>
        </div>
      </div>
    </div>
  );
}
