"use client";

import { BRAND } from "@/shared/config/brand";

interface BrandLogoProps {
  compact?: boolean;
  size?: "sm" | "md";
}

export function BrandLogo({ compact = false, size = "md" }: BrandLogoProps) {
  const iconBoxClass =
    size === "sm" ? "h-7 w-7 rounded-lg" : "h-8 w-8 rounded-xl";
  const textClass = size === "sm" ? "text-xl" : "text-2xl";

  return (
    <span className="group/logo inline-flex items-center gap-2.5 select-none">
      <span
        aria-hidden="true"
        className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-[var(--primary)] shadow-sm transition-transform duration-200 group-hover/logo:-rotate-3 group-hover/logo:scale-105 ${iconBoxClass}`}
      >
        <svg
          viewBox="0 0 32 32"
          fill="none"
          className="h-full w-full"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Subtle top inner gloss */}
          <rect
            x="1"
            y="1"
            width="30"
            height="30"
            rx="9"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1"
          />

          {/* Three breathing ledger bars */}
          <rect
            x="7"
            y="16.5"
            width="4"
            height="8.5"
            rx="2"
            fill="rgba(255,255,255,0.78)"
            className="animate-outlay-bar-1"
          />
          <rect
            x="13.5"
            y="12"
            width="4"
            height="13"
            rx="2"
            fill="rgba(255,255,255,0.92)"
            className="animate-outlay-bar-2"
          />
          <rect
            x="20"
            y="8"
            width="4"
            height="17"
            rx="2"
            fill="#FFFFFF"
            className="animate-outlay-bar-3"
          />

          {/* Terracotta beacon spark */}
          <circle
            cx="24.5"
            cy="7"
            r="2.4"
            fill="#E07A5F"
            className="animate-outlay-spark"
          />
        </svg>
      </span>

      {!compact ? (
        <span className="flex items-baseline gap-0.5 leading-none">
          <span
            className={`font-display tracking-tight text-[var(--foreground)] ${textClass}`}
          >
            {BRAND.name}
          </span>
          <span className={`font-display text-[var(--primary)] ${textClass}`}>
            {BRAND.wordmarkDot}
          </span>
        </span>
      ) : null}
    </span>
  );
}
