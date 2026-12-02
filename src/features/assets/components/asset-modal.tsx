"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { ASSET_CATEGORY_LABELS, formatMoney } from "@/shared/lib/format";
import { usePreferences } from "@/shared/providers/preferences-provider";
import type { AssetCategory, AssetItem } from "@/features/assets/types";

interface AssetModalProps {
  open: boolean;
  onClose: () => void;
  editing?: AssetItem | null;
  onSaved: () => void;
}

const CATEGORIES = Object.entries(ASSET_CATEGORY_LABELS) as [AssetCategory, string][];

const SUBTYPE_PLACEHOLDER: Record<AssetCategory, string> = {
  EQUITY: "Index Mutual Fund / Direct Equity",
  DEBT: "PPF / EPF / Fixed Deposit",
  REAL_ESTATE: "Residential / Commercial Property",
  COMMODITIES: "Gold / SGB / Silver ETF",
  CASH_SAVINGS: "Liquid Fund / Savings",
  CRYPTO: "BTC / ETH / Hardware Wallet",
  ALTERNATIVES: "REIT / InvIT / Angel",
  OTHER: "Alternative / Other Holding",
};

export function AssetModal(props: AssetModalProps) {
  if (!props.open) return null;
  return <AssetModalForm key={props.editing?.id ?? "new-asset"} {...props} />;
}

function AssetModalForm({ onClose, editing, onSaved }: AssetModalProps) {
  const {
    state: { currency, numberMode, privacyMode },
  } = usePreferences();

  const [name, setName] = useState(editing?.name ?? "");
  const [category, setCategory] = useState<AssetCategory>(
    editing?.category ?? "EQUITY"
  );
  const [subType, setSubType] = useState(editing?.subType ?? "Mutual Fund");
  const [investedAmount, setInvestedAmount] = useState(
    editing ? String(editing.investedAmount) : ""
  );
  const [currentValue, setCurrentValue] = useState(
    editing ? String(editing.currentValue) : ""
  );
  const [geography, setGeography] = useState(editing?.geography ?? "India");
  const [institution, setInstitution] = useState(editing?.institution ?? "");
  const [tags, setTags] = useState(editing?.tags ?? "");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!Number.isFinite(invNum) || invNum < 0 || !Number.isFinite(curNum) || curNum < 0) {
      toast.error("Enter valid non-negative amounts");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        category,
        subType: subType.trim(),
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

      toast.success(editing ? "Asset updated" : "Asset added");
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="asset-modal-title"
    >
      <div className="surface-clay animate-modal-enter max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl p-6 shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-[var(--border)] pb-3">
          <div>
            <h2
              id="asset-modal-title"
              className="font-display text-2xl tracking-tight text-[var(--foreground)]"
            >
              {editing ? "Edit Asset" : "Add Asset"}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
              Track cost basis, current valuation, and portfolio tags.
            </p>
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

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Category Pills */}
          <div>
            <span className="mb-1.5 block text-xs font-medium text-[var(--muted-foreground)]">
              Asset Class
            </span>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map(([key, label]) => {
                const active = category === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCategory(key)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-all active:scale-[0.98] ${
                      active
                        ? "border-[var(--primary)] bg-[var(--accent)] text-[var(--accent-foreground)] shadow-2xs"
                        : "border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] hover:bg-[var(--secondary)]"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Holding Name
              <input
                type="text"
                required
                autoFocus
                placeholder="e.g., NIFTYBEES or PPF Account"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2.5 text-sm text-[var(--foreground)] outline-none transition-colors focus:border-[var(--ring)]"
              />
            </label>

            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Sub-type
              <input
                type="text"
                required
                placeholder={SUBTYPE_PLACEHOLDER[category]}
                value={subType}
                onChange={(e) => setSubType(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2.5 text-sm text-[var(--foreground)] outline-none transition-colors focus:border-[var(--ring)]"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Invested (INR)
              <input
                type="number"
                step="any"
                min="0"
                required
                placeholder="500000"
                value={investedAmount}
                onChange={(e) => setInvestedAmount(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2.5 text-sm font-semibold tabular-nums text-[var(--foreground)] outline-none transition-colors focus:border-[var(--ring)]"
              />
            </label>

            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Current Value (INR)
              <input
                type="number"
                step="any"
                min="0"
                required
                placeholder="620000"
                value={currentValue}
                onChange={(e) => setCurrentValue(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2.5 text-sm font-semibold tabular-nums text-[var(--foreground)] outline-none transition-colors focus:border-[var(--ring)]"
              />
            </label>
          </div>

          {showPnlPreview ? (
            <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--background)]/75 px-3.5 py-2 text-xs">
              <span className="font-medium text-[var(--muted-foreground)]">
                Unrealized P&amp;L
              </span>
              <span
                className={`font-semibold tabular-nums ${
                  pnlDelta >= 0 ? "text-[var(--primary)]" : "text-[var(--destructive)]"
                }`}
              >
                {formatMoney(pnlDelta, {
                  currency,
                  mode: numberMode,
                  signed: true,
                  masked: privacyMode,
                })}{" "}
                ({pnlDelta >= 0 ? "+" : ""}
                {pnlPct.toFixed(1)}%)
              </span>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Institution / Broker
              <input
                type="text"
                placeholder="Zerodha, SBI, Groww..."
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2.5 text-sm text-[var(--foreground)] outline-none transition-colors focus:border-[var(--ring)]"
              />
            </label>

            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Geography
              <input
                type="text"
                placeholder="India / USA"
                value={geography}
                onChange={(e) => setGeography(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2.5 text-sm text-[var(--foreground)] outline-none transition-colors focus:border-[var(--ring)]"
              />
            </label>
          </div>

          <label className="block text-xs font-medium text-[var(--muted-foreground)]">
            Tags (comma-separated)
            <input
              type="text"
              placeholder="core, retirement, emergency"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2.5 text-sm text-[var(--foreground)] outline-none transition-colors focus:border-[var(--ring)]"
            />
          </label>

          <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] pt-3.5">
            <span className="hidden text-[11px] text-[var(--muted-foreground)] sm:inline">
              Esc to close
            </span>
            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[var(--border)] px-3.5 py-2 text-xs font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--secondary)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-medium text-[var(--primary-foreground)] shadow-xs transition-all hover:opacity-95 active:scale-[0.98] disabled:opacity-60"
              >
                {submitting ? "Saving..." : editing ? "Save Changes" : "Add Asset"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
