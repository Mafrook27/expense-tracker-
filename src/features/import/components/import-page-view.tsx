"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  HiOutlineArrowDownTray,
  HiOutlineArrowUpTray,
  HiOutlineCheckCircle,
  HiOutlineChevronDown,
  HiOutlineChevronRight,
  HiOutlineXMark,
} from "react-icons/hi2";
import { toast } from "sonner";
import { INDIAN_BANKS_CATALOG } from "@/shared/data/indian-banks";
import {
  ASSET_CATEGORY_LABELS,
  formatMoney,
  formatShortDate,
  type TransactionType,
} from "@/shared/lib/format";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { AppShell, type QuickAddKind } from "@/shared/ui/app-shell";
import { BankLogoBadge } from "@/shared/ui/bank-logo";
import { CardRoot } from "@/shared/ui/card";

interface ImportAccountOption {
  id: string;
  name: string;
  type: string;
  institution: string;
  bankSlug: string | null;
  balance: number;
  currency: string;
}

interface ExistingAssetOption {
  id: string;
  name: string;
  category: string;
  subType: string;
}

interface ParsedTxRow {
  date: string;
  description: string;
  amount: number;
  type: TransactionType;
  category: string;
}

interface ParsedAssetRow {
  name: string;
  category: string;
  subType: string;
  investedAmount: number;
  currentValue: number;
  geography: string;
  institution: string | null;
  tags: string;
}

interface RecentImportEntry {
  id: string;
  kind: "transactions" | "assets";
  count: number;
  sourceName: string;
  timestamp: string;
}

const TX_TEMPLATE = `date,description,amount,currency,type,category,notes
2026-12-01,Monthly Salary,125000,INR,IN,SALARY,Payroll credit
2026-12-02,Swiggy Order,540,INR,OUT,FOOD,Dinner
2026-12-03,Fresh Market Groceries,2450,INR,OUT,GROCERIES,Weekly supplies
2026-12-04,NIFTY 50 Index SIP,15000,INR,INVESTMENT,INVESTMENT,Monthly SIP`;

const ASSET_TEMPLATE = `name,category,sub_type,invested,current_value,geography,institution,tags
NIFTYBEES,EQUITY,ETF,45000,48200,India,Zerodha,core
HDFC Liquid Fund,DEBT,Mutual Fund,80000,82900,India,HDFC Bank,emergency
Sovereign Gold Bond,COMMODITIES,Gold Bond,50000,56500,India,SBI,long-term`;

const BROKERS = ["Zerodha", "Groww", "Upstox", "Angel One", "INDmoney", "Kuvera"];

const BANK_GUIDE_BANKS = INDIAN_BANKS_CATALOG.filter((b) => b.popular).slice(0, 18);

function splitDelimitedLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function parseFlexibleDate(raw: string): string {
  const s = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const dmy = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    const [, d, m, y] = dmy;
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  return new Date().toISOString().slice(0, 10);
}

function cleanNumeric(raw: string | undefined): number {
  if (!raw) return 0;
  const normalized = raw.replace(/[₹$,\s]/g, "");
  const n = Number(normalized);
  return Number.isFinite(n) ? n : 0;
}

function autoDetectCategory(desc: string, type: TransactionType): string {
  const d = desc.toLowerCase();
  if (type === "INCOME") {
    if (d.includes("dividend")) return "DIVIDEND";
    if (d.includes("salary") || d.includes("payroll")) return "SALARY";
    return "OTHER";
  }
  if (type === "INVESTMENT") return "INVESTMENT";
  if (d.includes("swiggy") || d.includes("zomato") || d.includes("cafe") || d.includes("restaurant"))
    return "FOOD";
  if (d.includes("bigbasket") || d.includes("blinkit") || d.includes("zepto") || d.includes("grocery"))
    return "GROCERIES";
  if (d.includes("uber") || d.includes("ola") || d.includes("metro") || d.includes("fuel"))
    return "TRANSPORT";
  if (d.includes("amazon") || d.includes("flipkart") || d.includes("myntra"))
    return "SHOPPING";
  if (d.includes("apollo") || d.includes("pharmacy") || d.includes("hospital") || d.includes("clinic"))
    return "HEALTHCARE";
  if (d.includes("netflix") || d.includes("spotify") || d.includes("prime"))
    return "SUBSCRIPTIONS";
  if (d.includes("electricity") || d.includes("airtel") || d.includes("jio") || d.includes("broadband"))
    return "UTILITIES";
  if (d.includes("rent")) return "RENTAL";
  if (d.includes("sip") || d.includes("zerodha") || d.includes("groww") || d.includes("mutual"))
    return "INVESTMENT";
  return "OTHER";
}

function parseTransactionStatement(text: string): ParsedTxRow[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const delimiter = lines[0].includes("\t") ? "\t" : ",";
  const firstCells = splitDelimitedLine(lines[0], delimiter).map((c) =>
    c.toLowerCase().replace(/[^a-z0-9_/]/g, "")
  );

  const hasHeader =
    firstCells.some((c) =>
      ["date", "txndate", "description", "narration", "particulars", "amount", "debit", "withdrawal"].includes(c)
    );

  const idxOf = (names: string[]) =>
    firstCells.findIndex((c) => names.some((n) => c === n || c.includes(n)));

  const dateCol = hasHeader ? idxOf(["date", "txndate"]) : 0;
  const descCol = hasHeader
    ? idxOf(["description", "narration", "particulars", "remarks"])
    : 1;
  const amtCol = hasHeader ? idxOf(["amount"]) : 2;
  const debitCol = hasHeader ? idxOf(["withdrawal", "debit", "dr"]) : -1;
  const creditCol = hasHeader ? idxOf(["deposit", "credit", "cr"]) : -1;
  const typeCol = hasHeader ? idxOf(["type", "drcr"]) : 4;
  const catCol = hasHeader ? idxOf(["category"]) : 5;

  const start = hasHeader ? 1 : 0;
  const parsed: ParsedTxRow[] = [];

  for (let i = start; i < lines.length && parsed.length < 2000; i++) {
    const row = splitDelimitedLine(lines[i], delimiter);
    if (row.length < 2) continue;

    const date = parseFlexibleDate(row[Math.max(0, dateCol)] ?? "");
    const description =
      (descCol >= 0 ? row[descCol] : row[1])?.trim() || "Imported entry";

    let rawAmt = amtCol >= 0 ? cleanNumeric(row[amtCol]) : 0;
    let detectedType: TransactionType = "EXPENSE";

    if (debitCol >= 0 || creditCol >= 0) {
      const dr = debitCol >= 0 ? cleanNumeric(row[debitCol]) : 0;
      const cr = creditCol >= 0 ? cleanNumeric(row[creditCol]) : 0;
      if (cr > 0) {
        rawAmt = cr;
        detectedType = "INCOME";
      } else if (dr > 0) {
        rawAmt = dr;
        detectedType = "EXPENSE";
      }
    }

    if (rawAmt === 0) continue;

    if (typeCol >= 0 && row[typeCol]) {
      const t = row[typeCol].trim().toUpperCase();
      if (["IN", "INCOME", "CR", "CREDIT"].includes(t)) detectedType = "INCOME";
      else if (["INVESTMENT", "SIP"].includes(t)) detectedType = "INVESTMENT";
      else if (["TRANSFER"].includes(t)) detectedType = "TRANSFER";
      else if (["OUT", "EXPENSE", "DR", "DEBIT"].includes(t)) detectedType = "EXPENSE";
    } else if (rawAmt < 0) {
      detectedType = "EXPENSE";
    }

    const explicitCat = catCol >= 0 ? row[catCol]?.trim() : "";
    const category = explicitCat
      ? explicitCat.toUpperCase().replace(/\s+/g, "_")
      : autoDetectCategory(description, detectedType);

    parsed.push({
      date,
      description,
      amount: Math.abs(rawAmt),
      type: detectedType,
      category,
    });
  }
  return parsed;
}

function parseAssetFile(
  text: string,
  defaultCategory: string,
  defaultInstitution: string | null
): ParsedAssetRow[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const delimiter = lines[0].includes("\t") ? "\t" : ",";
  const firstCells = splitDelimitedLine(lines[0], delimiter).map((c) =>
    c.toLowerCase().replace(/[^a-z0-9_]/g, "")
  );

  const hasHeader = firstCells.some((c) =>
    ["name", "instrument", "symbol", "invested", "current", "value", "curval"].includes(c)
  );

  const idxOf = (names: string[]) =>
    firstCells.findIndex((c) => names.some((n) => c === n || c.includes(n)));

  const nameCol = hasHeader ? idxOf(["name", "instrument", "symbol"]) : 0;
  const catCol = hasHeader ? idxOf(["category", "class"]) : 1;
  const subCol = hasHeader ? idxOf(["sub_type", "subtype", "type"]) : 2;
  const qtyCol = hasHeader ? idxOf(["qty", "quantity"]) : -1;
  const avgCol = hasHeader ? idxOf(["avgcost", "avg"]) : -1;
  const invCol = hasHeader ? idxOf(["invested", "cost", "buyvalue"]) : 3;
  const curCol = hasHeader ? idxOf(["current_value", "curval", "current", "value"]) : 4;
  const geoCol = hasHeader ? idxOf(["geography", "country"]) : 5;
  const instCol = hasHeader ? idxOf(["institution", "broker"]) : 6;
  const tagCol = hasHeader ? idxOf(["tags", "tag"]) : 7;

  const start = hasHeader ? 1 : 0;
  const parsed: ParsedAssetRow[] = [];

  for (let i = start; i < lines.length && parsed.length < 500; i++) {
    const row = splitDelimitedLine(lines[i], delimiter);
    const name = (nameCol >= 0 ? row[nameCol] : row[0])?.trim();
    if (!name) continue;

    let investedAmount = invCol >= 0 ? cleanNumeric(row[invCol]) : 0;
    if (investedAmount === 0 && qtyCol >= 0 && avgCol >= 0) {
      investedAmount = cleanNumeric(row[qtyCol]) * cleanNumeric(row[avgCol]);
    }
    const currentValue =
      (curCol >= 0 ? cleanNumeric(row[curCol]) : 0) || investedAmount;

    const rawCat = catCol >= 0 ? row[catCol]?.trim().toUpperCase().replace(/\s+/g, "_") : "";
    const validCat = ASSET_CATEGORY_LABELS[rawCat] ? rawCat : defaultCategory;

    parsed.push({
      name,
      category: validCat,
      subType: (subCol >= 0 ? row[subCol]?.trim() : "") || "Equity Mutual Fund",
      investedAmount,
      currentValue,
      geography: (geoCol >= 0 ? row[geoCol]?.trim() : "") || "India",
      institution:
        (instCol >= 0 ? row[instCol]?.trim() : "") || defaultInstitution,
      tags: (tagCol >= 0 ? row[tagCol]?.trim() : "") || "",
    });
  }
  return parsed;
}

export function ImportPageView({
  accounts,
  existingAssets,
  initialAccountId,
  initialSection = "transactions",
}: {
  accounts: ImportAccountOption[];
  existingAssets: ExistingAssetOption[];
  initialAccountId?: string;
  initialSection?: "assets" | "transactions";
}) {
  const router = useRouter();
  const {
    state: { currency, numberMode, privacyMode },
  } = usePreferences();

  const [section, setSection] = useState<"assets" | "transactions">(initialSection);
  const [txSource, setTxSource] = useState<"bank" | "standard">("bank");
  const [assetSource, setAssetSource] = useState<"broker" | "standard">("standard");
  const [assetMode, setAssetMode] = useState<"append" | "update">("append");

  const [accountId, setAccountId] = useState(
    initialAccountId && accounts.some((a) => a.id === initialAccountId)
      ? initialAccountId
      : accounts[0]?.id ?? ""
  );
  const [selectedBankSlug, setSelectedBankSlug] = useState(
    accounts.find((a) => a.id === initialAccountId)?.bankSlug || "hdfc"
  );
  const [selectedBroker, setSelectedBroker] = useState("Zerodha");
  const [defaultAssetClass, setDefaultAssetClass] = useState("EQUITY");
  const [guideOpen, setGuideOpen] = useState(false);

  const [fileName, setFileName] = useState<string | null>(null);
  const [rawText, setRawText] = useState("");
  const [dragging, setDragging] = useState(false);
  const [importing, setImporting] = useState(false);

  const [recentOpen, setRecentOpen] = useState(false);
  const [recentImports, setRecentImports] = useState<RecentImportEntry[]>([]);

  const selectedBank =
    BANK_GUIDE_BANKS.find((b) => b.slug === selectedBankSlug) ?? BANK_GUIDE_BANKS[0];
  const selectedAccount = accounts.find((a) => a.id === accountId);

  const parsedTxRows = useMemo(
    () => (section === "transactions" && rawText ? parseTransactionStatement(rawText) : []),
    [section, rawText]
  );

  const parsedAssetRows = useMemo(
    () =>
      section === "assets" && rawText
        ? parseAssetFile(
            rawText,
            defaultAssetClass,
            assetSource === "broker" ? selectedBroker : null
          )
        : [],
    [section, rawText, defaultAssetClass, assetSource, selectedBroker]
  );

  const loadUploadedFile = async (file: File) => {
    const text = await file.text();
    setFileName(file.name);
    setRawText(text);
    toast.success(`Loaded ${file.name}`);
  };

  const handleFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) await loadUploadedFile(file);
  };

  const handleDrop = async (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) await loadUploadedFile(file);
  };

  const downloadTemplate = (filename: string, content: string) => {
    const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCommitImport = async () => {
    setImporting(true);
    try {
      if (section === "transactions") {
        if (!accountId) {
          toast.error("Choose a target account first");
          return;
        }
        let okCount = 0;
        for (const r of parsedTxRows) {
          const res = await fetch("/api/transactions", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              accountId,
              type: r.type,
              category: r.category,
              description: r.description,
              amount: r.amount,
              currency,
              date: r.date,
              isRecurring: false,
              tags: "import",
            }),
          });
          if (res.ok) okCount++;
        }
        toast.success(`Imported ${okCount} of ${parsedTxRows.length} transactions`);
        setRecentImports((prev) => [
          {
            id: crypto.randomUUID(),
            kind: "transactions",
            count: okCount,
            sourceName: fileName ?? "Statement",
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          },
          ...prev,
        ]);
        setRawText("");
        setFileName(null);
        router.refresh();
      } else {
        const assetByLowerName = new Map(
          existingAssets.map((a) => [a.name.trim().toLowerCase(), a])
        );
        let okCount = 0;
        for (const row of parsedAssetRows) {
          const match =
            assetMode === "update"
              ? assetByLowerName.get(row.name.trim().toLowerCase())
              : undefined;
          const url = match ? `/api/assets/${match.id}` : "/api/assets";
          const method = match ? "PATCH" : "POST";
          const res = await fetch(url, {
            method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...row,
              currency,
            }),
          });
          if (res.ok) okCount++;
        }
        toast.success(
          `${assetMode === "update" ? "Updated/synced" : "Imported"} ${okCount} assets`
        );
        setRecentImports((prev) => [
          {
            id: crypto.randomUUID(),
            kind: "assets",
            count: okCount,
            sourceName: fileName ?? "Holdings",
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          },
          ...prev,
        ]);
        setRawText("");
        setFileName(null);
        router.refresh();
      }
    } catch {
      toast.error("Import encountered an error");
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

  const dropZone = (subtitle: string) => (
    <label
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-6 py-10 text-center transition-colors ${
        dragging
          ? "border-[var(--primary)] bg-[var(--accent)]/50"
          : "border-[var(--border)] bg-[var(--background)]/55 hover:border-[var(--primary)]/50"
      }`}
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--secondary)] text-[var(--muted-foreground)]">
        <HiOutlineArrowUpTray className="h-5 w-5" />
      </span>
      <p className="mt-3 text-sm font-medium text-[var(--foreground)]">
        {fileName ? `Loaded: ${fileName}` : "Drag & drop your file here"}
      </p>
      <p className="mt-1 text-xs text-[var(--muted-foreground)]">{subtitle}</p>
      <input
        type="file"
        accept=".csv,.tsv,text/csv,text/tab-separated-values"
        onChange={handleFileInput}
        className="hidden"
      />
    </label>
  );

  return (
    <AppShell onQuickAdd={handleQuickAdd}>
      <div className="mx-auto max-w-4xl space-y-5">
        <div>
          <h1 className="font-display text-3xl text-[var(--foreground)]">Import</h1>
          <p className="text-xs text-[var(--muted-foreground)]">
            Bulk import assets, income &amp; expenses
          </p>
        </div>

        {/* Top Category Switcher: Assets | Income & Expenses */}
        <div className="inline-flex rounded-xl bg-[var(--secondary)] p-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setSection("assets");
              setRawText("");
              setFileName(null);
            }}
            className={`rounded-lg px-4 py-1.5 transition-colors ${
              section === "assets"
                ? "bg-[var(--card)] text-[var(--foreground)] shadow-xs"
                : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            }`}
          >
            Assets
          </button>
          <button
            type="button"
            onClick={() => {
              setSection("transactions");
              setRawText("");
              setFileName(null);
            }}
            className={`rounded-lg px-4 py-1.5 transition-colors ${
              section === "transactions"
                ? "bg-[var(--card)] text-[var(--foreground)] shadow-xs"
                : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            }`}
          >
            Income &amp; Expenses
          </button>
        </div>

        {section === "transactions" ? (
          <div className="space-y-4">
            {/* Sub-mode Switcher */}
            <div className="inline-flex rounded-xl bg-[var(--secondary)] p-1 text-xs font-medium">
              <button
                type="button"
                onClick={() => setTxSource("bank")}
                className={`rounded-lg px-3.5 py-1.5 transition-colors ${
                  txSource === "bank"
                    ? "bg-[var(--card)] text-[var(--foreground)] shadow-xs"
                    : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                }`}
              >
                Import from Bank
              </button>
              <button
                type="button"
                onClick={() => setTxSource("standard")}
                className={`rounded-lg px-3.5 py-1.5 transition-colors ${
                  txSource === "standard"
                    ? "bg-[var(--card)] text-[var(--foreground)] shadow-xs"
                    : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                }`}
              >
                Standard Import
              </button>
            </div>

            {txSource === "bank" ? (
              <CardRoot className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs font-semibold text-[var(--foreground)]">
                    Upload statement
                  </p>
                  {accounts.length > 0 ? (
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-[var(--muted-foreground)]">Account:</span>
                      <select
                        value={accountId}
                        onChange={(e) => setAccountId(e.target.value)}
                        className="rounded-lg border border-[var(--input)] bg-[var(--background)] px-2.5 py-1 text-xs font-medium outline-none"
                      >
                        {accounts.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : null}
                </div>

                {dropZone("or click to browse · CSV or TSV · up to 2,000 rows")}

                <p className="text-[11px] text-[var(--muted-foreground)]">
                  Auto-detects statement columns across Indian banks (`narration`, `particulars`, `withdrawal/deposit`, `dr/cr`).
                </p>

                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-xs text-[var(--muted-foreground)]">Bank</span>
                  <div className="inline-flex items-center gap-2 rounded-xl border border-[var(--input)] bg-[var(--background)] px-2.5 py-1.5">
                    <BankLogoBadge
                      bankSlug={selectedBank.slug}
                      institution={selectedBank.name}
                      size="sm"
                    />
                    <select
                      aria-label="Select Bank"
                      value={selectedBankSlug}
                      onChange={(e) => setSelectedBankSlug(e.target.value)}
                      className="bg-transparent text-xs font-medium text-[var(--foreground)] outline-none"
                    >
                      {BANK_GUIDE_BANKS.map((b) => (
                        <option key={b.slug} value={b.slug}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setGuideOpen((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--primary)] hover:underline"
                  >
                    {guideOpen ? (
                      <HiOutlineChevronDown className="h-3.5 w-3.5" />
                    ) : (
                      <HiOutlineChevronRight className="h-3.5 w-3.5" />
                    )}
                    Where do I get this file from {selectedBank.name}?
                  </button>
                  {guideOpen ? (
                    <p className="mt-2 rounded-xl border border-[var(--border)] bg-[var(--background)]/70 p-3 text-xs leading-relaxed text-[var(--muted-foreground)]">
                      Log in to {selectedBank.name} NetBanking → Accounts → Account Statement → choose date range → export as <strong>CSV / Tab-delimited</strong> statement and drop it above.
                    </p>
                  ) : null}
                </div>
              </CardRoot>
            ) : (
              <div className="space-y-4">
                <CardRoot>
                  <p className="text-xs font-semibold text-[var(--foreground)]">
                    Step 1: Choose Account
                  </p>
                  <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                    Income and expense rows are assigned to the account you pick here.
                  </p>
                  {accounts.length === 0 ? (
                    <p className="mt-3 text-xs text-[var(--muted-foreground)]">
                      <Link href="/accounts?new=1" className="text-[var(--primary)] underline">
                        Create an account
                      </Link>{" "}
                      first.
                    </p>
                  ) : (
                    <div className="mt-3 flex items-center gap-2.5 rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2">
                      <BankLogoBadge
                        bankSlug={selectedAccount?.bankSlug}
                        institution={selectedAccount?.institution}
                        size="sm"
                      />
                      <select
                        value={accountId}
                        onChange={(e) => setAccountId(e.target.value)}
                        className="w-full bg-transparent text-xs font-medium text-[var(--foreground)] outline-none"
                      >
                        {accounts.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name} · {a.institution}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </CardRoot>

                <CardRoot>
                  <p className="text-xs font-semibold text-[var(--foreground)]">
                    Step 2: Download Template
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--background)]/70 px-4 py-3">
                    <div>
                      <p className="text-xs font-semibold text-[var(--foreground)]">
                        Transaction CSV Template
                      </p>
                      <p className="text-[11px] text-[var(--muted-foreground)]">
                        Columns: date, description, amount, currency, type, category, notes
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => downloadTemplate("outlay-transactions-template.csv", TX_TEMPLATE)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--primary)] hover:underline"
                    >
                      <HiOutlineArrowDownTray className="h-3.5 w-3.5" />
                      Download
                    </button>
                  </div>
                </CardRoot>

                <CardRoot>
                  <p className="text-xs font-semibold text-[var(--foreground)]">
                    Step 3: Prepare Your File
                  </p>
                  <div className="mt-3 overflow-x-auto rounded-xl border border-[var(--border)]">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[var(--border)] bg-[var(--background)] text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                          <th className="px-3 py-2">Column</th>
                          <th className="px-3 py-2">What to put</th>
                          <th className="px-3 py-2">Example</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)] text-xs">
                        <tr>
                          <td className="px-3 py-2.5 font-mono text-[11px]">type</td>
                          <td className="px-3 py-2.5 text-[var(--muted-foreground)]">
                            IN, OUT, or TRANSFER per row (also accepts INCOME / EXPENSE / CR / DR).
                          </td>
                          <td className="px-3 py-2.5 font-mono text-[11px] text-[var(--primary)]">
                            IN
                          </td>
                        </tr>
                        <tr>
                          <td className="px-3 py-2.5 font-mono text-[11px]">date</td>
                          <td className="px-3 py-2.5 text-[var(--muted-foreground)]">
                            Date of transaction
                          </td>
                          <td className="px-3 py-2.5 font-mono text-[11px] text-[var(--primary)]">
                            2026-12-01 or 01/12/2026
                          </td>
                        </tr>
                        <tr>
                          <td className="px-3 py-2.5 font-mono text-[11px]">amount</td>
                          <td className="px-3 py-2.5 text-[var(--muted-foreground)]">
                            Positive number (negative values auto-treated as Expense)
                          </td>
                          <td className="px-3 py-2.5 font-mono text-[11px] text-[var(--primary)]">
                            3200
                          </td>
                        </tr>
                        <tr>
                          <td className="px-3 py-2.5 font-mono text-[11px]">category</td>
                          <td className="px-3 py-2.5 text-[var(--muted-foreground)]">
                            Optional — leave blank to auto-detect (&ldquo;Swiggy&rdquo; → Food, &ldquo;Salary&rdquo; → Salary)
                          </td>
                          <td className="px-3 py-2.5 font-mono text-[11px] text-[var(--primary)]">
                            FOOD
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <p className="mt-2.5 text-[11px] text-[var(--muted-foreground)]">
                    Works with bank statement exports too. Columns like{" "}
                    <code className="rounded bg-[var(--secondary)] px-1">narration</code>,{" "}
                    <code className="rounded bg-[var(--secondary)] px-1">particulars</code>, and{" "}
                    <code className="rounded bg-[var(--secondary)] px-1">dr/cr</code> are recognised automatically.
                  </p>
                </CardRoot>

                <CardRoot>
                  <p className="mb-3 text-xs font-semibold text-[var(--foreground)]">
                    Step 4: Upload File
                  </p>
                  {dropZone("Drop your CSV / TSV here · Max 2,000 rows")}
                </CardRoot>
              </div>
            )}

            {/* Preview Table once file loaded */}
            {parsedTxRows.length > 0 ? (
              <CardRoot className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[var(--foreground)]">
                    Preview ({parsedTxRows.length} entries ready)
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setRawText("");
                        setFileName(null);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                    >
                      <HiOutlineXMark className="h-3.5 w-3.5" />
                      Clear
                    </button>
                    <button
                      type="button"
                      disabled={importing || !accountId}
                      onClick={handleCommitImport}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 py-1.5 text-xs font-medium text-[var(--primary-foreground)] hover:opacity-95 disabled:opacity-60"
                    >
                      <HiOutlineCheckCircle className="h-3.5 w-3.5" />
                      {importing ? "Importing..." : `Import ${parsedTxRows.length} Entries`}
                    </button>
                  </div>
                </div>

                <div className="max-h-72 overflow-y-auto">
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
                      {parsedTxRows.slice(0, 50).map((r, i) => (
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
              </CardRoot>
            ) : null}
          </div>
        ) : (
          /* Assets Import Section */
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex rounded-xl bg-[var(--secondary)] p-1 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setAssetSource("broker")}
                  className={`rounded-lg px-3.5 py-1.5 transition-colors ${
                    assetSource === "broker"
                      ? "bg-[var(--card)] text-[var(--foreground)] shadow-xs"
                      : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                  }`}
                >
                  Import from Broker
                </button>
                <button
                  type="button"
                  onClick={() => setAssetSource("standard")}
                  className={`rounded-lg px-3.5 py-1.5 transition-colors ${
                    assetSource === "standard"
                      ? "bg-[var(--card)] text-[var(--foreground)] shadow-xs"
                      : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                  }`}
                >
                  Standard Import
                </button>
              </div>

              <div className="inline-flex rounded-xl bg-[var(--secondary)] p-1 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setAssetMode("append")}
                  className={`rounded-lg px-3 py-1.5 transition-colors ${
                    assetMode === "append"
                      ? "bg-[var(--card)] text-[var(--foreground)] shadow-xs"
                      : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                  }`}
                >
                  Append
                </button>
                <button
                  type="button"
                  onClick={() => setAssetMode("update")}
                  className={`rounded-lg px-3 py-1.5 transition-colors ${
                    assetMode === "update"
                      ? "bg-[#FEF3C7] text-[#92400E] shadow-xs dark:bg-amber-500/20 dark:text-amber-300"
                      : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                  }`}
                >
                  Update by Name
                </button>
              </div>
            </div>

            {assetMode === "append" ? (
              <div className="rounded-xl border border-blue-500/20 bg-blue-500/8 px-4 py-2.5 text-xs text-blue-700 dark:text-blue-300">
                <strong>Append mode:</strong> imported assets are added alongside existing ones. Nothing is overwritten or deleted.
              </div>
            ) : (
              <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
                <strong>Update by Name mode:</strong> assets whose names match existing ones will have their invested value &amp; current value updated. Unmatched names are added as fresh entries.
              </div>
            )}

            {assetSource === "broker" ? (
              <CardRoot className="space-y-4">
                <p className="text-xs font-semibold text-[var(--foreground)]">
                  Upload holdings file
                </p>
                {dropZone("or click to browse · CSV or TSV · up to 500 rows")}

                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-xs text-[var(--muted-foreground)]">Broker</span>
                  <select
                    value={selectedBroker}
                    onChange={(e) => setSelectedBroker(e.target.value)}
                    className="rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-1.5 text-xs font-medium outline-none"
                  >
                    {BROKERS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setGuideOpen((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--primary)] hover:underline"
                  >
                    {guideOpen ? (
                      <HiOutlineChevronDown className="h-3.5 w-3.5" />
                    ) : (
                      <HiOutlineChevronRight className="h-3.5 w-3.5" />
                    )}
                    Where do I get this file from {selectedBroker}?
                  </button>
                  {guideOpen ? (
                    <p className="mt-2 rounded-xl border border-[var(--border)] bg-[var(--background)]/70 p-3 text-xs leading-relaxed text-[var(--muted-foreground)]">
                      Open {selectedBroker} Console / Holdings → click <strong>Download CSV</strong> (Instrument, Qty, Avg. cost, Cur. val) and upload it here.
                    </p>
                  ) : null}
                </div>
              </CardRoot>
            ) : (
              <div className="space-y-4">
                <CardRoot>
                  <p className="text-xs font-semibold text-[var(--foreground)]">
                    Step 1: Download Template
                  </p>
                  <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                    Download our CSV template with example entries, fill it in, and upload below.
                  </p>
                  <button
                    type="button"
                    onClick={() => downloadTemplate("outlay-assets-template.csv", ASSET_TEMPLATE)}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--secondary)]"
                  >
                    <HiOutlineArrowDownTray className="h-3.5 w-3.5" />
                    Download CSV Template
                  </button>
                  <p className="mt-2.5 text-[11px] text-[var(--muted-foreground)]">
                    Works with any asset class: Stocks &amp; Equity, Mutual Funds, Gold &amp; Silver, FD &amp; Debt, Real Estate, etc.
                  </p>
                </CardRoot>

                <CardRoot className="space-y-3">
                  <p className="text-xs font-semibold text-[var(--foreground)]">
                    Step 2: Upload File
                  </p>
                  <div>
                    <label className="text-[11px] text-[var(--muted-foreground)]">
                      Default Asset Class (for rows without a category column)
                    </label>
                    <select
                      value={defaultAssetClass}
                      onChange={(e) => setDefaultAssetClass(e.target.value)}
                      className="mt-1 block w-full max-w-xs rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-xs font-medium outline-none"
                    >
                      {Object.entries(ASSET_CATEGORY_LABELS).map(([k, lbl]) => (
                        <option key={k} value={k}>
                          {lbl}
                        </option>
                      ))}
                    </select>
                  </div>
                  {dropZone("Drag & drop your file here · .csv or .tsv · Max 500 rows")}
                </CardRoot>
              </div>
            )}

            {parsedAssetRows.length > 0 ? (
              <CardRoot className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[var(--foreground)]">
                    Preview ({parsedAssetRows.length} assets ready)
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setRawText("");
                        setFileName(null);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                    >
                      <HiOutlineXMark className="h-3.5 w-3.5" />
                      Clear
                    </button>
                    <button
                      type="button"
                      disabled={importing}
                      onClick={handleCommitImport}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 py-1.5 text-xs font-medium text-[var(--primary-foreground)] hover:opacity-95 disabled:opacity-60"
                    >
                      <HiOutlineCheckCircle className="h-3.5 w-3.5" />
                      {importing ? "Syncing..." : `Import ${parsedAssetRows.length} Assets`}
                    </button>
                  </div>
                </div>

                <div className="max-h-72 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border)] text-[11px] font-medium text-[var(--muted-foreground)]">
                        <th className="py-2 pr-3">Name</th>
                        <th className="px-2 py-2">Category</th>
                        <th className="px-2 py-2 text-right">Invested</th>
                        <th className="py-2 pl-2 text-right">Current</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {parsedAssetRows.map((a, i) => (
                        <tr key={i}>
                          <td className="py-2 pr-3 font-medium text-[var(--foreground)]">
                            {a.name}
                          </td>
                          <td className="px-2 py-2">
                            <span className="chip-pill">
                              {ASSET_CATEGORY_LABELS[a.category] ?? a.category}
                            </span>
                          </td>
                          <td className="px-2 py-2 text-right tabular-nums text-[var(--muted-foreground)]">
                            {formatMoney(a.investedAmount, {
                              currency,
                              mode: numberMode,
                              masked: privacyMode,
                            })}
                          </td>
                          <td className="py-2 pl-2 text-right font-semibold tabular-nums">
                            {formatMoney(a.currentValue, {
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
              </CardRoot>
            ) : null}
          </div>
        )}

        {/* Recent Imports Accordion */}
        <CardRoot className="p-0">
          <button
            type="button"
            onClick={() => setRecentOpen((prev) => !prev)}
            className="flex w-full items-center justify-between px-5 py-3.5 text-left text-xs font-medium"
          >
            <span className="inline-flex items-center gap-2 text-[var(--foreground)]">
              {recentOpen ? (
                <HiOutlineChevronDown className="h-3.5 w-3.5 text-[var(--muted-foreground)]" />
              ) : (
                <HiOutlineChevronRight className="h-3.5 w-3.5 text-[var(--muted-foreground)]" />
              )}
              Recent imports
            </span>
            <span className="text-[var(--muted-foreground)]">
              {recentImports.length === 0 ? "none yet" : `${recentImports.length} batch`}
            </span>
          </button>

          {recentOpen && recentImports.length > 0 ? (
            <ul className="divide-y divide-[var(--border)] border-t border-[var(--border)] px-5 py-2 text-xs">
              {recentImports.map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-center justify-between py-2"
                >
                  <span className="font-medium text-[var(--foreground)]">
                    {entry.sourceName} ({entry.count} {entry.kind})
                  </span>
                  <span className="text-[var(--muted-foreground)]">{entry.timestamp}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </CardRoot>
      </div>
    </AppShell>
  );
}
