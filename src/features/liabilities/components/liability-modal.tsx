"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { LIABILITY_TYPE_LABELS } from "@/shared/lib/format";
import type { LiabilityItem, LiabilityType } from "@/features/liabilities/types";

interface LiabilityModalProps {
  open: boolean;
  onClose: () => void;
  editing?: LiabilityItem | null;
  onSaved: () => void;
}

const TYPES = Object.entries(LIABILITY_TYPE_LABELS) as [LiabilityType, string][];

export function LiabilityModal(props: LiabilityModalProps) {
  if (!props.open) return null;
  return <LiabilityModalForm key={props.editing?.id ?? "new-liability"} {...props} />;
}

function LiabilityModalForm({ onClose, editing, onSaved }: LiabilityModalProps) {
  const [name, setName] = useState(editing?.name ?? "");
  const [type, setType] = useState<LiabilityType>(editing?.type ?? "HOME_LOAN");
  const [principalAmount, setPrincipalAmount] = useState(
    editing ? String(editing.principalAmount) : ""
  );
  const [outstandingBalance, setOutstandingBalance] = useState(
    editing ? String(editing.outstandingBalance) : ""
  );
  const [interestRate, setInterestRate] = useState(
    editing ? String(editing.interestRate) : "8.5"
  );
  const [emiAmount, setEmiAmount] = useState(
    editing ? String(editing.emiAmount) : "0"
  );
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
    const principal = Number(principalAmount);
    const outstanding = Number(outstandingBalance);
    const apr = Number(interestRate);
    const emi = Number(emiAmount);
    if (
      !Number.isFinite(principal) ||
      principal < 0 ||
      !Number.isFinite(outstanding) ||
      outstanding < 0
    ) {
      toast.error("Enter valid non-negative loan amounts");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        type,
        principalAmount: principal,
        outstandingBalance: outstanding,
        interestRate: Number.isFinite(apr) ? apr : 0,
        emiAmount: Number.isFinite(emi) ? emi : 0,
        currency: "INR",
      };
      const url = editing ? `/api/liabilities/${editing.id}` : "/api/liabilities";
      const method = editing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not save liability");

      toast.success(editing ? "Liability updated" : "Liability added");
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
      aria-labelledby="lia-modal-title"
    >
      <div className="w-full max-w-md rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] p-5 shadow-lg">
        <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-3">
          <h2 id="lia-modal-title" className="font-display text-xl text-[var(--foreground)]">
            {editing ? "Edit Liability" : "Add Liability"}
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
            Loan / Liability Name
            <input
              type="text"
              required
              placeholder="e.g., HDFC Home Loan"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
            />
          </label>

          <label className="block text-xs font-medium text-[var(--muted-foreground)]">
            Type
            <select
              value={type}
              onChange={(e) => setType(e.target.value as LiabilityType)}
              className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-2.5 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
            >
              {TYPES.map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Original Principal (INR)
              <input
                type="number"
                step="any"
                min="0"
                required
                value={principalAmount}
                onChange={(e) => setPrincipalAmount(e.target.value)}
                className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm tabular-nums text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
              />
            </label>

            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Outstanding Balance (INR)
              <input
                type="number"
                step="any"
                min="0"
                required
                value={outstandingBalance}
                onChange={(e) => setOutstandingBalance(e.target.value)}
                className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm tabular-nums text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Interest Rate (% p.a.)
              <input
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={interestRate}
                onChange={(e) => setInterestRate(e.target.value)}
                className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm tabular-nums text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
              />
            </label>

            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Monthly EMI (INR)
              <input
                type="number"
                step="any"
                min="0"
                value={emiAmount}
                onChange={(e) => setEmiAmount(e.target.value)}
                className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm tabular-nums text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
              />
            </label>
          </div>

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
              {submitting ? "Saving..." : editing ? "Save changes" : "Add Liability"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
