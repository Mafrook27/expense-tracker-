"use client";

import React, { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  HiOutlineBuildingLibrary,
  HiOutlineChevronDown,
  HiOutlineChevronRight,
  HiOutlineEllipsisVertical,
  HiOutlinePlus,
  HiOutlineShieldCheck,
  HiStar,
} from "react-icons/hi2";
import { toast } from "sonner";
import { resolveIndianBank } from "@/shared/data/indian-banks";
import { ACCOUNT_GROUP_LABELS, formatMoney } from "@/shared/lib/format";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { AppShell, type QuickAddKind } from "@/shared/ui/app-shell";
import { BankLogoBadge } from "@/shared/ui/bank-logo";
import { CardRoot } from "@/shared/ui/card";
import { AccountModal } from "@/features/accounts/components/account-modal";
import type {
  AccountGroupType,
  AccountItem,
  AccountsSummary,
} from "@/features/accounts/types";

interface AccountsPageViewProps {
  initialAccounts: AccountItem[];
  initialSummary: AccountsSummary;
  initialOpenNew?: boolean;
}

const GROUP_ORDER: AccountGroupType[] = ["BANK", "BROKER", "CREDIT_CARD", "CASH"];

export function AccountsPageView({
  initialAccounts,
  initialSummary,
  initialOpenNew = false,
}: AccountsPageViewProps) {
  const router = useRouter();
  const {
    state: { currency, numberMode, privacyMode },
  } = usePreferences();

  const [items, setItems] = useState<AccountItem[]>(initialAccounts);
  const [summary, setSummary] = useState<AccountsSummary>(initialSummary);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(initialOpenNew);
  const [editing, setEditing] = useState<AccountItem | null>(null);

  const reload = useCallback(async () => {
    const res = await fetch("/api/accounts", { cache: "no-store" });
    if (!res.ok) return;
    const json = await res.json();
    setItems(json.accounts);
    setSummary(json.summary);
  }, []);

  const groups = useMemo(() => {
    return GROUP_ORDER.map((g) => {
      const members = items.filter((a) => a.groupType === g);
      const total = members.reduce(
        (s, a) => s + a.balance + (g === "BROKER" ? a.holdingsValue : 0),
        0
      );
      return { groupType: g, label: ACCOUNT_GROUP_LABELS[g] ?? g, members, total };
    }).filter((g) => g.members.length > 0);
  }, [items]);

  const brokerTotal = useMemo(
    () =>
      items
        .filter((a) => a.groupType === "BROKER")
        .reduce((s, a) => s + a.balance + a.holdingsValue, 0),
    [items]
  );

  const handleDelete = async (acc: AccountItem) => {
    setMenuOpenId(null);
    try {
      const res = await fetch(`/api/accounts/${acc.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not delete account");
      toast.success(`Removed "${acc.name}"`);
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    }
  };

  const handleQuickAdd = (kind: QuickAddKind) => {
    if (kind === "account") {
      setEditing(null);
      setModalOpen(true);
    } else if (kind === "expense") router.push("/transactions/new?type=EXPENSE");
    else if (kind === "income") router.push("/transactions/new?type=INCOME");
    else if (kind === "asset") router.push("/assets/new");
    else if (kind === "liability") router.push("/liabilities/new");
    else if (kind === "snapshot") router.push("/wealth-insights?tab=snapshots&new=1");
  };

  return (
    <AppShell onQuickAdd={handleQuickAdd} onDataReset={reload}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl text-[var(--foreground)]">
              Accounts
            </h1>
            <p className="text-xs text-[var(--muted-foreground)]">
              Your Indian banks, brokers, credit cards, and cash wallets
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-medium text-[var(--primary-foreground)] shadow-xs transition-opacity hover:opacity-95"
          >
            <HiOutlinePlus className="h-3.5 w-3.5" />
            Add Account
          </button>
        </div>

        {/* 3-Card Summary Strip */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <CardRoot className="p-4">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              Net Liquid
            </p>
            <p className="mt-1 font-display text-2xl tabular-nums text-[var(--foreground)]">
              {formatMoney(summary.netLiquid, {
                currency,
                mode: numberMode,
                masked: privacyMode,
              })}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--muted-foreground)]">
              {summary.count} {summary.count === 1 ? "account" : "accounts"} connected
            </p>
          </CardRoot>

          <CardRoot className="p-4">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              Liquid Cash
            </p>
            <p className="mt-1 font-display text-2xl tabular-nums text-[var(--primary)]">
              {formatMoney(summary.liquidCash, {
                currency,
                mode: numberMode,
                masked: privacyMode,
              })}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--muted-foreground)]">
              Banks, brokers cash &amp; wallets
            </p>
          </CardRoot>

          <CardRoot className="p-4">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              {summary.creditCardDues > 0 ? "Credit Card Dues" : "Brokers & Holdings"}
            </p>
            <p
              className={`mt-1 font-display text-2xl tabular-nums ${
                summary.creditCardDues > 0
                  ? "text-[var(--terracotta)]"
                  : "text-[var(--foreground)]"
              }`}
            >
              {formatMoney(
                summary.creditCardDues > 0 ? summary.creditCardDues : brokerTotal,
                {
                  currency,
                  mode: numberMode,
                  masked: privacyMode,
                }
              )}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--muted-foreground)]">
              {summary.creditCardDues > 0
                ? "Outstanding card balance"
                : "Total broker account value"}
            </p>
          </CardRoot>
        </div>

        {/* Account Groups */}
        {groups.length === 0 ? (
          <CardRoot className="py-12 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-foreground)]">
              <HiOutlineBuildingLibrary className="h-6 w-6" />
            </span>
            <h2 className="mt-3 font-editorial text-lg font-semibold text-[var(--foreground)]">
              No accounts added yet
            </h2>
            <p className="mx-auto mt-1 max-w-sm text-xs text-[var(--muted-foreground)]">
              Pick from 87+ Indian banks with automatic bank logos, or add your broker or cash wallet.
            </p>
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-medium text-[var(--primary-foreground)] hover:opacity-95"
            >
              <HiOutlinePlus className="h-3.5 w-3.5" />
              Add First Account
            </button>
          </CardRoot>
        ) : (
          <div className="space-y-4">
            {groups.map((group) => {
              const isCollapsed = collapsed[group.groupType] ?? false;

              return (
                <section
                  key={group.groupType}
                  className="surface-clay overflow-hidden rounded-2xl"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setCollapsed((prev) => ({
                        ...prev,
                        [group.groupType]: !isCollapsed,
                      }))
                    }
                    className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-[var(--background)]/65"
                  >
                    <div className="flex items-center gap-2">
                      {isCollapsed ? (
                        <HiOutlineChevronRight className="h-4 w-4 text-[var(--muted-foreground)]" />
                      ) : (
                        <HiOutlineChevronDown className="h-4 w-4 text-[var(--muted-foreground)]" />
                      )}
                      <span className="text-sm font-semibold text-[var(--foreground)]">
                        {group.label}
                      </span>
                      <span className="chip-pill tabular-nums text-[var(--muted-foreground)]">
                        {group.members.length}
                      </span>
                    </div>

                    <span className="text-sm font-semibold tabular-nums text-[var(--foreground)]">
                      {formatMoney(group.total, {
                        currency,
                        mode: numberMode,
                        masked: privacyMode,
                      })}
                    </span>
                  </button>

                  {!isCollapsed ? (
                    <div className="grid grid-cols-1 gap-3.5 border-t border-[var(--border)] bg-[var(--background)]/45 p-4 md:grid-cols-2 lg:grid-cols-3">
                      {group.members.map((acc) => {
                        const totalDisplay =
                          acc.groupType === "BROKER"
                            ? acc.balance + acc.holdingsValue
                            : acc.balance;
                        const resolvedBank = resolveIndianBank(
                          acc.bankSlug,
                          acc.institution
                        );

                        return (
                          <div
                            key={acc.id}
                            style={{ borderLeftColor: acc.accentColor }}
                            className="surface-clay-interactive relative rounded-xl border-l-4 p-4"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex min-w-0 items-start gap-3">
                                <BankLogoBadge
                                  bankSlug={acc.bankSlug}
                                  institution={acc.institution}
                                  groupType={acc.groupType}
                                  accentColor={acc.accentColor}
                                  size="md"
                                />
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <Link
                                      href={`/accounts/${acc.id}`}
                                      className="truncate text-sm font-semibold text-[var(--foreground)] hover:text-[var(--primary)] hover:underline"
                                    >
                                      {acc.name}
                                    </Link>
                                    {acc.isDefault ? (
                                      <span className="inline-flex items-center gap-0.5 rounded-full bg-blue-500/12 px-1.5 py-0.5 text-[10px] font-medium text-[#2563EB]">
                                        <HiStar className="h-2.5 w-2.5" />
                                        Default
                                      </span>
                                    ) : null}
                                    {acc.isEmergency ? (
                                      <span className="inline-flex items-center gap-0.5 rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent-foreground)]">
                                        <HiOutlineShieldCheck className="h-2.5 w-2.5" />
                                        Emergency
                                      </span>
                                    ) : null}
                                  </div>
                                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
                                    <span className="truncate">{acc.institution}</span>
                                    {resolvedBank ? (
                                      <span className="rounded bg-[var(--secondary)] px-1.5 py-0.2 font-mono text-[10px] font-semibold uppercase text-[var(--muted-foreground)]">
                                        {resolvedBank.slug}
                                      </span>
                                    ) : null}
                                    {acc.accountMask ? (
                                      <span className="tabular-nums">
                                        · ••••{acc.accountMask}
                                      </span>
                                    ) : null}
                                  </div>
                                </div>
                              </div>

                              <div className="relative">
                                <button
                                  type="button"
                                  aria-label={`Actions for ${acc.name}`}
                                  onClick={() =>
                                    setMenuOpenId((prev) =>
                                      prev === acc.id ? null : acc.id
                                    )
                                  }
                                  className="rounded-lg p-1 text-[var(--muted-foreground)] hover:bg-[var(--secondary)]"
                                >
                                  <HiOutlineEllipsisVertical className="h-4 w-4" />
                                </button>

                                {menuOpenId === acc.id ? (
                                  <div className="surface-glass absolute right-0 z-20 mt-1 w-40 rounded-xl border py-1 text-xs shadow-xl">
                                    <Link
                                      href={`/accounts/${acc.id}`}
                                      onClick={() => setMenuOpenId(null)}
                                      className="block px-3 py-1.5 font-medium text-[var(--primary)] hover:bg-[var(--secondary)]"
                                    >
                                      Open Account
                                    </Link>
                                    <Link
                                      href={`/transactions?accountId=${acc.id}`}
                                      onClick={() => setMenuOpenId(null)}
                                      className="block px-3 py-1.5 text-[var(--foreground)] hover:bg-[var(--secondary)]"
                                    >
                                      View Ledger ({acc.transactionCount})
                                    </Link>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setMenuOpenId(null);
                                        setEditing(acc);
                                        setModalOpen(true);
                                      }}
                                      className="block w-full px-3 py-1.5 text-left text-[var(--foreground)] hover:bg-[var(--secondary)]"
                                    >
                                      Edit Account
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDelete(acc)}
                                      className="block w-full px-3 py-1.5 text-left text-[var(--destructive)] hover:bg-red-500/10"
                                    >
                                      Delete Account
                                    </button>
                                  </div>
                                ) : null}
                              </div>
                            </div>

                            <div className="mt-4">
                              <p className="font-display text-2xl tabular-nums text-[var(--foreground)]">
                                {formatMoney(totalDisplay, {
                                  currency,
                                  mode: numberMode,
                                  masked: privacyMode,
                                })}
                              </p>

                              {acc.groupType === "BROKER" ? (
                                <div className="mt-1 space-y-0.5 text-[11px] text-[var(--muted-foreground)]">
                                  <p className="uppercase tracking-wider">
                                    Total Account Value
                                  </p>
                                  <p className="tabular-nums">
                                    {formatMoney(acc.balance, {
                                      currency,
                                      mode: numberMode,
                                      masked: privacyMode,
                                    })}{" "}
                                    available cash
                                  </p>
                                  <p className="tabular-nums">
                                    {acc.holdingsCount} holdings ·{" "}
                                    {formatMoney(acc.holdingsValue, {
                                      currency,
                                      mode: numberMode,
                                      masked: privacyMode,
                                    })}
                                  </p>
                                </div>
                              ) : (
                                <div className="mt-1.5 flex items-center justify-between text-[11px]">
                                  <Link
                                    href={`/accounts/${acc.id}`}
                                    className="font-medium text-[var(--primary)] hover:underline"
                                  >
                                    {acc.transactionCount} transactions →
                                  </Link>
                                  <Link
                                    href={`/import?accountId=${acc.id}`}
                                    className="text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:underline"
                                  >
                                    Import CSV
                                  </Link>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : null}
                </section>
              );
            })}
          </div>
        )}
      </div>

      <AccountModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        editing={editing}
        onSaved={reload}
      />
    </AppShell>
  );
}
