"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  HiOutlineCheck,
  HiOutlineMagnifyingGlass,
} from "react-icons/hi2";
import {
  INDIAN_BANKS_CATALOG,
  INDIAN_BANK_CATEGORY_LABELS,
  type IndianBankCategory,
  type IndianBankEntry,
} from "@/shared/data/indian-banks";
import { BankLogoBadge } from "@/shared/ui/bank-logo";

type FilterTab = "popular" | "public" | "private" | "payments" | "all";

const FILTER_TABS: { id: FilterTab; label: string }[] = [
  { id: "popular", label: "Popular" },
  { id: "public", label: "Public" },
  { id: "private", label: "Private" },
  { id: "payments", label: "Payments" },
  { id: "all", label: "All (87)" },
];

export function BankSelectorList({
  selectedSlug,
  onSelectBank,
  onManualEntry,
}: {
  selectedSlug: string | null;
  onSelectBank: (bank: IndianBankEntry) => void;
  onManualEntry: (prefillQuery: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterTab>("popular");
  const [banks, setBanks] = useState<IndianBankEntry[]>(INDIAN_BANKS_CATALOG);
  const fetchedRef = useRef(false);

  const ensureLiveBanks = async () => {
    if (fetchedRef.current) return;
    fetchedRef.current = true;
    try {
      const res = await fetch("/api/banks");
      if (res.ok) {
        const json = (await res.json()) as { banks?: IndianBankEntry[] };
        if (Array.isArray(json.banks) && json.banks.length > 0) {
          setBanks(json.banks);
        }
      }
    } catch {
      // keep bundled 87-bank catalog cleanly
    }
  };

  const filteredBanks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return banks.filter((b) => {
      if (q) {
        const matchesQuery =
          b.name.toLowerCase().includes(q) ||
          b.slug.includes(q) ||
          b.aliases?.some((a) => a.toLowerCase().includes(q));
        if (!matchesQuery) return false;
      } else {
        if (filter === "popular" && !b.popular) return false;
        if (filter !== "popular" && filter !== "all") {
          const cat: IndianBankCategory = filter;
          if (b.category !== cat) return false;
        }
      }
      return true;
    });
  }, [banks, query, filter]);

  return (
    <div className="space-y-3">
      {/* Search Bar */}
      <div className="relative">
        <HiOutlineMagnifyingGlass className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
        <input
          type="search"
          autoFocus
          value={query}
          onFocus={ensureLiveBanks}
          onChange={(e) => {
            ensureLiveBanks();
            setQuery(e.target.value);
          }}
          placeholder="Search Indian banks — HDFC, SBI, IOB, Axis..."
          className="w-full rounded-xl border border-[var(--input)] bg-[var(--background)] py-2 pr-3 pl-9 text-sm text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
        />
      </div>

      {/* Compact 5-Pill Filter */}
      {!query ? (
        <div className="flex flex-wrap gap-1.5">
          {FILTER_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                ensureLiveBanks();
                setFilter(t.id);
              }}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                filter === t.id
                  ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                  : "bg-[var(--secondary)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      ) : null}

      {/* Clean Single Scroll 2-Column List */}
      <div className="max-h-[268px] overflow-y-auto pr-1">
        {filteredBanks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--background)]/60 p-6 text-center text-xs text-[var(--muted-foreground)]">
            No bank matching &ldquo;{query.trim()}&rdquo;.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {filteredBanks.map((bank) => {
              const isSelected = selectedSlug === bank.slug;
              return (
                <button
                  key={bank.slug}
                  type="button"
                  onClick={() => onSelectBank(bank)}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors ${
                    isSelected
                      ? "border-[var(--primary)] bg-[var(--accent)]/60"
                      : "border-[var(--border)] bg-[var(--background)]/55 hover:border-[var(--primary)]/40 hover:bg-[var(--card)]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <BankLogoBadge
                      bankSlug={bank.slug}
                      institution={bank.name}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-[var(--foreground)]">
                        {bank.name}
                      </p>
                      <p className="truncate text-[10px] text-[var(--muted-foreground)]">
                        {INDIAN_BANK_CATEGORY_LABELS[bank.category]}
                      </p>
                    </div>
                  </div>
                  {isSelected ? (
                    <HiOutlineCheck className="h-3.5 w-3.5 shrink-0 text-[var(--primary)]" />
                  ) : null}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Manual fallback link */}
      <div className="flex justify-end border-t border-[var(--border)] pt-2.5">
        <button
          type="button"
          onClick={() => onManualEntry(query.trim())}
          className="text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--primary)]"
        >
          Not listed? Enter bank manually →
        </button>
      </div>
    </div>
  );
}
