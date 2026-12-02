"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import type { AccountItem, AccountType } from "@/features/accounts/types";

interface AccountModalProps {
  open: boolean;
  onClose: () => void;
  editing?: AccountItem | null;
  onSaved: () => void;
}

const ACCENT_PRESETS = [
  { label: "Blue", value: "#2563EB" },
  { label: "Amber", value: "#D97706" },
  { label: "Rose", value: "#E11D48" },
  { label: "Emerald", value: "#2C6E49" },
  { label: "Plum", value: "#7B3F7A" },
];

export function AccountModal(props: AccountModalProps) {
  if (!props.open) return null;
  return <AccountModalForm key={props.editing?.id ?? "new-account"} {...props} />;
}

function AccountModalForm({ onClose, editing, onSaved }: AccountModalProps) {
  const [name, setName] = useState(editing?.name ?? "");
  const [type, setType] = useState<AccountType>(editing?.type ?? "SAVINGS");
  const [institution, setInstitution] = useState(editing?.institution ?? "");
  const [accountMask, setAccountMask] = useState(editing?.accountMask ?? "");
  const [balance, setBalance] = useState(editing ? String(editing.balance) : "0");
  const [isDefault, setIsDefault] = useState(editing?.isDefault ?? false);
  const [isEmergency, setIsEmergency] = useState(editing?.isEmergency ?? false);
  const [accentColor, setAccentColor] = useState(editing?.accentColor ?? "#2563EB");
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
    const numericBal = Number(balance);
    if (!Number.isFinite(numericBal)) {
      toast.error("Enter a valid numeric balance");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        type,
        institution: institution.trim(),
        accountMask: accountMask.trim() ? accountMask.trim() : null,
        isDefault,
        isEmergency,
        accentColor,
        balance: numericBal,
        currency: "INR",
      };
      const url = editing ? `/api/accounts/${editing.id}` : "/api/accounts";
      const method = editing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not save account");

      toast.success(editing ? "Account updated" : "Account added");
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
      aria-labelledby="acc-modal-title"
    >
      <div className="w-full max-w-md rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] p-5 shadow-lg">
        <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-3">
          <h2 id="acc-modal-title" className="font-display text-xl text-[var(--foreground)]">
            {editing ? "Edit Account" : "Add Account"}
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
            Account Name
            <input
              type="text"
              required
              placeholder="e.g., Primary Savings or Zerodha"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Type
              <select
                value={type}
                onChange={(e) => setType(e.target.value as AccountType)}
                className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-2.5 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
              >
                <option value="SAVINGS">Savings Bank</option>
                <option value="CHECKING">Checking / Everyday</option>
                <option value="BROKER">Broker / Investment</option>
                <option value="CREDIT_CARD">Credit Card</option>
                <option value="CASH">Cash Wallet</option>
              </select>
            </label>

            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Last 4 Digits (optional)
              <input
                type="text"
                maxLength={8}
                placeholder="8075"
                value={accountMask}
                onChange={(e) => setAccountMask(e.target.value)}
                className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm tabular-nums text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Institution
              <input
                type="text"
                required
                placeholder="HDFC, SBI, Zerodha..."
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
              />
            </label>

            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Balance (INR)
              <input
                type="number"
                step="any"
                required
                value={balance}
                onChange={(e) => setBalance(e.target.value)}
                className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm tabular-nums text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
              />
            </label>
          </div>

          <div>
            <span className="block text-xs font-medium text-[var(--muted-foreground)]">
              Card Accent
            </span>
            <div className="mt-1.5 flex items-center gap-2">
              {ACCENT_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  aria-label={preset.label}
                  onClick={() => setAccentColor(preset.value)}
                  style={{ backgroundColor: preset.value }}
                  className={`h-6 w-6 rounded-full transition-transform ${
                    accentColor === preset.value
                      ? "scale-110 ring-2 ring-[var(--foreground)] ring-offset-2 ring-offset-[var(--card)]"
                      : "opacity-75 hover:opacity-100"
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-4 pt-1 text-xs text-[var(--foreground)]">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[var(--primary)]"
              />
              Default account
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={isEmergency}
                onChange={(e) => setIsEmergency(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[var(--primary)]"
              />
              Emergency fund tag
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
              {submitting ? "Saving..." : editing ? "Save changes" : "Add Account"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
