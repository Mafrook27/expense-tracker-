"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  HiOutlineCheck,
  HiOutlineChevronDown,
  HiOutlineMagnifyingGlass,
  HiOutlinePencilSquare,
} from "react-icons/hi2";
import {
  INDIAN_BANKS_CATALOG,
  INDIAN_BANK_CATEGORY_LABELS,
  type IndianBankCategory,
  type IndianBankEntry,
} from "@/shared/data/indian-banks";
import { BankLogoBadge } from "@/shared/ui/bank-logo";

type FilterTab = "popular" | "all" | IndianBankCategory;

const FILTER_TABS: { id: FilterTab; label: string }[] = [
  { id: "popular", label: "Popular" },
  { id: "all", label: "All (87)" },
  { id: "public", label: "Public" },
  { id: "private", label: "Private" },
  { id: "payments", label: "Payments" },
  { id: "small-finance", label: "Small Finance" },
  { id: "foreign", label: "Foreign" },
];

export function BankPicker({
  institution,
  bankSlug,
  onSelectBank,
  onCustomInstitution,
}: {
  institution: string;
  bankSlug: string | null;
  onSelectBank: (bank: IndianBankEntry) => void;
  onCustomInstitution: (name: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [customMode, setCustomMode] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterTab>("popular");
  const [banks, setBanks] = useState<IndianBankEntry[]>(INDIAN_BANKS_CATALOG);
  const fetchedLiveRef = useRef(false);

  const selectedBank = useMemo(() => {
    if (bankSlug) {
      return banks.find((b) => b.slug === bankSlug) ?? null;
    }
    if (!institution) return null;
    const low = institution.trim().toLowerCase();
    return (
      banks.find(
        (b) =>
          b.name.toLowerCase() === low ||
          b.aliases?.some((al) => al.toLowerCase() === low)
      ) ?? null
    );
  }, [banks, bankSlug, institution]);

  const handleToggleOpen = async () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen && !fetchedLiveRef.current) {
      fetchedLiveRef.current = true;
      try {
        const res = await fetch("/api/banks");
        if (res.ok) {
          const json = (await res.json()) as { banks?: IndianBankEntry[] };
          if (Array.isArray(json.banks) && json.banks.length > 0) {
            setBanks(json.banks);
          }
        }
      } catch {
        // retain bundled 87-bank catalog cleanly
      }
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
        if (filter !== "popular" && filter !== "all" && b.category !== filter) {
          return false;
        }
      }
      return true;
    });
  }, [banks, query, filter]);

  if (customMode) {
    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[var(--muted-foreground)]">
            Custom Institution
          </span>
          <button
            type="button"
            onClick={() => {
              setCustomMode(false);
              setOpen(true);
            }}
            className="text-[11px] font-medium text-[var(--primary)] hover:underline"
          >
            Choose from Indian Banks list
          </button>
        </div>
        <input
          type="text"
          required
          placeholder="Enter bank or co-op name..."
          value={institution}
          onChange={(e) => onCustomInstitution(e.target.value)}
          className="w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
        />
      </div>
    );
  }

  return (
    <div className="relative space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-[var(--muted-foreground)]">
          Indian Bank
        </span>
        <button
          type="button"
          onClick={() => setCustomMode(true)}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
        >
          <HiOutlinePencilSquare className="h-3 w-3" />
          Custom bank
        </button>
      </div>

      <button
        type="button"
        onClick={handleToggleOpen}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2.5 rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-left transition-colors hover:border-[var(--primary)]/50 focus:border-[var(--ring)] focus:outline-none"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <BankLogoBadge
            bankSlug={selectedBank?.slug ?? bankSlug}
            institution={selectedBank?.name ?? institution}
            size="sm"
          />
          <div className="min-w-0">
            {selectedBank || institution ? (
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-medium text-[var(--foreground)]">
                  {selectedBank?.name ?? institution}
                </span>
                {selectedBank ? (
                  <span className="rounded bg-[var(--secondary)] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[var(--muted-foreground)]">
                    {selectedBank.slug}
                  </span>
                ) : null}
              </div>
            ) : (
              <span className="text-sm text-[var(--muted-foreground)]">
                Select bank (HDFC, SBI, IOB, Axis...)
              </span>
            )}
          </div>
        </div>
        <HiOutlineChevronDown
          className={`h-4 w-4 shrink-0 text-[var(--muted-foreground)] transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open ? (
        <div className="surface-clay absolute right-0 left-0 z-30 mt-1 overflow-hidden rounded-xl border bg-[var(--popover)] shadow-xl">
          {/* Search input */}
          <div className="border-b border-[var(--border)] p-2.5">
            <div className="relative">
              <HiOutlineMagnifyingGlass className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted-foreground)]" />
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by bank name or IFSC code (e.g. sbin, hdfc, iob)..."
                className="w-full rounded-lg border border-[var(--input)] bg-[var(--background)] py-1.5 pr-3 pl-8 text-xs text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
              />
            </div>

            {!query ? (
              <div className="mt-2 flex flex-wrap gap-1">
                {FILTER_TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setFilter(t.id)}
                    className={`rounded-full px-2 py-0.5 text-[10px] font-medium transition-colors ${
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
          </div>

          {/* Bank list */}
          <div className="max-h-56 divide-y divide-[var(--border)]/60 overflow-y-auto">
            {filteredBanks.length === 0 ? (
              <div className="p-4 text-center text-xs text-[var(--muted-foreground)]">
                No matching bank found.{" "}
                <button
                  type="button"
                  onClick={() => {
                    onCustomInstitution(query.trim());
                    setCustomMode(true);
                    setOpen(false);
                  }}
                  className="font-medium text-[var(--primary)] underline"
                >
                  Use &ldquo;{query.trim() || "Custom"}&rdquo;
                </button>
              </div>
            ) : (
              filteredBanks.map((bank) => {
                const isSelected = selectedBank?.slug === bank.slug;
                return (
                  <button
                    key={bank.slug}
                    type="button"
                    onClick={() => {
                      onSelectBank(bank);
                      setOpen(false);
                      setQuery("");
                    }}
                    className={`flex w-full items-center justify-between gap-2.5 px-3 py-2 text-left transition-colors hover:bg-[var(--secondary)]/80 ${
                      isSelected ? "bg-[var(--accent)]/60" : ""
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <BankLogoBadge bankSlug={bank.slug} institution={bank.name} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[var(--foreground)]">
                          {bank.name}
                        </p>
                        <p className="text-[10px] text-[var(--muted-foreground)]">
                          {INDIAN_BANK_CATEGORY_LABELS[bank.category]} ·{" "}
                          <span className="font-mono uppercase">{bank.slug}</span>
                        </p>
                      </div>
                    </div>
                    {isSelected ? (
                      <HiOutlineCheck className="h-4 w-4 shrink-0 text-[var(--primary)]" />
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
