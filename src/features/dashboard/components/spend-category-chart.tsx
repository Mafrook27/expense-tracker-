"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { SupportedCurrency } from "@/shared/config/brand";
import {
  formatMoney,
  getCategoryColor,
  getCategoryLabel,
  type NumberFormatMode,
} from "@/shared/lib/format";

export interface SpendSlice {
  category: string;
  amount: number;
  sharePct: number;
}

export default function SpendCategoryChart({
  data,
  totalOutflow,
  currency,
  numberMode,
  privacyMode,
}: {
  data: SpendSlice[];
  totalOutflow: number;
  currency: SupportedCurrency;
  numberMode: NumberFormatMode;
  privacyMode: boolean;
}) {
  return (
    <div className="relative mt-2 h-44 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="amount"
            nameKey="category"
            innerRadius={48}
            outerRadius={70}
            paddingAngle={2}
            stroke="none"
          >
            {data.map((entry) => (
              <Cell key={entry.category} fill={getCategoryColor(entry.category)} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--card)",
              border: "1px solid var(--border)",
              borderRadius: "6px",
              fontSize: "12px",
            }}
            formatter={(value: number, name: string) => [
              formatMoney(value, { currency, mode: numberMode, masked: privacyMode }),
              getCategoryLabel(name),
            ]}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
          Total
        </span>
        <span className="text-sm font-semibold tabular-nums text-[var(--foreground)]">
          {formatMoney(totalOutflow, { currency, mode: numberMode, masked: privacyMode })}
        </span>
      </div>
    </div>
  );
}
