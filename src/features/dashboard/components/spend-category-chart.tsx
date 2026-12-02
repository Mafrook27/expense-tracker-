"use client";

import { useMemo } from "react";
import type { EChartsCoreOption } from "echarts/core";
import type { SupportedCurrency } from "@/shared/config/brand";
import {
  formatMoney,
  getCategoryColor,
  getCategoryLabel,
  type NumberFormatMode,
} from "@/shared/lib/format";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { EChartsBox } from "@/shared/ui/echarts-box";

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
  const {
    state: { theme },
  } = usePreferences();

  const option = useMemo<EChartsCoreOption>(() => {
    const isDark = theme === "dark";
    const cardBg = isDark ? "#1c1b18" : "#fdfcfa";
    const borderColor = isDark ? "#2e2b25" : "#e5e0d6";
    const textColor = isDark ? "#f2efe9" : "#1c1a17";

    return {
      animationDuration: 360,
      tooltip: {
        trigger: "item",
        backgroundColor: cardBg,
        borderColor,
        borderWidth: 1,
        textStyle: { color: textColor, fontSize: 12 },
        formatter: (param: unknown) => {
          const item = param as { name?: string; value?: number; percent?: number };
          const formatted = formatMoney(Number(item.value ?? 0), {
            currency,
            mode: numberMode,
            masked: privacyMode,
          });
          return `<div style="font-weight:600">${item.name ?? ""}</div><div>${formatted} (${Math.round(item.percent ?? 0)}%)</div>`;
        },
      },
      series: [
        {
          name: "Spend",
          type: "pie",
          radius: ["60%", "84%"],
          center: ["50%", "50%"],
          padAngle: 2,
          itemStyle: {
            borderRadius: 6,
            borderColor: cardBg,
            borderWidth: 1.5,
          },
          label: { show: false },
          emphasis: {
            scale: true,
            scaleSize: 4,
          },
          data: data.map((entry) => ({
            name: getCategoryLabel(entry.category),
            value: entry.amount,
            itemStyle: { color: getCategoryColor(entry.category) },
          })),
        },
      ],
    };
  }, [data, currency, numberMode, privacyMode, theme]);

  return (
    <div className="relative mt-2 h-44 w-full">
      <EChartsBox option={option} />
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--muted-foreground)]">
          Total
        </span>
        <span className="text-sm font-semibold tabular-nums text-[var(--foreground)]">
          {formatMoney(totalOutflow, { currency, mode: numberMode, masked: privacyMode })}
        </span>
      </div>
    </div>
  );
}
