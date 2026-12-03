"use client";

import React from "react";

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative grid h-dvh w-full place-items-center overflow-x-hidden overflow-y-auto overscroll-none bg-[var(--background)] px-4 py-3">
      {/* Subtle ambient paper warmth (no corner icons) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 hidden md:block"
      >
        <div className="absolute -top-36 -left-36 h-96 w-96 rounded-full bg-[var(--primary)]/[0.06] blur-3xl" />
        <div className="absolute -right-36 -bottom-36 h-96 w-96 rounded-full bg-[var(--terracotta)]/[0.06] blur-3xl" />
      </div>

      <main className="animate-page-enter relative z-10 w-full max-w-sm">
        {children}
      </main>
    </div>
  );
}
