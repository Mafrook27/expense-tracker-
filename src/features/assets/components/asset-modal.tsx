"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { ASSET_CATEGORY_LABELS } from "@/shared/lib/format";
import type { AssetCategory, AssetItem } from "@/features/assets/types";

interface AssetModalProps {
  open: boolean;
  onClose: () => void;
  editing?: AssetItem | null;
  onSaved: () => void;
}

const CATEGORIES = Object.entries(ASSET_CATEGORY_LABELS) as [AssetCategory, string][];

export function AssetModal(props: AssetModalProps) {
  if (!props.open) return null;
  return <AssetModalForm key={props.editing?.id ?? "new-asset"} {...props} />;
}

function AssetModalForm({ onClose, editing, onSaved }: AssetModalProps) {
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const inv = Number(investedAmount);
    const cur = Number(currentValue);
    if (!Number.isFinite(inv) || inv < 0 || !Number.isFinite(cur) || cur < 0) {
      toast.error("Enter valid non-negative amounts");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        category,
        subType: subType.trim(),
        investedAmount: inv,
        currentValue: cur,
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="asset-modal-title"
    >
      <div className="w-full max-w-md rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] p-5 shadow-lg">
        <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-3">
          <h2 id="asset-modal-title" className="font-display text-xl text-[var(--foreground)]">
            {editing ? "Edit Asset" : "Add Asset"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--secondary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <label className="block text-xs font-medium text-[var(--muted-foreground)]">
            Holding Name
            <input
              type="text"
              required
              placeholder="e.g., NIFTYBEES or PPF Account"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Category
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as AssetCategory)}
                className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-2.5 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
              >
                {CATEGORIES.map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Sub-type
              <input
                type="text"
                required
                placeholder="ETF / Mutual Fund"
                value={subType}
                onChange={(e) => setSubType(e.target.value)}
                className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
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
                className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm tabular-nums text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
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
                className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm tabular-nums text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Institution / Broker
              <input
                type="text"
                placeholder="Zerodha, SBI, etc."
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
              />
            </label>

            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Geography
              <input
                type="text"
                placeholder="India / USA"
                value={geography}
                onChange={(e) => setGeography(e.target.value)}
                className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
              />
            </label>
          </div>

          <label className="block text-xs font-medium text-[var(--muted-foreground)]">
            Tags (comma-separated, e.g. emergency, retirement)
            <input
              type="text"
              placeholder="core, emergency"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
            />
          </label>

          <div className="flex items-center justify-end gap-2 border-t border-[var(--border)] pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-[var(--radius)] border border-[var(--border)] px-3.5 py-2 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--secondary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-[var(--radius)] bg-[var(--primary)] px-4 py-2 text-xs font-medium text-[var(--primary-foreground)] hover:opacity-90 disabled:opacity-60"
            >
              {submitting ? "Saving..." : editing ? "Save changes" : "Add Asset"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
