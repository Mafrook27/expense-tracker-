"use client";

import React, { useMemo, useState } from "react";
import { Building2, Loader2, Plus, Wallet } from "lucide-react";
import { toast } from "sonner";
import { formatMoney } from "@/shared/lib/format";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { AccountModal } from "@/features/accounts/components/account-modal";
import type { AccountItem } from "@/features/accounts/types";
import type { AccountOption } from "@/features/transactions/types";

const ADD_NEW_SENTINEL = "__ADD_NEW_ACCOUNT__";

interface AccountQuickSelectProps {
  accounts: AccountOption[];
  value: string;
  onChange: (accountId: string) => void;
  onAccountCreated?: (account: AccountOption) => void;
  onModalOpenChange?: (open: boolean) => void;
  variant?: "field" | "inline";
}

export function AccountQuickSelect({
  accounts,
  value,
  onChange,
  onAccountCreated,
  onModalOpenChange,
  variant = "field",
}: AccountQuickSelectProps) {
  const {
    state: { currency, numberMode, privacyMode },
  } = usePreferences();

  const [createdAccounts, setCreatedAccounts] = useState<AccountOption[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [creatingCash, setCreatingCash] = useState(false);

  const mergedAccounts = useMemo(() => {
    const byId = new Map<string, AccountOption>();
    for (const acc of accounts) byId.set(acc.id, acc);
    for (const acc of createdAccounts) {
      if (!byId.has(acc.id)) byId.set(acc.id, acc);
    }
    return Array.from(byId.values());
  }, [accounts, createdAccounts]);

  const setOpenState = (next: boolean) => {
    setModalOpen(next);
    onModalOpenChange?.(next);
  };

  const registerNewAccount = (item: AccountItem | undefined) => {
    if (!item) return;
    const option: AccountOption = {
      id: item.id,
      name: item.name,
      type: item.type,
      balance: item.balance,
      currency: item.currency,
    };
    setCreatedAccounts((prev) => [...prev, option]);
    onChange(option.id);
    onAccountCreated?.(option);
  };

  const handleQuickCreateCash = async () => {
    if (creatingCash) return;
    setCreatingCash(true);
    try {
      const res = await fetch("/api/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Cash Wallet",
          type: "CASH",
          institution: "Cash Wallet",
          bankSlug: null,
          accountMask: null,
          isDefault: mergedAccounts.length === 0,
          isEmergency: false,
          accentColor: "#246141",
          balance: 0,
          currency: "INR",
        }),
      });
      const json = (await res.json()) as {
        account?: AccountItem;
        error?: string;
      };
      if (!res.ok || !json.account) {
        throw new Error(json.error || "Could not create Cash Wallet");
      }
      toast.success("Cash Wallet ready & selected");
      registerNewAccount(json.account);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add Cash Wallet");
    } finally {
      setCreatingCash(false);
    }
  };

  const selectedValue =
    value && mergedAccounts.some((a) => a.id === value)
      ? value
      : (mergedAccounts[0]?.id ?? "");

  if (variant === "inline") {
    return (
      <>
        {mergedAccounts.length === 0 ? (
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setOpenState(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--primary)]/40 bg-[var(--accent)] px-2.5 py-1 text-xs font-medium text-[var(--accent-foreground)] transition-colors hover:opacity-90"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Bank / Card
            </button>
            <button
              type="button"
              disabled={creatingCash}
              onClick={() => void handleQuickCreateCash()}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-1 text-xs font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--secondary)] disabled:opacity-60"
            >
              {creatingCash ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Wallet className="h-3 w-3 text-[var(--primary)]" />
              )}
              Cash Wallet
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <select
              id="tx-account"
              value={selectedValue}
              onChange={(e) => {
                if (e.target.value === ADD_NEW_SENTINEL) {
                  setOpenState(true);
                  return;
                }
                onChange(e.target.value);
              }}
              className="rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-1 text-xs font-medium text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
            >
              {mergedAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
              <option value={ADD_NEW_SENTINEL}>+ Add new account…</option>
            </select>
            <button
              type="button"
              onClick={() => setOpenState(true)}
              className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[var(--primary)] hover:underline"
            >
              <Plus className="h-3 w-3" />
              New
            </button>
          </div>
        )}

        <AccountModal
          open={modalOpen}
          onClose={() => setOpenState(false)}
          onSaved={registerNewAccount}
          zIndexClass="z-[110]"
        />
      </>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-[var(--muted-foreground)]">
          Account
        </span>
        <button
          type="button"
          onClick={() => setOpenState(true)}
          className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[var(--primary)] hover:underline"
        >
          <Plus className="h-3 w-3" />
          {mergedAccounts.length === 0 ? "Add account" : "New"}
        </button>
      </div>

      {mergedAccounts.length === 0 ? (
        <div className="mt-1.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setOpenState(true)}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--primary)]/50 bg-[var(--accent)]/60 px-2.5 py-2 text-xs font-medium text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent)]"
          >
            <Building2 className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">+ Add Bank / Card</span>
          </button>
          <button
            type="button"
            disabled={creatingCash}
            onClick={() => void handleQuickCreateCash()}
            title="Create and select Cash Wallet in one click"
            className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--background)] px-2.5 py-2 text-xs font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--secondary)] disabled:opacity-60"
          >
            {creatingCash ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Wallet className="h-3.5 w-3.5 text-[var(--primary)]" />
            )}
            <span>Cash</span>
          </button>
        </div>
      ) : (
        <select
          aria-label="Account"
          value={selectedValue}
          onChange={(e) => {
            if (e.target.value === ADD_NEW_SENTINEL) {
              setOpenState(true);
              return;
            }
            onChange(e.target.value);
          }}
          className="mt-1.5 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2.5 text-xs font-medium text-[var(--foreground)] outline-none transition-colors focus:border-[var(--ring)]"
        >
          {mergedAccounts.map((acc) => (
            <option key={acc.id} value={acc.id}>
              {acc.name} (
              {formatMoney(acc.balance, {
                currency,
                mode: numberMode,
                masked: privacyMode,
              })}
              )
            </option>
          ))}
          <option value={ADD_NEW_SENTINEL}>+ Add new account…</option>
        </select>
      )}

      <AccountModal
        open={modalOpen}
        onClose={() => setOpenState(false)}
        onSaved={registerNewAccount}
        zIndexClass="z-[110]"
      />
    </div>
  );
}
