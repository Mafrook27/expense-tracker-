"use client";

import React, { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUpDown,
  Banknote,
  Briefcase,
  ChevronDown,
  ChevronRight,
  Coins,
  Cpu,
  Home,
  Landmark,
  LayoutGrid,
  Layers,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
  TrendingUp,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { WEALTH_TABS } from "@/shared/config/navigation";
import { ASSET_CATEGORY_LABELS, formatMoney } from "@/shared/lib/format";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { AppShell, type QuickAddKind } from "@/shared/ui/app-shell";
import { CardRoot } from "@/shared/ui/card";
import { SectionTabs } from "@/shared/ui/section-tabs";
import { AssetModal } from "@/features/assets/components/asset-modal";
import type {
  AssetCategory,
  AssetItem,
  AssetsSummary,
} from "@/features/assets/types";

interface AssetsPageViewProps {
  initialAssets: AssetItem[];
  initialSummary: AssetsSummary;
  initialCategory?: string;
  initialOpenNew?: boolean;
}

type SortKey = "value" | "gain" | "name";

function CategoryBadgeIcon({ category }: { category: AssetCategory }) {
  switch (category) {
    case "EQUITY":
      return (
        <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-blue-500/14 text-[#1E4D8C] dark:text-[#5A8FD6]">
          <TrendingUp className="h-3.5 w-3.5" />
        </span>
      );
    case "REAL_ESTATE":
      return (
        <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-amber-500/15 text-[#B7791F] dark:text-[#D4A030]">
          <Home className="h-3.5 w-3.5" />
        </span>
      );
    case "DEBT":
      return (
        <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-foreground)]">
          <Landmark className="h-3.5 w-3.5" />
        </span>
      );
    case "COMMODITIES":
      return (
        <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[var(--terracotta-soft)] text-[var(--terracotta)]">
          <Coins className="h-3.5 w-3.5" />
        </span>
      );
    case "CASH_SAVINGS":
      return (
        <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-emerald-500/14 text-[#246141] dark:text-[#4CA373]">
          <Banknote className="h-3.5 w-3.5" />
        </span>
      );
    case "CRYPTO":
      return (
        <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-purple-500/14 text-[#5B4A8A] dark:text-[#A493D6]">
          <Cpu className="h-3.5 w-3.5" />
        </span>
      );
    case "ALTERNATIVES":
      return (
        <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-teal-500/14 text-teal-700 dark:text-teal-300">
          <Layers className="h-3.5 w-3.5" />
        </span>
      );
    default:
      return (
        <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-slate-500/14 text-slate-600 dark:text-slate-300">
          <Briefcase className="h-3.5 w-3.5" />
        </span>
      );
  }
}

export function AssetsPageView({
  initialAssets,
  initialSummary,
  initialCategory = "ALL",
  initialOpenNew = false,
}: AssetsPageViewProps) {
  const router = useRouter();
  const {
    state: { currency, numberMode, privacyMode },
  } = usePreferences();

  const [allAssets, setAllAssets] = useState<AssetItem[]>(initialAssets);
  const [summary, setSummary] = useState<AssetsSummary>(initialSummary);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    initialCategory !== "ALL" ? [initialCategory] : []
  );
  const [selectedTag, setSelectedTag] = useState("ALL");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("value");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const [modalOpen, setModalOpen] = useState(initialOpenNew);
  const [editing, setEditing] = useState<AssetItem | null>(null);

  const reload = useCallback(async () => {
    const res = await fetch("/api/assets", { cache: "no-store" });
    if (!res.ok) return;
    const json = await res.json();
    setAllAssets(json.assets);
    setSummary(json.summary);
  }, []);

  const filteredAssets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allAssets
      .filter((a) => {
        if (
          selectedCategories.length > 0 &&
          !selectedCategories.includes(a.category)
        ) {
          return false;
        }
        if (selectedTag !== "ALL") {
          const tags = a.tags
            .split(",")
            .map((t) => t.trim().toLowerCase())
            .filter(Boolean);
          if (!tags.includes(selectedTag.toLowerCase())) return false;
        }
        if (q) {
          const hay = `${a.name} ${a.subType} ${a.institution ?? ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "gain") return b.gainPct - a.gainPct;
        if (sortBy === "name") return a.name.localeCompare(b.name);
        return b.currentValue - a.currentValue;
      });
  }, [allAssets, selectedCategories, selectedTag, search, sortBy]);

  const filteredTotals = useMemo(() => {
    const invested = filteredAssets.reduce((s, a) => s + a.investedAmount, 0);
    const current = filteredAssets.reduce((s, a) => s + a.currentValue, 0);
    const gain = current - invested;
    const gainPct = invested > 0 ? (gain / invested) * 100 : 0;
    return { invested, current, gain, gainPct };
  }, [filteredAssets]);

  const grouped = useMemo(() => {
    const map = new Map<AssetCategory, AssetItem[]>();
    for (const item of filteredAssets) {
      const list = map.get(item.category) ?? [];
      list.push(item);
      map.set(item.category, list);
    }
    return Array.from(map.entries()).map(([cat, items]) => {
      const invested = items.reduce((s, i) => s + i.investedAmount, 0);
      const current = items.reduce((s, i) => s + i.currentValue, 0);
      const gain = current - invested;
      const gainPct = invested > 0 ? (gain / invested) * 100 : 0;
      return { category: cat, items, invested, current, gainPct };
    });
  }, [filteredAssets]);

  const handleDelete = async (item: AssetItem) => {
    try {
      const res = await fetch(`/api/assets/${item.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      toast.success(`Removed "${item.name}"`);
      await reload();
    } catch {
      toast.error("Could not delete asset");
    }
  };

  const toggleCategoryChip = (cat: string) => {
    if (cat === "ALL") {
      setSelectedCategories([]);
      return;
    }
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleQuickAdd = (kind: QuickAddKind) => {
    if (kind === "asset") {
      setEditing(null);
      setModalOpen(true);
    } else if (kind === "expense") router.push("/transactions?new=EXPENSE");
    else if (kind === "income") router.push("/transactions?new=INCOME");
    else if (kind === "liability") router.push("/liabilities?new=1");
    else if (kind === "account") router.push("/accounts?new=1");
    else if (kind === "snapshot") router.push("/wealth-insights?tab=snapshots&new=1");
  };

  const positiveTotalGain = filteredTotals.gain >= 0;

  return (
    <AppShell onQuickAdd={handleQuickAdd} onDataReset={reload}>
      <div className="space-y-5">
        {/* Top Page Title + Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl text-[var(--foreground)]">Assets</h1>
            <p className="text-xs text-[var(--muted-foreground)]">
              {filteredAssets.length} {filteredAssets.length === 1 ? "asset" : "assets"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[var(--muted-foreground)]" />
              <input
                type="search"
                placeholder="Search..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-44 rounded-xl border border-[var(--input)] bg-[var(--card)] py-1.5 pr-3 pl-8.5 text-xs text-[var(--foreground)] outline-none transition-colors focus:border-[var(--ring)] sm:w-56"
              />
            </div>

            <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--card)] p-0.5">
              <button
                type="button"
                aria-label="Grid view"
                onClick={() => setViewMode("grid")}
                className={`rounded-lg p-1.5 transition-colors ${
                  viewMode === "grid"
                    ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                    : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="List view"
                onClick={() => setViewMode("list")}
                className={`rounded-lg p-1.5 transition-colors ${
                  viewMode === "list"
                    ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                    : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                }`}
              >
                <List className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-3.5 py-2 text-xs font-medium text-[var(--primary-foreground)] shadow-xs transition-all hover:opacity-95 active:scale-[0.98]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Asset
            </button>
          </div>
        </div>

        {/* Underline Wealth Tabs */}
        <SectionTabs tabs={WEALTH_TABS} />

        {/* Filter Bar */}
        <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-12">
          <div className="surface-clay rounded-2xl px-3.5 py-2.5 lg:col-span-6">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              Filter
            </span>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              {selectedCategories.length === 0 ? (
                <span className="rounded-full bg-[var(--secondary)] px-2.5 py-0.5 text-xs font-medium text-[var(--foreground)]">
                  All Categories
                </span>
              ) : (
                selectedCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCategoryChip(cat)}
                    className="inline-flex items-center gap-1 rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-xs font-medium text-[var(--accent-foreground)]"
                  >
                    <span>{ASSET_CATEGORY_LABELS[cat] ?? cat}</span>
                    <X className="h-3 w-3" />
                  </button>
                ))
              )}

              <select
                aria-label="Add category filter"
                value=""
                onChange={(e) => {
                  if (e.target.value) toggleCategoryChip(e.target.value);
                }}
                className="ml-auto bg-transparent text-xs text-[var(--muted-foreground)] outline-none"
              >
                <option value="">+ Category</option>
                {Object.entries(ASSET_CATEGORY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="surface-clay rounded-2xl px-3.5 py-2.5 lg:col-span-3">
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              Tags
              <select
                value={selectedTag}
                onChange={(e) => setSelectedTag(e.target.value)}
                className="mt-1 block w-full bg-transparent text-xs font-medium text-[var(--foreground)] outline-none"
              >
                <option value="ALL">Filter by tag</option>
                {summary.availableTags.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex items-center gap-2 lg:col-span-3">
            <div className="surface-clay flex-1 rounded-2xl px-3.5 py-2.5">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                Currency
              </span>
              <span className="mt-1 inline-block rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-xs font-medium text-[var(--accent-foreground)]">
                {currency}
              </span>
            </div>
            <button
              type="button"
              title={`Sorting by ${sortBy}`}
              onClick={() =>
                setSortBy((s) =>
                  s === "value" ? "gain" : s === "gain" ? "name" : "value"
                )
              }
              className="surface-clay-interactive flex h-full items-center gap-1.5 rounded-2xl px-3.5 text-xs font-medium text-[var(--foreground)]"
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              <span className="capitalize">{sortBy}</span>
            </button>
          </div>
        </div>

        {/* TOTAL ASSETS KPI Card */}
        <CardRoot>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
            Total Assets
          </p>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
                Invested
              </p>
              <p className="mt-1 text-lg font-semibold tabular-nums text-[var(--foreground)]">
                {formatMoney(filteredTotals.invested, {
                  currency,
                  mode: numberMode,
                  masked: privacyMode,
                })}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
                Current Value
              </p>
              <p className="mt-1 text-lg font-semibold tabular-nums text-[var(--foreground)]">
                {formatMoney(filteredTotals.current, {
                  currency,
                  mode: numberMode,
                  masked: privacyMode,
                })}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
                P&amp;L
              </p>
              <p
                className={`mt-1 text-lg font-semibold tabular-nums ${
                  positiveTotalGain ? "text-[var(--primary)]" : "text-[var(--destructive)]"
                }`}
              >
                {formatMoney(filteredTotals.gain, {
                  currency,
                  mode: numberMode,
                  signed: true,
                  masked: privacyMode,
                })}{" "}
                <span className="text-xs font-medium">
                  ({positiveTotalGain ? "+" : ""}
                  {filteredTotals.gainPct.toFixed(1)}%)
                </span>
              </p>
            </div>
          </div>
        </CardRoot>

        {/* Collapsible Category Groups */}
        {grouped.length === 0 ? (
          <CardRoot className="py-10 text-center">
            <p className="text-sm text-[var(--muted-foreground)]">
              No assets match your current filters.
            </p>
          </CardRoot>
        ) : (
          <div className="space-y-3">
            {grouped.map((group) => {
              const isCollapsed = collapsedGroups[group.category] ?? false;
              const positiveGroupGain = group.gainPct >= 0;

              return (
                <section
                  key={group.category}
                  className="surface-clay overflow-hidden rounded-2xl"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setCollapsedGroups((prev) => ({
                        ...prev,
                        [group.category]: !isCollapsed,
                      }))
                    }
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[var(--background)]/60"
                  >
                    <div className="flex items-center gap-2.5">
                      {isCollapsed ? (
                        <ChevronRight className="h-4 w-4 text-[var(--muted-foreground)]" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-[var(--muted-foreground)]" />
                      )}
                      <CategoryBadgeIcon category={group.category} />
                      <span className="text-sm font-semibold text-[var(--foreground)]">
                        {ASSET_CATEGORY_LABELS[group.category] ?? group.category}
                      </span>
                      <span className="rounded bg-[var(--secondary)] px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-[var(--muted-foreground)]">
                        {group.items.length}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-xs tabular-nums">
                      <span className="font-semibold text-[var(--foreground)]">
                        {formatMoney(group.current, {
                          currency,
                          mode: numberMode,
                          masked: privacyMode,
                        })}
                      </span>
                      <span
                        className={`font-medium ${
                          positiveGroupGain
                            ? "text-[var(--primary)]"
                            : "text-[var(--destructive)]"
                        }`}
                      >
                        {positiveGroupGain ? "↗ +" : "↘ "}
                        {group.gainPct.toFixed(1)}%
                      </span>
                    </div>
                  </button>

                  {!isCollapsed ? (
                    viewMode === "list" ? (
                      <div className="divide-y divide-[var(--border)] border-t border-[var(--border)]">
                        {group.items.map((item) => {
                          const weightPct =
                            filteredTotals.current > 0
                              ? (item.currentValue / filteredTotals.current) * 100
                              : 0;
                          const positiveGain = item.gainPct >= 0;

                          return (
                            <div
                              key={item.id}
                              className="group flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-[var(--background)]/55"
                            >
                              <div className="min-w-[180px] flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-medium text-[var(--foreground)]">
                                    {item.name}
                                  </span>
                                  {item.tags
                                    .split(",")
                                    .map((t) => t.trim())
                                    .filter(Boolean)
                                    .map((tag) => (
                                      <span
                                        key={tag}
                                        className="rounded bg-[var(--secondary)] px-1.5 py-0.5 text-[10px] text-[var(--muted-foreground)]"
                                      >
                                        {tag}
                                      </span>
                                    ))}
                                </div>
                                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                                  {item.subType}
                                  {item.institution ? ` · ${item.institution}` : ""} ·{" "}
                                  {item.geography}
                                </p>
                              </div>

                              <div className="flex items-center gap-5">
                                <span className="hidden text-xs tabular-nums text-[var(--muted-foreground)] sm:inline">
                                  {weightPct.toFixed(1)}%
                                </span>

                                <div className="text-right tabular-nums">
                                  <p className="text-sm font-semibold text-[var(--foreground)]">
                                    {formatMoney(item.currentValue, {
                                      currency,
                                      mode: numberMode,
                                      masked: privacyMode,
                                    })}
                                  </p>
                                  <p
                                    className={`text-[11px] font-medium ${
                                      positiveGain
                                        ? "text-[var(--primary)]"
                                        : "text-[var(--destructive)]"
                                    }`}
                                  >
                                    {positiveGain ? "+" : ""}
                                    {item.gainPct.toFixed(1)}%
                                  </p>
                                </div>

                                <div className="flex items-center gap-1 opacity-75 transition-opacity group-hover:opacity-100">
                                  <button
                                    type="button"
                                    aria-label={`Edit ${item.name}`}
                                    onClick={() => {
                                      setEditing(item);
                                      setModalOpen(true);
                                    }}
                                    className="rounded-lg p-1.5 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    aria-label={`Delete ${item.name}`}
                                    onClick={() => handleDelete(item)}
                                    className="rounded-lg p-1.5 text-[var(--muted-foreground)] transition-colors hover:bg-red-500/10 hover:text-[var(--destructive)]"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-3 border-t border-[var(--border)] p-4 sm:grid-cols-2 lg:grid-cols-3">
                        {group.items.map((item) => {
                          const positiveGain = item.gainPct >= 0;
                          const weightPct =
                            filteredTotals.current > 0
                              ? (item.currentValue / filteredTotals.current) * 100
                              : 0;
                          return (
                            <div
                              key={item.id}
                              className="group surface-clay-interactive flex flex-col justify-between rounded-xl bg-[var(--background)] p-4"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold text-[var(--foreground)]">
                                    {item.name}
                                  </p>
                                  <p className="mt-0.5 truncate text-xs text-[var(--muted-foreground)]">
                                    {item.subType}
                                    {item.institution ? ` · ${item.institution}` : ""}
                                  </p>
                                </div>
                                <div className="flex shrink-0 items-center gap-1 opacity-75 transition-opacity group-hover:opacity-100">
                                  <button
                                    type="button"
                                    aria-label={`Edit ${item.name}`}
                                    onClick={() => {
                                      setEditing(item);
                                      setModalOpen(true);
                                    }}
                                    className="rounded-lg p-1.5 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
                                  >
                                    <Pencil className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    aria-label={`Delete ${item.name}`}
                                    onClick={() => handleDelete(item)}
                                    className="rounded-lg p-1.5 text-[var(--muted-foreground)] transition-colors hover:bg-red-500/10 hover:text-[var(--destructive)]"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                </div>
                              </div>

                              <div className="mt-4">
                                <div className="flex items-baseline justify-between gap-2 tabular-nums">
                                  <span className="text-base font-semibold text-[var(--foreground)]">
                                    {formatMoney(item.currentValue, {
                                      currency,
                                      mode: numberMode,
                                      masked: privacyMode,
                                    })}
                                  </span>
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                                      positiveGain
                                        ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                                        : "bg-red-500/10 text-[var(--destructive)]"
                                    }`}
                                  >
                                    {positiveGain ? "+" : ""}
                                    {item.gainPct.toFixed(1)}%
                                  </span>
                                </div>

                                <div className="mt-2.5 flex items-center gap-2">
                                  <div className="h-1 flex-1 overflow-hidden rounded-full bg-[var(--secondary)]">
                                    <div
                                      style={{ width: `${Math.min(100, weightPct)}%` }}
                                      className="h-full rounded-full bg-[var(--primary)]/70"
                                    />
                                  </div>
                                  <span className="text-[10px] font-medium tabular-nums text-[var(--muted-foreground)]">
                                    {weightPct.toFixed(1)}%
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )
                  ) : null}
                </section>
              );
            })}
          </div>
        )}
      </div>

      <AssetModal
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
