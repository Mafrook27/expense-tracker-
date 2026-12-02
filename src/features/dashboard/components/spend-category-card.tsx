"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import type { SupportedCurrency } from "@/shared/config/brand";
import {
  formatMoney,
  getCategoryColor,
  getCategoryLabel,
  type NumberFormatMode,
} from "@/shared/lib/format";
import { CardHeader, CardRoot, CardTitle } from "@/shared/ui/card";
import { ChartSkeleton } from "@/shared/ui/chart-skeleton";
import type { DashboardPayload } from "@/features/dashboard/types";

const SpendCategoryChart = dynamic(
  () => import("@/features/dashboard/components/spend-category-chart"),
  {
    ssr: false,
    loading: () => <ChartSkeleton className="mt-2 h-44" />,
  }
);

interface SpendCategoryCardProps {
  expenseByCategory: DashboardPayload["expenseByCategory"];
  totalOutflow: number;
  currentMonth: string;
  currency: SupportedCurrency;
  numberMode: NumberFormatMode;
  privacyMode: boolean;
}

export function SpendCategoryCard({
  expenseByCategory,
  totalOutflow,
  currentMonth,
  currency,
  numberMode,
  privacyMode,
}: SpendCategoryCardProps) {
  return (
    <CardRoot>
      <CardHeader className="items-center">
        <CardTitle>Spend by Category</CardTitle>
        <span className="text-xs text-[var(--muted-foreground)]">This month</span>
      </CardHeader>

      {expenseByCategory.length === 0 ? (
        <p className="py-8 text-center text-xs text-[var(--muted-foreground)]">
          No expenses recorded this month.
        </p>
      ) : (
        <>
          <SpendCategoryChart
            data={expenseByCategory}
            totalOutflow={totalOutflow}
            currency={currency}
            numberMode={numberMode}
            privacyMode={privacyMode}
          />

          <ul className="mt-2 space-y-1.5">
            {expenseByCategory.map((item) => (
              <li key={item.category}>
                <Link
                  href={`/transactions?type=EXPENSE&category=${item.category}&month=${currentMonth}`}
                  className="flex items-center justify-between rounded-[var(--radius)] px-2 py-1 text-xs hover:bg-[var(--secondary)]"
                >
                  <span className="flex items-center gap-2 text-[var(--foreground)]">
                    <span
                      className="h-2.5 w-2.5 rounded-xs"
                      style={{ backgroundColor: getCategoryColor(item.category) }}
                    />
                    {getCategoryLabel(item.category)}
                  </span>
                  <span className="tabular-nums text-[var(--muted-foreground)]">
                    {Math.round(item.sharePct)}% ·{" "}
                    <strong className="font-medium text-[var(--foreground)]">
                      {formatMoney(item.amount, {
                        currency,
                        mode: numberMode,
                        masked: privacyMode,
                      })}
                    </strong>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </CardRoot>
  );
}
