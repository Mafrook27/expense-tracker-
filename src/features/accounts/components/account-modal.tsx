"use client";

import React, { useEffect, useState } from "react";
import {
  HiOutlineArrowTrendingUp,
  HiOutlineBanknotes,
  HiOutlineBuildingLibrary,
  HiOutlineCreditCard,
  HiOutlineShieldCheck,
  HiOutlineSparkles,
  HiOutlineStar,
  HiOutlineWallet,
  HiOutlineXMark,
} from "react-icons/hi2";
import type { IconType } from "react-icons";
import { toast } from "sonner";
import {
  resolveIndianBank,
  type IndianBankEntry,
} from "@/shared/data/indian-banks";
import { formatMoney } from "@/shared/lib/format";
import { BankLogoBadge } from "@/shared/ui/bank-logo";
import { BankPicker } from "@/features/accounts/components/bank-picker";
import type { AccountItem, AccountType } from "@/features/accounts/types";

interface AccountModalProps {
  open: boolean;
  onClose: () => void;
  editing?: AccountItem | null;
  onSaved: () => void;
}

const ACCOUNT_TYPES: { value: AccountType; label: string; icon: IconType }[] = [
  { value: "SAVINGS", label: "Savings", icon: HiOutlineBuildingLibrary },
  { value: "CHECKING", label: "Current", icon: HiOutlineBanknotes },
  { value: "CREDIT_CARD", label: "Card", icon: HiOutlineCreditCard },
  { value: "BROKER", label: "Broker", icon: HiOutlineArrowTrendingUp },
  { value: "CASH", label: "Cash", icon: HiOutlineWallet },
];

const BROKER_PRESETS = ["Zerodha", "Groww", "Upstox", "Angel One", "INDmoney", "Kuvera"];

const ACCENT_PRESETS = [
  { label: "Blue", value: "#2563EB" },
  { label: "Emerald", value: "#246141" },
  { label: "Terracotta", value: "#C2593F" },
  { label: "Amber", value: "#D97706" },
  { label: "Crimson", value: "#B02A30" },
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
  const [bankSlug, setBankSlug] = useState<string | null>(
    editing?.bankSlug ?? resolveIndianBank(null, editing?.institution)?.slug ?? null
  );
  const [accountMask, setAccountMask] = useState(editing?.accountMask ?? "");
  const [balance, setBalance] = useState(editing ? String(editing.balance) : "0");
  const [isDefault, setIsDefault] = useState(editing?.isDefault ?? false);
  const [isEmergency, setIsEmergency] = useState(editing?.isEmergency ?? false);
  const [accentColor, setAccentColor] = useState(editing?.accentColor ?? "#2563EB");
  const [touchedAccent, setTouchedAccent] = useState(Boolean(editing));
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const usesIndianBankPicker =
    type === "SAVINGS" || type === "CHECKING" || type === "CREDIT_CARD";

  const handleTypeSelect = (nextType: AccountType) => {
    setType(nextType);
    if (nextType === "CASH" && !institution.trim()) {
      setInstitution("Cash Wallet");
      setBankSlug(null);
    } else if (nextType === "BROKER" && bankSlug) {
      setBankSlug(null);
      setInstitution("");
    }
  };

  const handleBankSelect = (bank: IndianBankEntry) => {
    setInstitution(bank.name);
    setBankSlug(bank.slug);
    if (!touchedAccent && bank.brandColor) {
      setAccentColor(bank.brandColor);
    }
    if (!name.trim()) {
      const shortName = bank.aliases?.[0] ?? bank.name.split(" ")[0];
      setName(
        type === "CREDIT_CARD"
          ? `${shortName} Card`
          : type === "CHECKING"
            ? `${shortName} Current`
            : `${shortName} Savings`
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericBal = Number(balance);
    if (!Number.isFinite(numericBal)) {
      toast.error("Enter a valid numeric balance");
      return;
    }
    if (!institution.trim()) {
      toast.error(
        usesIndianBankPicker
          ? "Select an Indian bank or enter a custom institution"
          : "Enter the institution name"
      );
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        type,
        institution: institution.trim(),
        bankSlug: usesIndianBankPicker ? bankSlug : null,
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

  const numericPreview = Number(balance);
  const previewBalance = Number.isFinite(numericPreview) ? numericPreview : 0;
  const previewGroup =
    type === "BROKER"
      ? "BROKER"
      : type === "CREDIT_CARD"
        ? "CREDIT_CARD"
        : type === "CASH"
          ? "CASH"
          : "BANK";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="acc-modal-title"
    >
      <div className="surface-clay max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-3">
          <div>
            <h2
              id="acc-modal-title"
              className="font-display text-2xl text-[var(--foreground)]"
            >
              {editing ? "Edit Account" : "Add Account"}
            </h2>
            <p className="text-[11px] text-[var(--muted-foreground)]">
              Pick from 87+ Indian &amp; foreign banks with automatic logos
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--secondary)]"
          >
            <HiOutlineXMark className="h-4 w-4" />
          </button>
        </div>

        {/* Live Account Card Preview */}
        <div
          style={{ borderLeftColor: accentColor }}
          className="mb-4 rounded-xl border border-l-4 border-[var(--border)] bg-[var(--background)]/85 p-3.5"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <BankLogoBadge
                bankSlug={bankSlug}
                institution={institution}
                groupType={previewGroup}
                accentColor={accentColor}
                size="md"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="truncate text-sm font-semibold text-[var(--foreground)]">
                    {name.trim() || "Primary Savings"}
                  </p>
                  {isDefault ? (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-blue-500/12 px-1.5 py-0.5 text-[10px] font-medium text-[#2563EB]">
                      <HiOutlineStar className="h-2.5 w-2.5" />
                      Default
                    </span>
                  ) : null}
                  {isEmergency ? (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent-foreground)]">
                      <HiOutlineShieldCheck className="h-2.5 w-2.5" />
                      Emergency
                    </span>
                  ) : null}
                </div>
                <p className="truncate text-xs text-[var(--muted-foreground)]">
                  {institution.trim() || "Choose an institution"}
                  {accountMask.trim() ? ` · ••••${accountMask.trim()}` : ""}
                </p>
              </div>
            </div>

            <p className="shrink-0 font-display text-xl tabular-nums text-[var(--foreground)]">
              {formatMoney(previewBalance, { currency: "INR", mode: "exact" })}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* 5-Tile Account Type Selector */}
          <div>
            <span className="block text-xs font-medium text-[var(--muted-foreground)]">
              Account Type
            </span>
            <div className="mt-1.5 grid grid-cols-5 gap-1.5">
              {ACCOUNT_TYPES.map((t) => {
                const Icon = t.icon;
                const active = type === t.value;
                return (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => handleTypeSelect(t.value)}
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-2 text-[11px] font-medium transition-all ${
                      active
                        ? "border-[var(--primary)] bg-[var(--accent)] text-[var(--accent-foreground)] shadow-2xs"
                        : "border-[var(--border)] bg-[var(--background)]/70 text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bank / Broker Picker */}
          {usesIndianBankPicker ? (
            <BankPicker
              institution={institution}
              bankSlug={bankSlug}
              onSelectBank={handleBankSelect}
              onCustomInstitution={(val) => {
                setInstitution(val);
                setBankSlug(null);
              }}
            />
          ) : type === "BROKER" ? (
            <div className="space-y-2">
              <label className="block text-xs font-medium text-[var(--muted-foreground)]">
                Broker / Platform
                <input
                  type="text"
                  required
                  placeholder="Zerodha, Groww, Upstox..."
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
                />
              </label>
              <div className="flex flex-wrap gap-1.5">
                {BROKER_PRESETS.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => {
                      setInstitution(b);
                      if (!name.trim()) setName(b);
                    }}
                    className={`chip-pill transition-colors ${
                      institution === b
                        ? "border-[var(--primary)] bg-[var(--accent)] text-[var(--accent-foreground)]"
                        : "hover:border-[var(--primary)]/40"
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Wallet Label
              <input
                type="text"
                required
                placeholder="Cash Wallet"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
              />
            </label>
          )}

          {/* Account Name + Digits + Balance */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <label className="block text-xs font-medium text-[var(--muted-foreground)] sm:col-span-5">
              Account Nickname
              <input
                type="text"
                required
                placeholder="e.g., Primary Savings"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
              />
            </label>

            <label className="block text-xs font-medium text-[var(--muted-foreground)] sm:col-span-3">
              Last 4 Digits
              <input
                type="text"
                maxLength={8}
                placeholder="8075"
                value={accountMask}
                onChange={(e) => setAccountMask(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm tabular-nums text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
              />
            </label>

            <label className="block text-xs font-medium text-[var(--muted-foreground)] sm:col-span-4">
              Balance (INR)
              <input
                type="number"
                step="any"
                required
                value={balance}
                onChange={(e) => setBalance(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm tabular-nums text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
              />
            </label>
          </div>

          {/* Card Accent + Quick Flags */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-3">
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
                    onClick={() => {
                      setAccentColor(preset.value);
                      setTouchedAccent(true);
                    }}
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

            <div className="flex flex-wrap gap-2 text-xs">
              <button
                type="button"
                onClick={() => setIsDefault((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-medium transition-colors ${
                  isDefault
                    ? "border-[#2563EB]/40 bg-blue-500/12 text-[#2563EB]"
                    : "border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)]"
                }`}
              >
                <HiOutlineStar className="h-3.5 w-3.5" />
                Default
              </button>
              <button
                type="button"
                onClick={() => setIsEmergency((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-medium transition-colors ${
                  isEmergency
                    ? "border-[var(--primary)]/40 bg-[var(--accent)] text-[var(--accent-foreground)]"
                    : "border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)]"
                }`}
              >
                <HiOutlineShieldCheck className="h-3.5 w-3.5" />
                Emergency
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[var(--border)] pt-3.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--secondary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-5 py-2 text-xs font-medium text-[var(--primary-foreground)] hover:opacity-95 disabled:opacity-60"
            >
              <HiOutlineSparkles className="h-3.5 w-3.5" />
              {submitting ? "Saving..." : editing ? "Save changes" : "Add Account"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
