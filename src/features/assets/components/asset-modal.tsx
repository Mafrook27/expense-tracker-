"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import type { IconType } from "react-icons";
import {
  HiArrowTrendingUp,
  HiBanknotes,
  HiBriefcase,
  HiBuildingLibrary,
  HiCpuChip,
  HiCube,
  HiHomeModern,
  HiOutlineArrowTrendingUp,
  HiOutlineBanknotes,
  HiOutlineBriefcase,
  HiOutlineBuildingLibrary,
  HiOutlineBuildingOffice2,
  HiOutlineChevronDown,
  HiOutlineCpuChip,
  HiOutlineCube,
  HiOutlineHomeModern,
  HiOutlineSparkles,
  HiSparkles,
} from "react-icons/hi2";
import { X } from "lucide-react";
import { ModalPortal } from "@/shared/ui/modal-portal";
import { toast } from "sonner";
import { ASSET_CATEGORY_LABELS, formatMoney } from "@/shared/lib/format";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { SwapIcon } from "@/shared/ui/swap-icon";
import type { AssetCategory, AssetItem } from "@/features/assets/types";

interface AssetModalProps {
  open: boolean;
  onClose: () => void;
  editing?: AssetItem | null;
  onSaved: () => void;
}

interface CategoryVisualConfig {
  outline: IconType;
  solid: IconType;
  color: string;
  heroTone: string;
  subTypes: string[];
}

const ASSET_CATEGORY_STYLE: Record<AssetCategory, CategoryVisualConfig> = {
  EQUITY: {
    outline: HiOutlineArrowTrendingUp,
    solid: HiArrowTrendingUp,
    color: "#1E4D8C",
    heroTone:
      "border-blue-500/30 bg-blue-500/[0.04] focus-within:border-[#1E4D8C] dark:focus-within:border-[#5A8FD6]",
    subTypes: ["Index Mutual Fund", "Direct Equity", "Flexi Cap MF", "ETF"],
  },
  DEBT: {
    outline: HiOutlineBuildingLibrary,
    solid: HiBuildingLibrary,
    color: "#246141",
    heroTone:
      "border-[var(--primary)]/35 bg-[var(--accent)]/45 focus-within:border-[var(--primary)]",
    subTypes: ["EPF / VPF", "PPF", "Fixed Deposit", "Debt Fund"],
  },
  REAL_ESTATE: {
    outline: HiOutlineHomeModern,
    solid: HiHomeModern,
    color: "#B7791F",
    heroTone:
      "border-amber-500/35 bg-amber-500/[0.05] focus-within:border-[#B7791F]",
    subTypes: ["Residential Property", "Plot / Land", "Commercial"],
  },
  COMMODITIES: {
    outline: HiOutlineSparkles,
    solid: HiSparkles,
    color: "#C2593F",
    heroTone:
      "border-[var(--terracotta)]/35 bg-[var(--terracotta-soft)]/50 focus-within:border-[var(--terracotta)]",
    subTypes: ["Gold / SGB", "Silver ETF", "Physical Gold"],
  },
  CASH_SAVINGS: {
    outline: HiOutlineBanknotes,
    solid: HiBanknotes,
    color: "#0F766E",
    heroTone:
      "border-teal-600/30 bg-teal-500/[0.04] focus-within:border-teal-600",
    subTypes: ["Liquid Fund", "High-Yield Savings", "Arbitrage Fund"],
  },
  CRYPTO: {
    outline: HiOutlineCpuChip,
    solid: HiCpuChip,
    color: "#5B4A8A",
    heroTone:
      "border-purple-500/30 bg-purple-500/[0.04] focus-within:border-[#5B4A8A]",
    subTypes: ["Bitcoin (BTC)", "Ethereum (ETH)", "Hardware Wallet"],
  },
  ALTERNATIVES: {
    outline: HiOutlineCube,
    solid: HiCube,
    color: "#0369A1",
    heroTone:
      "border-sky-600/30 bg-sky-500/[0.04] focus-within:border-sky-600",
    subTypes: ["REIT / InvIT", "Angel / Startup", "P2P"],
  },
  OTHER: {
    outline: HiOutlineBriefcase,
    solid: HiBriefcase,
    color: "#475569",
    heroTone:
      "border-[var(--border)] bg-[var(--secondary)]/45 focus-within:border-[var(--ring)]",
    subTypes: ["Collectibles", "Other Asset"],
  },
};

const CATEGORIES = Object.entries(ASSET_CATEGORY_LABELS) as [AssetCategory, string][];
const QUICK_BROKERS = ["Zerodha", "Groww", "SBI", "HDFC", "EPFO", "Self-held"];
const QUICK_GEOGRAPHIES = ["India", "USA", "Global"];
const QUICK_TAGS = ["core", "retirement", "emergency", "tax-saving"];

function parseTagList(raw: string): string[] {
  return raw
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

export function AssetModal(props: AssetModalProps) {
  if (!props.open) return null;
  return <AssetModalForm key={props.editing?.id ?? "new-asset"} {...props} />;
}

function AssetModalForm({ onClose, editing, onSaved }: AssetModalProps) {
  const {
    state: { currency, numberMode, privacyMode },
  } = usePreferences();

  const uid = useId();
  const subTypeListId = `${uid}-subtypes`;
  const brokerListId = `${uid}-brokers`;
  const nameInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(editing?.name ?? "");
  const [category, setCategory] = useState<AssetCategory>(
    editing?.category ?? "EQUITY"
  );
  const [subType, setSubType] = useState(
    editing?.subType ?? ASSET_CATEGORY_STYLE.EQUITY.subTypes[0]
  );
  const [investedAmount, setInvestedAmount] = useState(
    editing ? String(editing.investedAmount) : ""
  );
  const [currentValue, setCurrentValue] = useState(
    editing ? String(editing.currentValue) : ""
  );
  const [geography, setGeography] = useState(editing?.geography ?? "India");
  const [institution, setInstitution] = useState(editing?.institution ?? "");
  const [tags, setTags] = useState(editing?.tags ?? "");
  const [detailsOpen, setDetailsOpen] = useState(
    Boolean(
      editing?.tags?.trim() ||
        (editing?.geography && editing.geography.trim() !== "India")
    )
  );
  const [submittingMode, setSubmittingMode] = useState<"close" | "another" | null>(
    null
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const activeStyle = ASSET_CATEGORY_STYLE[category];
  const HeaderIcon = activeStyle.solid;

  const invNum = Number(investedAmount);
  const curNum = Number(currentValue);
  const showPnlPreview =
    investedAmount.trim() !== "" &&
    currentValue.trim() !== "" &&
    Number.isFinite(invNum) &&
    Number.isFinite(curNum) &&
    invNum >= 0 &&
    curNum >= 0;
  const pnlDelta = curNum - invNum;
  const pnlPct = invNum > 0 ? (pnlDelta / invNum) * 100 : 0;

  const activeTagSet = useMemo(() => {
    return new Set(parseTagList(tags).map((t) => t.toLowerCase()));
  }, [tags]);

  const handleCategorySwitch = (nextCat: AssetCategory) => {
    const prevDefaults = ASSET_CATEGORY_STYLE[category].subTypes;
    setCategory(nextCat);
    if (!editing && (!subType.trim() || prevDefaults.includes(subType.trim()))) {
      setSubType(ASSET_CATEGORY_STYLE[nextCat].subTypes[0]);
    }
  };

  const toggleQuickTag = (tag: string) => {
    const existing = parseTagList(tags);
    const exists = existing.some((t) => t.toLowerCase() === tag.toLowerCase());
    const next = exists
      ? existing.filter((t) => t.toLowerCase() !== tag.toLowerCase())
      : [...existing, tag];
    setTags(next.join(", "));
  };

  const submitAsset = async (addAnother: boolean) => {
    if (!name.trim()) {
      toast.error("Enter a holding name");
      nameInputRef.current?.focus();
      return;
    }
    if (!Number.isFinite(invNum) || invNum < 0 || !Number.isFinite(curNum) || curNum < 0) {
      toast.error("Enter valid non-negative amounts");
      return;
    }

    setSubmittingMode(addAnother ? "another" : "close");
    try {
      const payload = {
        name: name.trim(),
        category,
        subType: subType.trim() || activeStyle.subTypes[0],
        investedAmount: invNum,
        currentValue: curNum,
        currency: "INR",
        geography: geography.trim() || "India",
        institution: institution.trim() ? institution.trim() : null,
        tags: tags.trim(),
      };
      const url = editing ? `/api/assets/${editing.id}` : "/api/assets";
      const method = editing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not save asset");

      toast.success(
        editing
          ? "Asset updated"
          : addAnother
            ? "Asset added — ready for next holding"
            : "Asset added"
      );
      onSaved();

      if (addAnother && !editing) {
        setName("");
        setInvestedAmount("");
        setCurrentValue("");
        setTimeout(() => nameInputRef.current?.focus(), 20);
      } else {
        onClose();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSubmittingMode(null);
    }
  };

  return (
    <ModalPortal>
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="fixed inset-0 z-[100] flex items-end justify-center bg-black/45 p-3 backdrop-blur-[3px] sm:items-center sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="asset-modal-title"
      >
        <div className="surface-clay animate-modal-enter max-h-[88dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-2xl p-5 shadow-2xl sm:max-h-[90dvh] sm:p-6">
        {/* Crisp Solid-Icon Header */}
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              style={{ backgroundColor: activeStyle.color }}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white shadow-2xs transition-colors duration-200"
            >
              <HeaderIcon className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2
                id="asset-modal-title"
                className="font-display text-2xl tracking-tight text-[var(--foreground)]"
              >
                {editing ? "Edit Asset" : "Add Asset"}
              </h2>
              <p className="text-xs text-[var(--muted-foreground)]">
                Balances &amp; net worth update automatically.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitAsset(false);
          }}
          className="space-y-4"
        >
          {/* Compact Asset Class Pills with Solid-Circle White Icons */}
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map(([key, label]) => {
              const active = category === key;
              const style = ASSET_CATEGORY_STYLE[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleCategorySwitch(key)}
                  className={`group inline-flex items-center gap-1.5 rounded-full border py-1 pr-2.5 pl-1.5 text-xs font-medium transition-all active:scale-[0.97] ${
                    active
                      ? "border-[var(--primary)] bg-[var(--accent)] text-[var(--accent-foreground)] shadow-2xs"
                      : "border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] hover:bg-[var(--secondary)]"
                  }`}
                >
                  <span
                    style={{ backgroundColor: style.color }}
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white shadow-2xs"
                  >
                    <SwapIcon
                      outline={style.outline}
                      solid={style.solid}
                      active={active}
                      className="h-3 w-3"
                    />
                  </span>
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {/* Sharp Dual Hero Valuation Card */}
          <div className={`rounded-2xl border transition-colors ${activeStyle.heroTone}`}>
            <div className="grid grid-cols-1 divide-y divide-[var(--border)]/70 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
              <label className="block px-4 py-3">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Invested (INR)
                </span>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-display text-2xl leading-none text-[var(--muted-foreground)]">
                    ₹
                  </span>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    required
                    placeholder="0"
                    value={investedAmount}
                    onChange={(e) => setInvestedAmount(e.target.value)}
                    className="no-spinner w-full bg-transparent text-2xl font-semibold tracking-tight tabular-nums text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/40 outline-none"
                  />
                </div>
              </label>

              <div className="px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                    Current Value (INR)
                  </span>
                  {investedAmount.trim() !== "" ? (
                    <button
                      type="button"
                      onClick={() => setCurrentValue(investedAmount)}
                      className="rounded-full bg-[var(--card)]/90 px-2 py-0.5 text-[10px] font-medium text-[var(--primary)] transition-colors hover:bg-[var(--card)]"
                    >
                      = Invested
                    </button>
                  ) : null}
                </div>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-display text-2xl leading-none text-[var(--primary)]">
                    ₹
                  </span>
                  <input
                    aria-label="Current Value (INR)"
                    type="number"
                    step="any"
                    min="0"
                    required
                    placeholder="0"
                    value={currentValue}
                    onChange={(e) => setCurrentValue(e.target.value)}
                    className="no-spinner w-full bg-transparent text-2xl font-semibold tracking-tight tabular-nums text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/40 outline-none"
                  />
                </div>
              </div>
            </div>

            {showPnlPreview ? (
              <div className="flex items-center justify-between border-t border-[var(--border)]/70 px-4 py-2 text-xs">
                <span className="font-medium text-[var(--muted-foreground)]">
                  Unrealized P&amp;L
                </span>
                <div className="flex items-center gap-2 tabular-nums">
                  <span
                    className={`font-semibold ${
                      pnlDelta >= 0
                        ? "text-[var(--primary)]"
                        : "text-[var(--destructive)]"
                    }`}
                  >
                    {formatMoney(pnlDelta, {
                      currency,
                      mode: numberMode,
                      signed: true,
                      masked: privacyMode,
                    })}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      pnlDelta >= 0
                        ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                        : "bg-red-500/12 text-[var(--destructive)]"
                    }`}
                  >
                    {pnlDelta >= 0 ? "+" : ""}
                    {pnlPct.toFixed(1)}%
                  </span>
                </div>
              </div>
            ) : null}
          </div>

          {/* Core Row 1: Holding Name */}
          <label className="block text-xs font-medium text-[var(--muted-foreground)]">
            Holding Name
            <input
              ref={nameInputRef}
              type="text"
              required
              autoFocus
              placeholder="e.g., NIFTYBEES, Parag Parikh Flexi Cap, or PPF Account"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3.5 py-2.5 text-sm text-[var(--foreground)] outline-none transition-colors focus:border-[var(--ring)]"
            />
          </label>

          {/* Core Row 2: Sub-type + Institution */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Sub-type
              <input
                type="text"
                required
                list={subTypeListId}
                placeholder={activeStyle.subTypes[0]}
                value={subType}
                onChange={(e) => setSubType(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2.5 text-xs font-medium text-[var(--foreground)] outline-none transition-colors focus:border-[var(--ring)]"
              />
              <datalist id={subTypeListId}>
                {activeStyle.subTypes.map((preset) => (
                  <option key={preset} value={preset} />
                ))}
              </datalist>
            </label>

            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Institution / Broker
              <div className="relative mt-1.5">
                <HiOutlineBuildingOffice2 className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[var(--muted-foreground)]" />
                <input
                  type="text"
                  list={brokerListId}
                  placeholder="Zerodha, SBI, Groww..."
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  className="w-full rounded-xl border border-[var(--input)] bg-[var(--background)] py-2.5 pr-3 pl-8.5 text-xs font-medium text-[var(--foreground)] outline-none transition-colors focus:border-[var(--ring)]"
                />
              </div>
              <datalist id={brokerListId}>
                {QUICK_BROKERS.map((b) => (
                  <option key={b} value={b} />
                ))}
              </datalist>
            </label>
          </div>

          {/* Single Progressive Disclosure: Geography & Tags */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--background)]/65">
            <button
              type="button"
              onClick={() => setDetailsOpen((prev) => !prev)}
              className="flex w-full items-center justify-between px-3.5 py-2 text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            >
              <span>
                {detailsOpen ? "Geography & tags" : "+ Add geography or tags"}
              </span>
              <HiOutlineChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-150 ${
                  detailsOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {detailsOpen ? (
              <div className="space-y-3 border-t border-[var(--border)] px-3.5 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-[var(--muted-foreground)]">
                    Geography
                  </span>
                  <div className="flex items-center gap-1">
                    {QUICK_GEOGRAPHIES.map((geo) => (
                      <button
                        key={geo}
                        type="button"
                        onClick={() => setGeography(geo)}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                          geography.trim().toLowerCase() === geo.toLowerCase()
                            ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                            : "bg-[var(--secondary)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                        }`}
                      >
                        {geo}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_TAGS.map((t) => {
                      const selected = activeTagSet.has(t);
                      return (
                        <button
                          key={t}
                          type="button"
                          onClick={() => toggleQuickTag(t)}
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-all ${
                            selected
                              ? "border-[var(--primary)] bg-[var(--accent)] text-[var(--accent-foreground)]"
                              : "border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                          }`}
                        >
                          {selected ? `✓ ${t}` : `+ ${t}`}
                        </button>
                      );
                    })}
                  </div>
                  <input
                    aria-label="Tags"
                    type="text"
                    placeholder="core, retirement, emergency"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    className="w-full rounded-xl border border-[var(--input)] bg-[var(--card)] px-3 py-2 text-xs text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
                  />
                </div>
              </div>
            ) : null}
          </div>

          {/* Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3.5">
            <span className="hidden text-[11px] text-[var(--muted-foreground)] sm:inline">
              Esc to close
            </span>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[var(--border)] px-3.5 py-2 text-xs font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--secondary)]"
              >
                Cancel
              </button>
              {!editing ? (
                <button
                  type="button"
                  disabled={submittingMode !== null}
                  onClick={() => void submitAsset(true)}
                  className="rounded-xl border border-[var(--primary)]/35 bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-[var(--accent-foreground)] transition-colors hover:opacity-90 disabled:opacity-60"
                >
                  {submittingMode === "another" ? "Saving..." : "Save & add another"}
                </button>
              ) : null}
              <button
                type="submit"
                disabled={submittingMode !== null}
                className="rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-medium text-[var(--primary-foreground)] shadow-xs transition-all hover:opacity-95 active:scale-[0.98] disabled:opacity-60"
              >
                {submittingMode === "close"
                  ? "Saving..."
                  : editing
                    ? "Save Changes"
                    : "Add Asset"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
    </ModalPortal>
  );
}
