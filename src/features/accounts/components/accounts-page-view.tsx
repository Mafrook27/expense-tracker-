"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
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

  useEffect(() => {
    if (!menuOpenId) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest("[data-account-menu]")) {
        setMenuOpenId(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpenId(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpenId]);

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
              Your banks, investments, cards and cash ·{" "}
              <span className="tabular-nums">
                Net liquid{" "}
                {formatMoney(summary.netLiquid, {
                  currency,
                  mode: numberMode,
                  masked: privacyMode,
                })}
              </span>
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

        {/* Account Groups */}
        {groups.length === 0 ? (
          <CardRoot className="py-12 text-center">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-foreground)]">
              <HiOutlineBuildingLibrary className="h-5 w-5" />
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
                  className="surface-clay rounded-2xl"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setCollapsed((prev) => ({
                        ...prev,
                        [group.groupType]: !isCollapsed,
                      }))
                    }
                    className={`flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-[var(--background)]/65 ${
                      isCollapsed ? "rounded-2xl" : "rounded-t-2xl"
                    }`}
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
                      <span className="rounded bg-[var(--secondary)] px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-[var(--muted-foreground)]">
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
                    <div className="grid grid-cols-1 gap-3 rounded-b-2xl border-t border-[var(--border)] bg-[var(--background)]/35 p-4 md:grid-cols-2 lg:grid-cols-3">
                      {group.members.map((acc) => {
                        const totalDisplay =
                          acc.groupType === "BROKER"
                            ? acc.balance + acc.holdingsValue
                            : acc.balance;

                        return (
                          <div
                            key={acc.id}
                            onClick={() => router.push(`/accounts/${acc.id}`)}
                            style={{ borderLeftColor: acc.accentColor }}
                            className={`surface-clay-interactive relative cursor-pointer rounded-xl border-l-[3px] p-4 ${
                              menuOpenId === acc.id ? "z-30" : "z-0"
                            }`}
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
                                    <span className="truncate text-sm font-semibold text-[var(--foreground)]">
                                      {acc.name}
                                    </span>
                                    {acc.isDefault ? (
                                      <span className="inline-flex items-center gap-0.5 rounded bg-blue-500/12 px-1.5 py-0.5 text-[10px] font-medium text-[#2563EB]">
                                        <HiStar className="h-2.5 w-2.5" />
                                        Default
                                      </span>
                                    ) : null}
                                    {acc.isEmergency ? (
                                      <span className="inline-flex items-center gap-0.5 rounded bg-[var(--secondary)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--muted-foreground)]">
                                        <HiOutlineShieldCheck className="h-2.5 w-2.5" />
                                        Emergency
                                      </span>
                                    ) : null}
                                  </div>
                                  <p className="mt-0.5 truncate text-xs text-[var(--muted-foreground)]">
                                    {acc.institution}
                                    {acc.accountMask ? ` · ••••${acc.accountMask}` : ""}
                                  </p>
                                </div>
                              </div>

                              <div
                                data-account-menu
                                className="relative"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  aria-label={`Actions for ${acc.name}`}
                                  aria-expanded={menuOpenId === acc.id}
                                  onClick={() =>
                                    setMenuOpenId((prev) =>
                                      prev === acc.id ? null : acc.id
                                    )
                                  }
                                  className="rounded-lg p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--secondary)] active:bg-[var(--secondary)]"
                                >
                                  <HiOutlineEllipsisVertical className="h-4 w-4" />
                                </button>

                                {menuOpenId === acc.id ? (
                                  <div className="surface-clay absolute right-0 z-40 mt-1 w-44 rounded-xl border border-[var(--border)] bg-[var(--popover)] py-1.5 text-xs shadow-xl">
                                    <Link
                                      href={`/accounts/${acc.id}`}
                                      onClick={() => setMenuOpenId(null)}
                                      className="block px-3 py-2.5 font-medium text-[var(--primary)] hover:bg-[var(--secondary)] md:py-1.5"
                                    >
                                      Open Account
                                    </Link>
                                    <Link
                                      href={`/transactions?accountId=${acc.id}`}
                                      onClick={() => setMenuOpenId(null)}
                                      className="block px-3 py-2.5 text-[var(--foreground)] hover:bg-[var(--secondary)] md:py-1.5"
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
                                      className="block w-full px-3 py-2.5 text-left text-[var(--foreground)] hover:bg-[var(--secondary)] md:py-1.5"
                                    >
                                      Edit Account
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDelete(acc)}
                                      className="block w-full px-3 py-2.5 text-left text-[var(--destructive)] hover:bg-red-500/10 md:py-1.5"
                                    >
                                      Delete Account
                                    </button>
                                  </div>
                                ) : null}
                              </div>
                            </div>

                            <div className="mt-4">
                              <p className="text-lg font-semibold tabular-nums text-[var(--foreground)]">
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
                              ) : null}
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
