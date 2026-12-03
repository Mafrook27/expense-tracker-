"use client";

import React, { useEffect, useState } from "react";
import {
  HiOutlineArrowLeft,
  HiOutlineArrowTrendingUp,
  HiOutlineBuildingLibrary,
  HiOutlineCreditCard,
  HiOutlineWallet,
  HiOutlineXMark,
} from "react-icons/hi2";
import { toast } from "sonner";
import {
  resolveIndianBank,
  type IndianBankEntry,
} from "@/shared/data/indian-banks";
import { BankLogoBadge } from "@/shared/ui/bank-logo";
import { ModalPortal } from "@/shared/ui/modal-portal";
import { BankSelectorList } from "@/features/accounts/components/bank-picker";
import type { AccountItem, AccountType } from "@/features/accounts/types";

interface AccountModalProps {
  open: boolean;
  onClose: () => void;
  editing?: AccountItem | null;
  onSaved: (account?: AccountItem) => void;
  zIndexClass?: string;
}

type CategoryTab = "BANK" | "CREDIT_CARD" | "BROKER" | "CASH";

const CATEGORY_TABS: {
  id: CategoryTab;
  label: string;
  icon: typeof HiOutlineBuildingLibrary;
}[] = [
  { id: "BANK", label: "Bank", icon: HiOutlineBuildingLibrary },
  { id: "CREDIT_CARD", label: "Card", icon: HiOutlineCreditCard },
  { id: "BROKER", label: "Broker", icon: HiOutlineArrowTrendingUp },
  { id: "CASH", label: "Cash", icon: HiOutlineWallet },
];

const BROKERS = [
  "Zerodha",
  "Groww",
  "Upstox",
  "Angel One",
  "INDmoney",
  "Kuvera",
  "ICICI Direct",
  "Other Broker",
];

const ACCENT_PRESETS = [
  { label: "Blue", value: "#2563EB" },
  { label: "Emerald", value: "#246141" },
  { label: "Terracotta", value: "#C2593F" },
  { label: "Amber", value: "#D97706" },
  { label: "Plum", value: "#7B3F7A" },
];

function initialCategoryTab(type?: AccountType): CategoryTab {
  if (type === "CREDIT_CARD") return "CREDIT_CARD";
  if (type === "BROKER") return "BROKER";
  if (type === "CASH") return "CASH";
  return "BANK";
}

export function AccountModal(props: AccountModalProps) {
  if (!props.open) return null;
  return <AccountModalForm key={props.editing?.id ?? "new-account"} {...props} />;
}

function AccountModalForm({
  onClose,
  editing,
  onSaved,
  zIndexClass = "z-[100]",
}: AccountModalProps) {
  const [step, setStep] = useState<1 | 2>(editing ? 2 : 1);
  const [tab, setTab] = useState<CategoryTab>(initialCategoryTab(editing?.type));
  const [bankSubType, setBankSubType] = useState<"SAVINGS" | "CHECKING">(
    editing?.type === "CHECKING" ? "CHECKING" : "SAVINGS"
  );

  const [institution, setInstitution] = useState(editing?.institution ?? "");
  const [bankSlug, setBankSlug] = useState<string | null>(
    editing?.bankSlug ?? resolveIndianBank(null, editing?.institution)?.slug ?? null
  );
  const [isManualInstitution, setIsManualInstitution] = useState(
    Boolean(editing && !resolveIndianBank(editing.bankSlug, editing.institution))
  );
  const [name, setName] = useState(editing?.name ?? "");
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

  const resolvedAccountType: AccountType =
    tab === "CREDIT_CARD"
      ? "CREDIT_CARD"
      : tab === "BROKER"
        ? "BROKER"
        : tab === "CASH"
          ? "CASH"
          : bankSubType;

  const handleTabSwitch = (nextTab: CategoryTab) => {
    setTab(nextTab);
    setIsManualInstitution(false);
    if (nextTab === "CASH") {
      setInstitution("Cash Wallet");
      setBankSlug(null);
      if (!name.trim()) setName("Cash Wallet");
      setStep(2);
    }
  };

  const handlePickIndianBank = (bank: IndianBankEntry) => {
    setInstitution(bank.name);
    setBankSlug(bank.slug);
    setIsManualInstitution(false);
    if (bank.brandColor) setAccentColor(bank.brandColor);
    const shortName = bank.aliases?.[0] ?? bank.name.split(" ")[0];
    if (!name.trim() || !editing) {
      setName(tab === "CREDIT_CARD" ? `${shortName} Card` : `${shortName} Savings`);
    }
    setStep(2);
  };

  const handlePickBroker = (brokerName: string) => {
    const clean = brokerName === "Other Broker" ? "" : brokerName;
    setInstitution(clean);
    setBankSlug(null);
    setIsManualInstitution(brokerName === "Other Broker");
    if (clean && (!name.trim() || !editing)) {
      setName(clean);
    }
    setStep(2);
  };

  const handleManualEntry = (prefill: string) => {
    setInstitution(prefill);
    setBankSlug(null);
    setIsManualInstitution(true);
    setStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericBal = Number(balance);
    if (!Number.isFinite(numericBal)) {
      toast.error("Enter a valid numeric balance");
      return;
    }
    const trimmedInst = institution.trim() || "Other";
    if (!name.trim()) {
      toast.error("Account name is required");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        type: resolvedAccountType,
        institution: trimmedInst,
        bankSlug: tab === "BANK" || tab === "CREDIT_CARD" ? bankSlug : null,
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
      const json = (await res.json()) as { account?: AccountItem; error?: string };
      if (!res.ok) throw new Error(json.error || "Could not save account");

      toast.success(editing ? "Account updated" : "Account added");
      onSaved(json.account);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalPortal>
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className={`fixed inset-0 ${zIndexClass} flex items-end justify-center bg-black/45 p-3 backdrop-blur-[3px] sm:items-center sm:p-4`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="acc-modal-title"
      >
        <div
          className={`surface-clay max-h-[88dvh] w-full overflow-y-auto overscroll-contain rounded-2xl p-5 shadow-2xl transition-all sm:max-h-[90dvh] sm:p-6 ${
            step === 1 ? "max-w-lg" : "max-w-md"
          }`}
        >
        {/* Minimal Header */}
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2
              id="acc-modal-title"
              className="font-display text-2xl text-[var(--foreground)]"
            >
              {editing ? "Edit Account" : "Add Account"}
            </h2>
            <p className="text-xs text-[var(--muted-foreground)]">
              {step === 1
                ? "Choose account type and institution"
                : "Confirm account details"}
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

        {/* Step 1: Select Type + Institution */}
        {step === 1 ? (
          <div className="space-y-4">
            <div className="grid grid-cols-4 rounded-xl bg-[var(--secondary)] p-1 text-xs font-medium">
              {CATEGORY_TABS.map((t) => {
                const Icon = t.icon;
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleTabSwitch(t.id)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 transition-colors ${
                      active
                        ? "bg-[var(--card)] text-[var(--foreground)] shadow-xs"
                        : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {tab === "BROKER" ? (
              <div className="grid grid-cols-2 gap-2">
                {BROKERS.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => handlePickBroker(b)}
                    className="flex items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)]/60 px-3.5 py-2.5 text-left text-xs font-medium text-[var(--foreground)] transition-colors hover:border-[var(--primary)]/50 hover:bg-[var(--card)]"
                  >
                    <HiOutlineArrowTrendingUp className="h-4 w-4 text-[var(--primary)]" />
                    <span>{b}</span>
                  </button>
                ))}
              </div>
            ) : (
              <BankSelectorList
                selectedSlug={bankSlug}
                onSelectBank={handlePickIndianBank}
                onManualEntry={handleManualEntry}
              />
            )}
          </div>
        ) : (
          /* Step 2: Minimal Details Form */
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Institution Strip */}
            <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--background)]/70 px-3.5 py-2.5">
              <div className="flex min-w-0 items-center gap-3">
                <BankLogoBadge
                  bankSlug={bankSlug}
                  institution={institution}
                  groupType={tab === "CREDIT_CARD" ? "CREDIT_CARD" : tab}
                  accentColor={accentColor}
                  size="sm"
                />
                {isManualInstitution ? (
                  <input
                    type="text"
                    required
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    placeholder="Institution name..."
                    className="w-48 bg-transparent text-sm font-medium text-[var(--foreground)] outline-none"
                  />
                ) : (
                  <span className="truncate text-sm font-medium text-[var(--foreground)]">
                    {institution || "Institution"}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="shrink-0 text-xs font-medium text-[var(--primary)] hover:underline"
              >
                Change
              </button>
            </div>

            {/* Account Name + Optional Savings/Current Subtype */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="account-name-input"
                  className="text-xs font-medium text-[var(--muted-foreground)]"
                >
                  Account Name
                </label>
                {tab === "BANK" ? (
                  <div className="inline-flex rounded-lg bg-[var(--secondary)] p-0.5 text-[11px]">
                    {(["SAVINGS", "CHECKING"] as const).map((sub) => (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => setBankSubType(sub)}
                        className={`rounded-md px-2 py-0.5 font-medium ${
                          bankSubType === sub
                            ? "bg-[var(--card)] text-[var(--foreground)] shadow-2xs"
                            : "text-[var(--muted-foreground)]"
                        }`}
                      >
                        {sub === "SAVINGS" ? "Savings" : "Current"}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
              <input
                id="account-name-input"
                type="text"
                required
                autoFocus
                placeholder="e.g., Primary Savings"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3.5 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
              />
            </div>

            {/* Balance & Digits */}
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-medium text-[var(--muted-foreground)]">
                Balance (INR)
                <input
                  type="number"
                  step="any"
                  required
                  value={balance}
                  onChange={(e) => setBalance(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3.5 py-2 text-sm tabular-nums text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
                />
              </label>

              <label className="block text-xs font-medium text-[var(--muted-foreground)]">
                Last 4 Digits (optional)
                <input
                  type="text"
                  maxLength={8}
                  placeholder="1715"
                  value={accountMask}
                  onChange={(e) => setAccountMask(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3.5 py-2 text-sm tabular-nums text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
                />
              </label>
            </div>

            {/* Swatches + Flags */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2">
                {ACCENT_PRESETS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    aria-label={preset.label}
                    onClick={() => setAccentColor(preset.value)}
                    style={{ backgroundColor: preset.value }}
                    className={`h-5 w-5 rounded-full transition-transform ${
                      accentColor === preset.value
                        ? "scale-115 ring-2 ring-[var(--foreground)] ring-offset-2 ring-offset-[var(--card)]"
                        : "opacity-75 hover:opacity-100"
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-3 text-xs text-[var(--foreground)]">
                <label className="flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={isDefault}
                    onChange={(e) => setIsDefault(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-[var(--primary)]"
                  />
                  Default
                </label>
                <label className="flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={isEmergency}
                    onChange={(e) => setIsEmergency(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-[var(--primary)]"
                  />
                  Emergency
                </label>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[var(--border)] pt-3.5">
              {!editing ? (
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                >
                  <HiOutlineArrowLeft className="h-3.5 w-3.5" />
                  Back
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                >
                  Cancel
                </button>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-[var(--primary)] px-5 py-2 text-xs font-medium text-[var(--primary-foreground)] hover:opacity-95 disabled:opacity-60"
              >
                {submitting
                  ? "Saving..."
                  : editing
                    ? "Save changes"
                    : "Add Account"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
    </ModalPortal>
  );
}
