import { cn } from "@/shared/lib/cn";

export function ChartSkeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "w-full animate-pulse rounded-[var(--radius)] bg-[var(--secondary)]",
        className
      )}
    />
  );
}
