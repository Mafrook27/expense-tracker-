"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  HiOutlineAdjustmentsHorizontal,
  HiOutlineArrowDownTray,
  HiOutlineArrowLeft,
  HiOutlineArrowUpTray,
  HiOutlinePencil,
  HiOutlinePlus,
  HiOutlinePresentationChartLine,
  HiOutlineWallet,
} from "react-icons/hi2";
import { toast } from "sonner";
import { resolveIndianBank } from "@/shared/data/indian-banks";
import {
  ASSET_CATEGORY_LABELS,
  formatMoney,
  formatShortDate,
  getCategoryLabel,
} from "@/shared/lib/format";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { AppShell, type QuickAddKind } from "@/shared/ui/app-shell";
import { BankLogoBadge } from "@/shared/ui/bank-logo";
import { CardRoot } from "@/shared/ui/card";
import { AccountModal } from "@/features/accounts/components/account-modal";
import type { AccountDetailPayload } from "@/features/accounts/types";

export function AccountDetailView({
  initialDetail,
}: {
  initialDetail: AccountDetailPayload;
}) {
  const router = useRouter();
  const {
    state: { currency, numberMode, privacyMode },
  } = usePreferences();

  const [detail, setDetail] = useState(initialDetail);
  const isBroker = detail.account.groupType === "BROKER";
  const [subTab, setSubTab] = useState<"primary" | "settings">("primary");
  const [editOpen, setEditOpen] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [balanceDraft, setBalanceDraft] = useState(String(initialDetail.account.balance));
  const [savingAdjust, setSavingAdjust] = useState(false);

  const reloadDetail = async () => {
    router.refresh();
  };

  const handleAdjustBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(balanceDraft);
    if (!Number.isFinite(numeric)) {
      toast.error("Enter a valid numeric balance");
      return;
    }
    setSavingAdjust(true);
    try {
      const res = await fetch(`/api/accounts/${detail.account.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ balance: numeric }),
      });
      if (!res.ok) throw new Error("Update failed");
      const json = await res.json();
      const updated = json.account ?? json;
      setDetail((prev) => ({
        ...prev,
        account: {
          ...prev.account,
          balance: typeof updated.balance === "number" ? updated.balance : numeric,
        },
      }));
      setAdjustOpen(false);
      toast.success("Account balance updated");
      router.refresh();
    } catch {
      toast.error("Could not update balance");
    } finally {
      setSavingAdjust(false);
    }
  };

  const handleQuickAdd = (kind: QuickAddKind) => {
    if (kind === "expense") router.push(`/transactions/new?type=EXPENSE&accountId=${detail.account.id}`);
    else if (kind === "income") router.push(`/transactions/new?type=INCOME&accountId=${detail.account.id}`);
    else if (kind === "asset") router.push("/assets/new");
    else if (kind === "liability") router.push("/liabilities/new");
    else if (kind === "account") router.push("/accounts?new=1");
    else if (kind === "snapshot") router.push("/wealth-insights?tab=snapshots&new=1");
  };

  const acc = detail.account;
  const resolvedBank = resolveIndianBank(acc.bankSlug, acc.institution);
  const totalBrokerValue = acc.balance + acc.holdingsValue;
  const typeLabel =
    acc.groupType === "BROKER"
      ? "Broker"
      : acc.groupType === "CREDIT_CARD"
        ? "Credit Card"
        : acc.groupType === "CASH"
          ? "Cash Wallet"
          : "Bank account";

  return (
    <AppShell onQuickAdd={handleQuickAdd} onDataReset={reloadDetail}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Link
              href="/accounts"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            >
              <HiOutlineArrowLeft className="h-3.5 w-3.5" />
              Accounts
            </Link>
            <h1 className="mt-1 font-display text-3xl text-[var(--foreground)]">
              {acc.name}
            </h1>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
              <span>
                {typeLabel} · {acc.institution}
              </span>
              {resolvedBank ? (
                <span className="rounded bg-[var(--secondary)] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[var(--muted-foreground)]">
                  {resolvedBank.slug}
                </span>
              ) : null}
              {acc.accountMask ? <span>· ••••{acc.accountMask}</span> : null}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3.5 py-2 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--secondary)]"
            >
              <HiOutlinePencil className="h-3.5 w-3.5" />
              Edit
            </button>
            <Link
              href={
                isBroker
                  ? `/assets/new?accountId=${acc.id}`
                  : `/transactions/new?type=EXPENSE&accountId=${acc.id}`
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-3.5 py-2 text-xs font-medium text-[var(--primary-foreground)] hover:opacity-95"
            >
              <HiOutlinePlus className="h-3.5 w-3.5" />
              Add
            </Link>
          </div>
        </div>

        {/* Accent-bordered Hero Summary Card */}
        <section
          style={{ borderLeftColor: acc.accentColor }}
          className="surface-clay rounded-xl border-l-4 p-5"
        >
          {isBroker ? (
            <div className="space-y-4">
              <div>
                <p className="text-[11px] font-medium text-[var(--muted-foreground)]">
                  Total account value · {acc.currency}
                </p>
                <p className="mt-1 font-display text-3xl tabular-nums text-[var(--foreground)]">
                  {formatMoney(totalBrokerValue, {
                    currency,
                    mode: numberMode,
                    masked: privacyMode,
                  })}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 border-t border-[var(--border)] pt-3.5 sm:grid-cols-2">
                <div>
                  <p className="text-[11px] text-[var(--muted-foreground)]">Holdings</p>
                  <p className="mt-0.5 text-sm font-semibold tabular-nums text-[var(--foreground)]">
                    {formatMoney(acc.holdingsValue, {
                      currency,
                      mode: numberMode,
                      masked: privacyMode,
                    })}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[var(--muted-foreground)]">
                    Available cash
                  </p>
                  <div className="mt-0.5 flex items-center gap-2">
                    <span className="text-sm font-semibold tabular-nums text-[var(--foreground)]">
                      {formatMoney(acc.balance, {
                        currency,
                        mode: numberMode,
                        masked: privacyMode,
                      })}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setBalanceDraft(String(acc.balance));
                        setAdjustOpen((prev) => !prev);
                      }}
                      title="Adjust available cash"
                      className="rounded p-1 text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
                    >
                      <HiOutlineAdjustmentsHorizontal className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <BankLogoBadge
                  bankSlug={acc.bankSlug}
                  institution={acc.institution}
                  groupType={acc.groupType}
                  accentColor={acc.accentColor}
                  size="lg"
                />
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                    Current Balance
                  </p>
                  <p className="mt-0.5 font-display text-3xl tabular-nums text-[var(--foreground)]">
                    {formatMoney(acc.balance, {
                      currency,
                      mode: numberMode,
                      masked: privacyMode,
                    })}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--muted-foreground)]">
                    Opening ledger · as of {formatShortDate(acc.createdAt.slice(0, 10))}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setBalanceDraft(String(acc.balance));
                  setAdjustOpen((prev) => !prev);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--secondary)]"
              >
                <HiOutlineAdjustmentsHorizontal className="h-3.5 w-3.5" />
                Adjust
              </button>
            </div>
          )}

          {adjustOpen ? (
            <form
              onSubmit={handleAdjustBalance}
              className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-3"
            >
              <label className="text-xs text-[var(--muted-foreground)]">
                New balance (INR):
              </label>
              <input
                type="number"
                step="0.01"
                value={balanceDraft}
                onChange={(e) => setBalanceDraft(e.target.value)}
                className="w-40 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-1.5 text-xs"
              />
              <button
                type="submit"
                disabled={savingAdjust}
                className="rounded-lg bg-[var(--primary)] px-3 py-1.5 text-xs font-medium text-[var(--primary-foreground)] disabled:opacity-60"
              >
                {savingAdjust ? "Saving..." : "Update Balance"}
              </button>
              <button
                type="button"
                onClick={() => setAdjustOpen(false)}
                className="text-xs text-[var(--muted-foreground)] hover:underline"
              >
                Cancel
              </button>
            </form>
          ) : null}
        </section>

        {/* Sub-tabs + Import/Export */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl bg-[var(--secondary)] p-1 text-xs">
            <button
              type="button"
              onClick={() => setSubTab("primary")}
              className={`rounded-lg px-3.5 py-1.5 font-medium transition-colors ${
                subTab === "primary"
                  ? "bg-[var(--card)] text-[var(--foreground)] shadow-xs"
                  : "text-[var(--muted-foreground)]"
              }`}
            >
              {isBroker
                ? `Holdings (${detail.holdings.length})`
                : `Transactions (${detail.transactions.length})`}
            </button>
            <button
              type="button"
              onClick={() => setSubTab("settings")}
              className={`rounded-lg px-3.5 py-1.5 font-medium transition-colors ${
                subTab === "settings"
                  ? "bg-[var(--card)] text-[var(--foreground)] shadow-xs"
                  : "text-[var(--muted-foreground)]"
              }`}
            >
              Settings
            </button>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={`/import?accountId=${acc.id}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--secondary)]"
            >
              <HiOutlineArrowUpTray className="h-3.5 w-3.5" />
              Import
            </Link>
            <a
              href={`/api/export?format=csv&accountId=${acc.id}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-xs font-medium text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
              title="Export account data"
            >
              <HiOutlineArrowDownTray className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {subTab === "settings" ? (
          <CardRoot>
            <h2 className="text-sm font-semibold text-[var(--foreground)]">
              Account Preferences
            </h2>
            <dl className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--background)]/70 p-3">
                <dt className="text-[var(--muted-foreground)]">Institution</dt>
                <dd className="mt-0.5 font-semibold text-[var(--foreground)]">
                  {acc.institution}
                </dd>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--background)]/70 p-3">
                <dt className="text-[var(--muted-foreground)]">Default Account</dt>
                <dd className="mt-0.5 font-semibold text-[var(--foreground)]">
                  {acc.isDefault ? "Yes (primary)" : "No"}
                </dd>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--background)]/70 p-3">
                <dt className="text-[var(--muted-foreground)]">Emergency Runway Tag</dt>
                <dd className="mt-0.5 font-semibold text-[var(--foreground)]">
                  {acc.isEmergency ? "Counted toward Emergency Fund" : "Not tagged"}
                </dd>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--background)]/70 p-3">
                <dt className="text-[var(--muted-foreground)]">Account Mask</dt>
                <dd className="mt-0.5 font-semibold text-[var(--foreground)]">
                  {acc.accountMask ? `••••${acc.accountMask}` : "Not set"}
                </dd>
              </div>
            </dl>
          </CardRoot>
        ) : isBroker ? (
          detail.holdings.length === 0 ? (
            <CardRoot className="py-10 text-center">
              <HiOutlinePresentationChartLine className="mx-auto h-7 w-7 text-[var(--muted-foreground)]" />
              <p className="mt-2.5 text-sm font-semibold text-[var(--foreground)]">
                No holdings linked yet
              </p>
              <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                Add a holding or import investments into this account.
              </p>
            </CardRoot>
          ) : (
            <CardRoot>
              <ul className="divide-y divide-[var(--border)] text-xs">
                {detail.holdings.map((h) => (
                  <li key={h.id} className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <p className="font-semibold text-[var(--foreground)]">{h.name}</p>
                      <p className="text-[11px] text-[var(--muted-foreground)]">
                        {ASSET_CATEGORY_LABELS[h.category] ?? h.category} · {h.subType}
                      </p>
                    </div>
                    <span className="font-semibold tabular-nums text-[var(--foreground)]">
                      {formatMoney(h.currentValue, {
                        currency,
                        mode: numberMode,
                        masked: privacyMode,
                      })}
                    </span>
                  </li>
                ))}
              </ul>
            </CardRoot>
          )
        ) : detail.transactions.length === 0 ? (
          <CardRoot className="py-12 text-center">
            <HiOutlineWallet className="mx-auto h-7 w-7 text-[var(--muted-foreground)]" />
            <p className="mt-3 text-sm font-semibold text-[var(--foreground)]">
              No transactions yet
            </p>
            <p className="mt-1 text-xs text-[var(--muted-foreground)]">
              Entries tagged to this account will appear here for reconciliation.
            </p>
            <div className="mt-4 flex justify-center">
              <Link
                href={`/import?accountId=${acc.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--secondary)]"
              >
                <HiOutlineArrowUpTray className="h-3.5 w-3.5" />
                Import statement
              </Link>
            </div>
          </CardRoot>
        ) : (
          <CardRoot>
            <ul className="divide-y divide-[var(--border)] text-xs">
              {detail.transactions.map((tx) => (
                <li key={tx.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-semibold text-[var(--foreground)]">
                      {tx.description}
                    </p>
                    <p className="text-[11px] text-[var(--muted-foreground)]">
                      {formatShortDate(tx.date)} · {getCategoryLabel(tx.category)}
                    </p>
                  </div>
                  <span
                    className={`font-semibold tabular-nums ${
                      tx.type === "INCOME"
                        ? "text-[var(--primary)]"
                        : tx.type === "EXPENSE"
                          ? "text-[var(--destructive)]"
                          : "text-[var(--foreground)]"
                    }`}
                  >
                    {tx.type === "INCOME" ? "+" : tx.type === "EXPENSE" ? "−" : ""}
                    {formatMoney(tx.amount, {
                      currency,
                      mode: numberMode,
                      masked: privacyMode,
                    })}
                  </span>
                </li>
              ))}
            </ul>
          </CardRoot>
        )}
      </div>

      <AccountModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        editing={acc}
        onSaved={reloadDetail}
      />
    </AppShell>
  );
}
