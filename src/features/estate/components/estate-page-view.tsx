"use client";

import React, { useCallback, useState } from "react";
import { FileUp, Landmark, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { formatMoney } from "@/shared/lib/format";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { AppShell } from "@/shared/ui/app-shell";
import type {
  EstateAccountItem,
  EstateEntryItem,
  EstateEntryKind,
  EstatePayload,
} from "@/features/estate/types";
import {
  ACCOUNT_STATUS_META,
  ENTRY_KIND_META,
  ENTRY_KIND_OPTIONS,
  formatEstateDate,
} from "./estate-config";
import { EstateAccountModal } from "./estate-account-modal";
import { EstateEntryModal } from "./estate-entry-modal";
import { EstateImportModal } from "./estate-import-modal";
import { sendEstateRequest } from "./estate-modal-frame";

type Money = (amount: number) => string;

const iconButton =
  "rounded-lg p-1.5 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)]";

/** Two-step delete: first click arms, second click (within the same row) deletes. */
function DeleteButton({
  armed,
  label,
  onArm,
  onConfirm,
}: {
  armed: boolean;
  label: string;
  onArm: () => void;
  onConfirm: () => void;
}) {
  if (armed) {
    return (
      <button
        type="button"
        onClick={onConfirm}
        className="rounded-lg bg-red-500/10 px-2 py-1 text-[11px] font-semibold text-[var(--destructive)]"
      >
        Delete?
      </button>
    );
  }
  return (
    <button
      type="button"
      aria-label={`Delete ${label}`}
      onClick={onArm}
      className={`${iconButton} hover:bg-red-500/10 hover:text-[var(--destructive)]`}
    >
      <Trash2 className="h-3.5 w-3.5" />
    </button>
  );
}

function Kpi({
  label,
  value,
  sub,
  tone = "default",
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "primary" | "accent" | "default";
}) {
  const color =
    tone === "primary"
      ? "text-[var(--primary)]"
      : tone === "accent"
        ? "text-[#953D00] dark:text-[#FCBB00]"
        : "text-[var(--foreground)]";
  return (
    <div>
      <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
        {label}
      </p>
      <p className={`mt-1 text-xl font-semibold tabular-nums ${color}`}>{value}</p>
      {sub ? <p className="mt-0.5 text-[11px] text-[var(--muted-foreground)]">{sub}</p> : null}
    </div>
  );
}

function accountAmountText(a: EstateAccountItem, money: Money): string {
  if (a.amountStatus === "UNKNOWN") return "Amount not known";
  return a.amountStatus === "APPROX" ? `~${money(a.expectedAmount)}` : money(a.expectedAmount);
}

/** Recovered money grouped by who holds it; entries without a holder go last. */
function groupByHolder(entries: EstateEntryItem[]) {
  const map = new Map<string, { label: string; amount: number; count: number; isUnset: boolean }>();
  for (const e of entries) {
    const name = e.holder?.trim();
    const key = name ? name.toLowerCase() : "__unset__";
    const row = map.get(key) ?? { label: name || "Not set yet", amount: 0, count: 0, isUnset: !name };
    row.amount += e.amount;
    row.count += 1;
    map.set(key, row);
  }
  return [...map.values()].sort((a, b) => Number(a.isUnset) - Number(b.isUnset) || b.amount - a.amount);
}

export function EstatePageView({ initialData }: { initialData: EstatePayload }) {
  const {
    state: { currency, privacyMode },
  } = usePreferences();
  // Always exact on this page: these are real records, so "₹70K" rounding hides detail.
  const money: Money = (amount) =>
    formatMoney(amount, { currency, mode: "exact", masked: privacyMode });

  const [data, setData] = useState<EstatePayload>(initialData);
  const [accountModal, setAccountModal] = useState<{ open: boolean; editing: EstateAccountItem | null }>({
    open: false,
    editing: null,
  });
  const [entryModal, setEntryModal] = useState<{
    open: boolean;
    editing: EstateEntryItem | null;
    kind: EstateEntryKind;
  }>({ open: false, editing: null, kind: "WITHDRAWAL" });
  const [importOpen, setImportOpen] = useState(false);
  const [armedDelete, setArmedDelete] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const res = await fetch("/api/estate", { cache: "no-store" });
    if (!res.ok) return;
    setData((await res.json()) as EstatePayload);
  }, []);

  const remove = async (url: string, what: string) => {
    setArmedDelete(null);
    try {
      await sendEstateRequest(url, "DELETE");
      toast.success(`${what} deleted`);
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    }
  };

  const { summary, accounts, entries } = data;
  const openAccounts = accounts.filter((a) => a.status !== "RECOVERED");
  const doneAccounts = accounts.filter((a) => a.status === "RECOVERED");
  const holders = groupByHolder(entries);
  const knownTotal = summary.recoveredTotal + summary.pendingKnown;
  const isEmpty = accounts.length === 0 && entries.length === 0;
  const progressPct = knownTotal > 0 ? (summary.recoveredTotal / knownTotal) * 100 : 0;

  const renderAccount = (a: EstateAccountItem) => {
    const status = ACCOUNT_STATUS_META[a.status];
    const leftInAccount =
      a.withdrawnAmount > 0 && a.amountStatus !== "UNKNOWN"
        ? Math.max(0, a.expectedAmount - a.withdrawnAmount)
        : null;
    return (
                    <li key={a.id} className="flex items-start justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-[var(--foreground)]">
                            {a.institution}
                            {a.accountLabel ? (
                              <span className="font-normal text-[var(--muted-foreground)]">
                                {" "}· {a.accountLabel}
                              </span>
                            ) : null}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${status.className}`}
                          >
                            {status.label}
                          </span>
                        </div>
                        {a.withdrawnAmount > 0 && a.expectedAmount > 0 ? (
                          <div className="mt-1.5 h-1.5 w-40 max-w-full overflow-hidden rounded-full bg-[var(--secondary)]">
                            <div
                              style={{ width: `${Math.min(100, (a.withdrawnAmount / a.expectedAmount) * 100)}%` }}
                              className="h-full rounded-full bg-[var(--primary)]"
                            />
                          </div>
                        ) : null}
                        {a.withdrawnAmount > 0 ? (
                          <p className="mt-0.5 text-xs tabular-nums text-[var(--muted-foreground)]">
                            Withdrawn {money(a.withdrawnAmount)}
                            {leftInAccount !== null ? ` · ${money(leftInAccount)} left in account` : ""}
                          </p>
                        ) : null}
                        {a.notes ? (
                          <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">{a.notes}</p>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <span
                          className={`mr-1 text-sm font-semibold tabular-nums ${
                            a.amountStatus === "UNKNOWN"
                              ? "text-xs font-normal text-[var(--muted-foreground)]"
                              : "text-[var(--foreground)]"
                          }`}
                        >
                          {accountAmountText(a, money)}
                        </span>
                        <button
                          type="button"
                          aria-label={`Edit ${a.institution}`}
                          onClick={() => setAccountModal({ open: true, editing: a })}
                          className={iconButton}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <DeleteButton
                          armed={armedDelete === a.id}
                          label={a.institution}
                          onArm={() => setArmedDelete(a.id)}
                          onConfirm={() => void remove(`/api/estate/accounts/${a.id}`, "Account")}
                        />
                      </div>
                    </li>
    );
  };

  return (
    <AppShell onDataReset={reload}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl text-[var(--foreground)]">Father&apos;s assets</h1>
            <p className="text-xs text-[var(--muted-foreground)]">
              Recovery tracker · only visible to you
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setAccountModal({ open: true, editing: null })}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] px-3.5 py-2 text-xs font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--secondary)]"
            >
              <Landmark className="h-3.5 w-3.5" />
              Add account
            </button>
            <button
              type="button"
              onClick={() => setEntryModal({ open: true, editing: null, kind: "WITHDRAWAL" })}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-3.5 py-2 text-xs font-medium text-[var(--primary-foreground)] shadow-xs transition-all hover:opacity-95 active:scale-[0.98]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add recovered amount
            </button>
          </div>
        </div>

        {isEmpty ? (
          <section className="surface-clay flex flex-col items-center justify-center rounded-2xl px-6 py-12 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--secondary)] text-[var(--muted-foreground)]">
              <Landmark className="h-5 w-5" />
            </span>
            <h2 className="mt-3 font-display text-xl text-[var(--foreground)]">Nothing tracked yet</h2>
            <p className="mt-1 max-w-sm text-xs text-[var(--muted-foreground)]">
              Import your starting list once, or add each account by hand.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => setImportOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-medium text-[var(--primary-foreground)] shadow-xs"
              >
                <FileUp className="h-3.5 w-3.5" />
                Import starting list
              </button>
              <button
                type="button"
                onClick={() => setAccountModal({ open: true, editing: null })}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-medium text-[var(--foreground)]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add account
              </button>
            </div>
          </section>
        ) : (
          <>
            <section className="surface-clay rounded-2xl p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Kpi
                  label="Recovered so far"
                  value={money(summary.recoveredTotal)}
                  sub="With you, mother or sister"
                  tone="primary"
                />
                <Kpi
                  label="Still to recover"
                  value={money(summary.pendingKnown)}
                  sub={
                    summary.pendingUnknownCount > 0
                      ? `+ ${summary.pendingUnknownCount} account${summary.pendingUnknownCount > 1 ? "s" : ""} with unknown balance`
                      : "Known balances only"
                  }
                  tone="accent"
                />
                <Kpi
                  label="Total known estate"
                  value={money(knownTotal)}
                  sub="Recovered + still to recover"
                />
                <Kpi
                  label="Accounts recovered"
                  value={`${summary.recoveredAccounts} of ${summary.totalAccounts}`}
                  sub={
                    summary.notVerifiedAccounts > 0
                      ? `${summary.notVerifiedAccounts} not verified yet`
                      : undefined
                  }
                />
              </div>
              <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[var(--secondary)]">
                <div
                  style={{ width: `${progressPct}%` }}
                  className="h-full rounded-full bg-[var(--primary)] transition-all duration-300"
                />
              </div>
              <div className="mt-1.5 flex flex-wrap justify-between gap-2 text-[11px] text-[var(--muted-foreground)]">
                <span className="font-semibold tabular-nums text-[var(--primary)]">
                  {progressPct.toFixed(0)}% recovered
                </span>
                <span>Approximate balances are counted; unknown ones are not.</span>
              </div>
            </section>

            <section className="surface-clay rounded-2xl p-5">
              <h2 className="font-editorial text-lg font-semibold text-[var(--foreground)]">
                Where the money is now
              </h2>
              <p className="text-xs text-[var(--muted-foreground)]">
                Recovered money by who is holding it. Set “Money held by” on each entry.
              </p>
              <ul className="mt-3 space-y-3">
                {holders.map((h) => {
                  const pct = summary.recoveredTotal > 0 ? (h.amount / summary.recoveredTotal) * 100 : 0;
                  return (
                    <li key={h.label}>
                      <div className="flex items-baseline justify-between gap-2 text-sm">
                        <span className={h.isUnset ? "text-[var(--muted-foreground)]" : "font-medium text-[var(--foreground)]"}>
                          {h.label}
                          <span className="ml-1.5 text-xs font-normal text-[var(--muted-foreground)]">
                            {h.count} {h.count === 1 ? "entry" : "entries"}
                          </span>
                        </span>
                        <span className="font-semibold tabular-nums text-[var(--foreground)]">{money(h.amount)}</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[var(--secondary)]">
                        <div
                          style={{ width: `${pct}%` }}
                          className={`h-full rounded-full ${h.isUnset ? "bg-[var(--muted-foreground)]/40" : "bg-[var(--primary)]"}`}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section className="surface-clay rounded-2xl p-5">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-editorial text-lg font-semibold text-[var(--foreground)]">
                  Still to recover
                </h2>
                <span className="text-sm font-semibold tabular-nums text-[#953D00] dark:text-[#FCBB00]">
                  {money(summary.pendingKnown)}
                  {summary.pendingUnknownCount > 0 ? " + unknown" : ""}
                </span>
              </div>
              {openAccounts.length === 0 ? (
                <p className="mt-2 text-xs text-[var(--muted-foreground)]">Every account is recovered.</p>
              ) : (
                <ul className="mt-2 divide-y divide-[var(--border)]">
                  {openAccounts.map((a) => renderAccount(a))}
                </ul>
              )}
            </section>

            {doneAccounts.length > 0 ? (
              <section className="surface-clay rounded-2xl p-5">
                <h2 className="font-editorial text-lg font-semibold text-[var(--foreground)]">
                  Recovered accounts
                </h2>
                <ul className="mt-2 divide-y divide-[var(--border)]">
                  {doneAccounts.map((a) => renderAccount(a))}
                </ul>
              </section>
            ) : null}

            {ENTRY_KIND_OPTIONS.map((kind) => {
              const rows = entries.filter((e) => e.kind === kind);
              const total = rows.reduce((s, e) => s + e.amount, 0);
              return (
                <section key={kind} className="surface-clay rounded-2xl p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-editorial text-lg font-semibold text-[var(--foreground)]">
                      {ENTRY_KIND_META[kind].section}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setEntryModal({ open: true, editing: null, kind })}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[var(--primary)] hover:bg-[var(--secondary)]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  </div>
                  {rows.length === 0 ? (
                    <p className="mt-2 text-xs text-[var(--muted-foreground)]">Nothing here yet.</p>
                  ) : (
                    <ul className="mt-2 divide-y divide-[var(--border)]">
                      {rows.map((e) => {
                        const detail = [e.party, e.accountName].filter(Boolean).join(" · ");
                        return (
                          <li key={e.id} className="flex items-start justify-between gap-3 py-2.5">
                            <div className="min-w-0">
                              <p className="text-sm text-[var(--foreground)]">
                                {detail || ENTRY_KIND_META[kind].label}
                              </p>
                              <p className="text-xs text-[var(--muted-foreground)]">
                                {formatEstateDate(e.date)}
                                {e.holder ? ` · held by ${e.holder}` : ""}
                                {e.notes ? ` · ${e.notes}` : ""}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              <span className="mr-1 text-sm font-semibold tabular-nums text-[var(--foreground)]">
                                {money(e.amount)}
                              </span>
                              <button
                                type="button"
                                aria-label="Edit entry"
                                onClick={() => setEntryModal({ open: true, editing: e, kind: e.kind })}
                                className={iconButton}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <DeleteButton
                                armed={armedDelete === e.id}
                                label="entry"
                                onArm={() => setArmedDelete(e.id)}
                                onConfirm={() => void remove(`/api/estate/entries/${e.id}`, "Entry")}
                              />
                            </div>
                          </li>
                        );
                      })}
                      <li className="flex items-center justify-between pt-2.5 text-sm font-semibold">
                        <span className="text-[var(--muted-foreground)]">Total</span>
                        <span className="tabular-nums text-[var(--foreground)]">{money(total)}</span>
                      </li>
                    </ul>
                  )}
                </section>
              );
            })}
          </>
        )}
      </div>

      <EstateAccountModal
        open={accountModal.open}
        editing={accountModal.editing}
        onClose={() => setAccountModal({ open: false, editing: null })}
        onSaved={() => void reload()}
      />
      <EstateEntryModal
        open={entryModal.open}
        editing={entryModal.editing}
        defaultKind={entryModal.kind}
        accounts={accounts}
        onClose={() => setEntryModal((m) => ({ ...m, open: false, editing: null }))}
        onSaved={() => void reload()}
      />
      <EstateImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onSaved={() => void reload()}
      />
    </AppShell>
  );
}
