"use client";

import React from "react";
import Link from "next/link";
import { HiArrowPath, HiExclamationTriangle, HiHome } from "react-icons/hi2";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--background)] px-4">
      <div className="surface-clay w-full max-w-md rounded-2xl p-6 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--terracotta-soft)] text-[var(--terracotta)]">
          <HiExclamationTriangle className="h-6 w-6" />
        </span>
        <h1 className="mt-4 font-display text-2xl text-[var(--foreground)]">
          Something hit a snag
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[var(--muted-foreground)]">
          {error.message || "We could not load this ledger view right now."}
        </p>
        <div className="mt-5 flex items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-medium text-[var(--primary-foreground)] hover:opacity-95"
          >
            <HiArrowPath className="h-3.5 w-3.5" />
            Try again
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-2 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--secondary)]"
          >
            <HiHome className="h-3.5 w-3.5" />
            Overview
          </Link>
        </div>
      </div>
    </div>
  );
}
