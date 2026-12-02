import React from "react";
import { cn } from "@/shared/lib/cn";

export function CardRoot({
  className,
  children,
  interactive = false,
}: {
  className?: string;
  children: React.ReactNode;
  interactive?: boolean;
}) {
  return (
    <section
      className={cn(
        "rounded-xl p-5",
        interactive ? "surface-clay-interactive" : "surface-clay",
        className
      )}
    >
      {children}
    </section>
  );
}

export function CardHeader({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-2.5", className)}>
      {children}
    </div>
  );
}

export function CardTitle({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <h2
      className={cn(
        "font-editorial text-lg font-semibold tracking-tight text-[var(--foreground)]",
        className
      )}
    >
      {children}
    </h2>
  );
}

export function CardDescription({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <p className={cn("text-xs leading-relaxed text-[var(--muted-foreground)]", className)}>
      {children}
    </p>
  );
}

export function CardBody({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={cn("mt-3.5", className)}>{children}</div>;
}
