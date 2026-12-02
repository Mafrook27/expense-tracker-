"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SectionTabItem } from "@/shared/config/navigation";

export function SectionTabs({ tabs }: { tabs: readonly SectionTabItem[] }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Section navigation"
      className="flex items-center gap-6 border-b border-[var(--border)]"
    >
      {tabs.map((tab) => {
        const active = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`relative pb-2.5 text-sm font-medium transition-colors ${
              active
                ? "text-[var(--foreground)]"
                : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            }`}
          >
            {tab.label}
            {active ? (
              <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[var(--primary)]" />
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
