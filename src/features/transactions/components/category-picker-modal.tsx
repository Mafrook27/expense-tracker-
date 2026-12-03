"use client";

import React, { useMemo, useState } from "react";
import { ModalPortal } from "@/shared/ui/modal-portal";
import type { IconType } from "react-icons";
import {
  HiBanknotes,
  HiBolt,
  HiChartPie,
  HiCreditCard,
  HiFilm,
  HiGlobeAlt,
  HiHeart,
  HiHome,
  HiOutlineAdjustmentsHorizontal,
  HiOutlineMagnifyingGlass,
  HiOutlineXMark,
  HiReceiptPercent,
  HiShieldCheck,
  HiShoppingBag,
  HiShoppingCart,
  HiSparkles,
  HiTruck,
  HiAcademicCap,
  HiArrowsRightLeft,
  HiArrowPathRoundedSquare,
  HiDocumentText,
  HiCalculator,
} from "react-icons/hi2";
import { CATEGORY_META, type TransactionType } from "@/shared/lib/format";

const CATEGORY_ICON_MAP: Record<string, IconType> = {
  RENTAL: HiHome,
  FOOD: HiSparkles,
  GROCERIES: HiShoppingCart,
  TRANSPORT: HiTruck,
  HEALTHCARE: HiHeart,
  EDUCATION: HiAcademicCap,
  INSURANCE: HiShieldCheck,
  EMI_LOANS: HiCreditCard,
  LOAN_INTEREST: HiReceiptPercent,
  ENTERTAINMENT: HiFilm,
  UTILITIES: HiBolt,
  SHOPPING: HiShoppingBag,
  INVESTMENT: HiChartPie,
  TRAVEL: HiGlobeAlt,
  SUBSCRIPTIONS: HiArrowPathRoundedSquare,
  PERSONAL_CARE: HiSparkles,
  TRANSFERS: HiArrowsRightLeft,
  CREDIT_CARD_PAYMENT: HiCreditCard,
  TAXES: HiDocumentText,
  CASH_WITHDRAWAL: HiBanknotes,
  CHILDCARE: HiHeart,
  SALARY: HiBanknotes,
  DIVIDEND: HiCalculator,
};

export function CategoryIconBadge({
  categoryKey,
  size = "md",
}: {
  categoryKey: string;
  size?: "sm" | "md";
}) {
  const meta = CATEGORY_META[categoryKey] ?? CATEGORY_META.OTHER;
  const Icon = CATEGORY_ICON_MAP[categoryKey] ?? HiChartPie;

  return (
    <span
      style={{ backgroundColor: meta.color }}
      className={`inline-flex shrink-0 items-center justify-center rounded-full text-white shadow-2xs ${
        size === "sm" ? "h-5 w-5" : "h-8 w-8"
      }`}
    >
      <Icon className={size === "sm" ? "h-3 w-3" : "h-4 w-4"} />
    </span>
  );
}

export function CategoryPickerModal({
  open,
  type,
  selected,
  onSelect,
  onClose,
}: {
  open: boolean;
  type: TransactionType;
  selected: string;
  onSelect: (categoryKey: string) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return Object.entries(CATEGORY_META)
      .filter(([, meta]) => meta.types.includes(type))
      .filter(([, meta]) => (!q ? true : meta.label.toLowerCase().includes(q)));
  }, [type, query]);

  if (!open) return null;

  return (
    <ModalPortal>
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="fixed inset-0 z-[110] flex items-end justify-center bg-black/45 p-3 backdrop-blur-[3px] sm:items-center sm:p-4"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pick a category"
          className="surface-clay max-h-[85dvh] w-full max-w-2xl overflow-hidden rounded-2xl p-4 sm:p-5"
        >
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl text-[var(--foreground)]">
            Pick a category
          </h2>

          <div className="flex items-center gap-1.5">
            {searchOpen ? (
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search category..."
                autoFocus
                className="w-40 rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-1 text-xs outline-none focus:border-[var(--ring)]"
              />
            ) : null}
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Search categories"
              className="rounded-lg border border-[var(--border)] bg-[var(--background)] p-1.5 text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            >
              <HiOutlineMagnifyingGlass className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                onSelect("OTHER");
                onClose();
              }}
              title="Use Other category"
              className="rounded-lg border border-[var(--border)] bg-[var(--background)] p-1.5 text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            >
              <HiOutlineAdjustmentsHorizontal className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close category picker"
              className="rounded-lg p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--secondary)]"
            >
              <HiOutlineXMark className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-4 grid max-h-[60vh] grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3">
          {items.map(([key, meta]) => {
            const isSelected = key === selected;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  onSelect(key);
                  onClose();
                }}
                className={`flex flex-col items-center justify-center gap-2 rounded-xl border px-3 py-4 text-center transition-all hover:-translate-y-0.5 ${
                  isSelected
                    ? "border-[var(--primary)] bg-[var(--accent)]/80 shadow-xs"
                    : "border-[var(--border)] bg-[var(--background)]/65 hover:border-[var(--primary)]/40 hover:bg-[var(--card)]"
                }`}
              >
                <CategoryIconBadge categoryKey={key} />
                <span className="text-xs font-medium text-[var(--foreground)]">
                  {meta.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
    </ModalPortal>
  );
}
