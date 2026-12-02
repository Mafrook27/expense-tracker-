"use client";

import React, { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronRight,
  CreditCard,
  Landmark,
  MoreVertical,
  Plus,
  ShieldCheck,
  Star,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { ACCOUNT_GROUP_LABELS, formatMoney } from "@/shared/lib/format";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { AppShell, type QuickAddKind } from "@/shared/ui/app-shell";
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

function AccountTypeIcon({
  groupType,
  accentColor,
}: {
  groupType: AccountGroupType;
  accentColor: string;
}) {
  return (
    <span
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius)]"
      style={{
        backgroundColor: `${accentColor}1A`,
        color: accentColor,
      }}
    >
      {groupType === "BROKER" ? (
        <TrendingUp className="h-4 w-4" />
      ) : groupType === "CREDIT_CARD" ? (
        <CreditCard className="h-4 w-4" />
      ) : groupType === "CASH" ? (
        <Wallet className="h-4 w-4" />
      ) : (
        <Landmark className="h-4 w-4" />
      )}
    </span>
  );
}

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
    } else if (kind === "expense") router.push("/transactions?new=EXPENSE");
    else if (kind === "income") router.push("/transactions?new=INCOME");
    else if (kind === "asset") router.push("/assets?new=1");
    else if (kind === "liability") router.push("/liabilities?new=1");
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
            className="inline-flex items-center gap-1.5 rounded-[var(--radius)] bg-[var(--primary)] px-3.5 py-2 text-xs font-medium text-[var(--primary-foreground)] hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Account
          </button>
        </div>

        {/* Collapsible Account Groups matching Screenshot 3 */}
        <div className="space-y-4">
          {groups.map((group) => {
            const isCollapsed = collapsed[group.groupType] ?? false;

            return (
              <section
                key={group.groupType}
                className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)]"
              >
                <button
                  type="button"
                  onClick={() =>
                    setCollapsed((prev) => ({
                      ...prev,
                      [group.groupType]: !isCollapsed,
                    }))
                  }
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[var(--background)]/60"
                >
                  <div className="flex items-center gap-2">
                    {isCollapsed ? (
                      <ChevronRight className="h-4 w-4 text-[var(--muted-foreground)]" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-[var(--muted-foreground)]" />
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
                  <div className="grid grid-cols-1 gap-3 border-t border-[var(--border)] p-4 md:grid-cols-2 lg:grid-cols-3">
                    {group.members.map((acc) => {
                      const totalDisplay =
                        acc.groupType === "BROKER"
                          ? acc.balance + acc.holdingsValue
                          : acc.balance;

                      return (
                        <div
                          key={acc.id}
                          style={{ borderLeftColor: acc.accentColor }}
                          className="relative rounded-[var(--radius)] border border-l-[3px] border-[var(--border)] bg-[var(--background)]/40 p-4"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-3">
                              <AccountTypeIcon
                                groupType={acc.groupType}
                                accentColor={acc.accentColor}
                              />
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <Link
                                    href={`/accounts/${acc.id}`}
                                    className="text-sm font-semibold text-[var(--foreground)] hover:text-[var(--primary)] hover:underline"
                                  >
                                    {acc.name}
                                  </Link>
                                  {acc.isDefault ? (
                                    <span className="inline-flex items-center gap-0.5 rounded bg-blue-500/12 px-1.5 py-0.5 text-[10px] font-medium text-[#2563EB]">
                                      <Star className="h-2.5 w-2.5 fill-current" />
                                      Default
                                    </span>
                                  ) : null}
                                  {acc.isEmergency ? (
                                    <span className="inline-flex items-center gap-0.5 rounded bg-[var(--secondary)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--muted-foreground)]">
                                      <ShieldCheck className="h-2.5 w-2.5" />
                                      Emergency
                                    </span>
                                  ) : null}
                                </div>
                                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                                  {acc.institution}
                                  {acc.accountMask ? ` · ••••${acc.accountMask}` : ""}
                                </p>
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
                                className="rounded p-1 text-[var(--muted-foreground)] hover:bg-[var(--secondary)]"
                              >
                                <MoreVertical className="h-4 w-4" />
                              </button>

                              {menuOpenId === acc.id ? (
                                <div className="absolute right-0 z-20 mt-1 w-40 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--popover)] py-1 text-xs shadow-lg">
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
                            ) : (
                              <Link
                                href={`/transactions?accountId=${acc.id}`}
                                className="mt-1 inline-block text-[11px] text-[var(--primary)] hover:underline"
                              >
                                {acc.transactionCount} transactions →
                              </Link>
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
