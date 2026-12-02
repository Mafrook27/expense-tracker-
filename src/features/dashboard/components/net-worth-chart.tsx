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
import { formatMoney, type NumberFormatMode } from "@/shared/lib/format";

export interface NetWorthPoint {
  label: string;
  rawDate: string;
  value: number;
  inrValue: number;
}

export default function NetWorthChart({
  series,
  currency,
  numberMode,
}: {
  series: NetWorthPoint[];
  currency: SupportedCurrency;
  numberMode: NumberFormatMode;
}) {
  return (
    <div className="mt-4 h-44 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="outlayNetWorthFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.22} />
              <stop offset="95%" stopColor="var(--primary)" stopOpacity={0.01} />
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
            formatter={(_val, _name, item) => [
              formatMoney(item.payload.inrValue, { currency, mode: numberMode }),
              "Net Worth",
            ]}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke="var(--primary)"
            strokeWidth={2}
            fill="url(#outlayNetWorthFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
