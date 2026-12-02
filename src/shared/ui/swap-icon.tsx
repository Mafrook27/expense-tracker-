"use client";

import React from "react";
import type { IconType } from "react-icons";
import { cn } from "@/shared/lib/cn";

export function SwapIcon({
  outline: OutlineIcon,
  solid: SolidIcon,
  active = false,
  className = "h-4 w-4 shrink-0",
}: {
  outline: IconType;
  solid: IconType;
  active?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "relative inline-flex items-center justify-center transition-transform duration-150 group-hover:scale-105",
        className
      )}
    >
      <OutlineIcon
        aria-hidden="true"
        className={cn(
          "h-full w-full transition-opacity duration-150",
          active ? "opacity-0" : "opacity-100 group-hover:opacity-0"
        )}
      />
      <SolidIcon
        aria-hidden="true"
        className={cn(
          "absolute inset-0 h-full w-full transition-opacity duration-150",
          active ? "opacity-100" : "opacity-0 group-hover:opacity-100"
        )}
      />
    </span>
  );
}
