"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  HiOutlineArrowDownTray,
  HiOutlineArrowUpTray,
  HiOutlineCheckCircle,
  HiOutlineDocumentText,
} from "react-icons/hi2";
import { toast } from "sonner";
import { formatMoney, formatShortDate, type TransactionType } from "@/shared/lib/format";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { AppShell, type QuickAddKind } from "@/shared/ui/app-shell";
import { CardRoot, CardTitle } from "@/shared/ui/card";
import type { AccountOption } from "@/features/transactions/types";

interface ParsedCsvRow {
  date: string;
  description: string;
  amount: number;
  type: TransactionType;
  category: string;
}

const SAMPLE_CSV = `date,description,amount,type,category
2026-12-01,Monthly Salary Credit,125000,INCOME,SALARY
2026-12-02,Fresh Market Groceries,2450,EXPENSE,GROCERIES
2026-12-02,Metro Commute Pass,850,EXPENSE,TRANSPORT
2026-12-03,NIFTY 50 Index SIP,15000,INVESTMENT,INVESTMENT`;

function normalizeType(raw: string, amount: number): TransactionType {
  const up = raw.trim().toUpperCase();
  if (up === "INCOME" || up === "CREDIT" || up === "CR") return "INCOME";
  if (up === "INVESTMENT" || up === "SIP") return "INVESTMENT";
  if (up === "TRANSFER") return "TRANSFER";
  if (up === "EXPENSE" || up === "DEBIT" || up === "DR") return "EXPENSE";
  return amount < 0 ? "EXPENSE" : "INCOME";
}

function parseCsvText(csv: string): ParsedCsvRow[] {
  const lines = csv
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const firstCols = lines[0].toLowerCase();
  const startIdx = firstCols.includes("date") || firstCols.includes("amount") ? 1 : 0;

  const parsed: ParsedCsvRow[] = [];
  for (let i = startIdx; i < lines.length; i++) {
    const parts = lines[i].split(",").map((p) => p.trim().replace(/^"|"$/g, ""));
    if (parts.length < 3) continue;

    const rawDate = parts[0];
    const dateMatch = rawDate.match(/^\d{4}-\d{2}-\d{2}$/);
    const date = dateMatch ? rawDate : new Date().toISOString().slice(0, 10);
    const description = parts[1] || "Imported entry";
    const rawAmt = Number(parts[2]);
    if (!Number.isFinite(rawAmt) || rawAmt === 0) continue;

    const type = parts[3]
      ? normalizeType(parts[3], rawAmt)
      : rawAmt < 0
        ? "EXPENSE"
        : "INCOME";
    const category = (parts[4] || (type === "INCOME" ? "SALARY" : "OTHER"))
      .toUpperCase()
      .replace(/\s+/g, "_");

    parsed.push({
      date,
      description,
      amount: Math.abs(rawAmt),
      type,
      category,
    });
  }
  return parsed;
}

export function ImportPageView({
  accounts,
  initialAccountId,
}: {
  accounts: AccountOption[];
  initialAccountId?: string;
}) {
  const router = useRouter();
  const {
    state: { currency, numberMode, privacyMode },
  } = usePreferences();

  const [accountId, setAccountId] = useState(
    initialAccountId && accounts.some((a) => a.id === initialAccountId)
      ? initialAccountId
      : accounts[0]?.id ?? ""
  );
  const [csvText, setCsvText] = useState(SAMPLE_CSV);
  const [importing, setImporting] = useState(false);

  const rows = useMemo(() => parseCsvText(csvText), [csvText]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
    toast.success(`Loaded ${file.name}`);
  };

  const handleDownloadSample = () => {
    const blob = new Blob([SAMPLE_CSV], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "outlay-statement-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async () => {
    if (!accountId) {
      toast.error("Select a target account first");
      return;
    }
    if (rows.length === 0) {
      toast.error("No valid rows found in CSV");
      return;
    }

    setImporting(true);
    let successCount = 0;
    try {
      for (const row of rows) {
        const res = await fetch("/api/transactions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            accountId,
            type: row.type,
            category: row.category,
            description: row.description,
            amount: row.amount,
            currency,
            date: row.date,
            isRecurring: false,
            tags: "csv-import",
          }),
        });
        if (res.ok) successCount++;
      }
      toast.success(`Imported ${successCount} of ${rows.length} entries`);
      router.push(`/transactions?accountId=${accountId}`);
      router.refresh();
    } catch {
      toast.error("Statement import interrupted");
    } finally {
      setImporting(false);
    }
  };

  const handleQuickAdd = (kind: QuickAddKind) => {
    if (kind === "expense") router.push("/transactions/new?type=EXPENSE");
    else if (kind === "income") router.push("/transactions/new?type=INCOME");
    else if (kind === "asset") router.push("/assets/new");
    else if (kind === "liability") router.push("/liabilities/new");
    else if (kind === "account") router.push("/accounts?new=1");
    else if (kind === "snapshot") router.push("/wealth-insights?tab=snapshots&new=1");
  };

  return (
    <AppShell onQuickAdd={handleQuickAdd}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl text-[var(--foreground)]">Import</h1>
            <p className="text-xs text-[var(--muted-foreground)]">
              Bulk import CSV bank statements cleanly into any ledger account
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadSample}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3.5 py-2 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--secondary)]"
          >
            <HiOutlineArrowDownTray className="h-3.5 w-3.5" />
            Sample CSV
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <CardRoot className="space-y-4 lg:col-span-5">
            <CardTitle>Statement Source</CardTitle>

            <div>
              <label className="text-xs font-medium text-[var(--foreground)]">
                Target Account
              </label>
              {accounts.length === 0 ? (
                <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                  <Link href="/accounts?new=1" className="text-[var(--primary)] underline">
                    Create an account
                  </Link>{" "}
                  before importing transactions.
                </p>
              ) : (
                <select
                  value={accountId}
                  onChange={(e) => setAccountId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs outline-none focus:border-[var(--ring)]"
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.type})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label className="text-xs font-medium text-[var(--foreground)]">
                Upload CSV file
              </label>
              <label className="mt-1 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border)] bg-[var(--background)] px-4 py-4 text-xs font-medium text-[var(--muted-foreground)] hover:border-[var(--primary)]/50 hover:text-[var(--foreground)]">
                <HiOutlineArrowUpTray className="h-4 w-4" />
                <span>Choose .csv file</span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>

            <div>
              <label className="text-xs font-medium text-[var(--foreground)]">
                Or paste CSV rows (date, description, amount, type, category)
              </label>
              <textarea
                rows={7}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] p-3 font-mono text-[11px] leading-relaxed outline-none focus:border-[var(--ring)]"
              />
            </div>

            <button
              type="button"
              disabled={importing || rows.length === 0 || !accountId}
              onClick={handleImport}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] py-2.5 text-xs font-medium text-[var(--primary-foreground)] hover:opacity-95 disabled:opacity-60"
            >
              <HiOutlineCheckCircle className="h-4 w-4" />
              {importing ? "Importing..." : `Import ${rows.length} Entries`}
            </button>
          </CardRoot>

          <CardRoot className="lg:col-span-7">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HiOutlineDocumentText className="h-4 w-4 text-[var(--primary)]" />
                <CardTitle>Preview ({rows.length} parsed)</CardTitle>
              </div>
              <span className="chip-pill text-[var(--muted-foreground)]">
                Ready for ledger
              </span>
            </div>

            {rows.length === 0 ? (
              <p className="py-12 text-center text-xs text-[var(--muted-foreground)]">
                Paste CSV rows or upload a statement file to preview detected entries.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-[11px] font-medium text-[var(--muted-foreground)]">
                      <th className="py-2 pr-3">Date</th>
                      <th className="px-2 py-2">Description</th>
                      <th className="px-2 py-2">Type</th>
                      <th className="px-2 py-2">Category</th>
                      <th className="py-2 pl-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {rows.map((r, i) => (
                      <tr key={i}>
                        <td className="py-2 pr-3 tabular-nums text-[var(--muted-foreground)]">
                          {formatShortDate(r.date)}
                        </td>
                        <td className="px-2 py-2 font-medium text-[var(--foreground)]">
                          {r.description}
                        </td>
                        <td className="px-2 py-2">
                          <span className="chip-pill">{r.type}</span>
                        </td>
                        <td className="px-2 py-2 text-[var(--muted-foreground)]">
                          {r.category}
                        </td>
                        <td className="py-2 pl-2 text-right font-semibold tabular-nums">
                          {formatMoney(r.amount, {
                            currency,
                            mode: numberMode,
                            masked: privacyMode,
                          })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardRoot>
        </div>
      </div>
    </AppShell>
  );
}
