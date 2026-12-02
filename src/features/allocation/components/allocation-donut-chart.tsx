"use client";

import { useMemo } from "react";
import type { EChartsCoreOption } from "echarts/core";
import type { SupportedCurrency } from "@/shared/config/brand";
import { formatMoney, type NumberFormatMode } from "@/shared/lib/format";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { EChartsBox } from "@/shared/ui/echarts-box";
import type { AllocationTargetRowItem } from "@/features/allocation/types";

export default function AllocationDonutChart({
  rows,
  totalValue,
  currency,
  numberMode,
  privacyMode,
}: {
  rows: AllocationTargetRowItem[];
  totalValue: number;
  currency: SupportedCurrency;
  numberMode: NumberFormatMode;
  privacyMode: boolean;
}) {
  const {
    state: { theme },
  } = usePreferences();

  const activeRows = rows.filter((r) => r.actualValue > 0);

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
          return `<div style="font-weight:600">${item.name ?? ""}</div><div>${formatted} (${(item.percent ?? 0).toFixed(1)}%)</div>`;
        },
      },
      series: [
        {
          name: "Allocation",
          type: "pie",
          radius: ["64%", "88%"],
          center: ["50%", "50%"],
          padAngle: 2,
          itemStyle: {
            borderRadius: 6,
            borderColor: cardBg,
            borderWidth: 1.5,
          },
          label: { show: false },
          data:
            activeRows.length > 0
              ? activeRows.map((r) => ({
                  name: r.label,
                  value: r.actualValue,
                  itemStyle: { color: r.color },
                }))
              : [{ name: "Unallocated", value: 1, itemStyle: { color: borderColor } }],
        },
      ],
    };
  }, [activeRows, currency, numberMode, privacyMode, theme]);

  return (
    <div className="relative h-40 w-40 shrink-0">
      <EChartsBox option={option} />
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-sm font-semibold tabular-nums text-[var(--foreground)]">
          {formatMoney(totalValue, {
            currency,
            mode: numberMode,
            masked: privacyMode,
          })}
        </span>
        <span className="text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
          Total
        </span>
      </div>
    </div>
  );
}
