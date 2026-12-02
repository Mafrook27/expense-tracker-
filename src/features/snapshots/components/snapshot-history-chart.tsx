"use client";

import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { SupportedCurrency } from "@/shared/config/brand";
import {
  convertFromInr,
  formatMoney,
  formatMonthLabel,
  type NumberFormatMode,
} from "@/shared/lib/format";
import type { SnapshotItem } from "@/features/snapshots/types";

export type SnapshotChartMetric = "netWorth" | "totalAssets" | "totalLiabilities";

export default function SnapshotHistoryChart({
  snapshots,
  metric,
  currency,
  numberMode,
  privacyMode,
}: {
  snapshots: SnapshotItem[];
  metric: SnapshotChartMetric;
  currency: SupportedCurrency;
  numberMode: NumberFormatMode;
  privacyMode: boolean;
}) {
  const color =
    metric === "totalLiabilities"
      ? "var(--destructive)"
      : metric === "totalAssets"
        ? "var(--chart-1)"
        : "var(--primary)";

  const data = snapshots.map((s) => ({
    label: formatMonthLabel(s.date),
    inrValue: s[metric],
    value: Math.round(convertFromInr(s[metric], currency)),
  }));

  const metricLabel =
    metric === "totalAssets"
      ? "Assets"
      : metric === "totalLiabilities"
        ? "Liabilities"
        : "Net Worth";

  return (
    <div className="mt-4 h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="outlaySnapGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.22} />
              <stop offset="95%" stopColor={color} stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis hide domain={["dataMin - 200000", "dataMax + 150000"]} />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--card)",
              border: "1px solid var(--border)",
              borderRadius: "6px",
              fontSize: "12px",
            }}
            formatter={(_v, _name, item) => [
              formatMoney(item.payload.inrValue, {
                currency,
                mode: numberMode,
                masked: privacyMode,
              }),
              metricLabel,
            ]}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            fill="url(#outlaySnapGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
