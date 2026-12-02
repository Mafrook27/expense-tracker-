"use client";

import { useMemo } from "react";
import type { EChartsCoreOption } from "echarts/core";
import type { SupportedCurrency } from "@/shared/config/brand";
import { formatMoney, type NumberFormatMode } from "@/shared/lib/format";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { EChartsBox } from "@/shared/ui/echarts-box";

export interface CalculatorYearPoint {
  label: string;
  principal: number;
  gain: number;
}

export default function CalculatorChart({
  series,
  currency,
  numberMode,
}: {
  series: CalculatorYearPoint[];
  currency: SupportedCurrency;
  numberMode: NumberFormatMode;
}) {
  const {
    state: { theme },
  } = usePreferences();

  const option = useMemo<EChartsCoreOption>(() => {
    const isDark = theme === "dark";
    const cardBg = isDark ? "#1c1b18" : "#fdfcfa";
    const gridColor = isDark ? "#2e2b25" : "#e5e0d6";
    const axisLabelColor = isDark ? "#a59f94" : "#666157";
    const textColor = isDark ? "#f2efe9" : "#1c1a17";

    return {
      animationDuration: 360,
      grid: { top: 20, right: 16, bottom: 28, left: 56 },
      tooltip: {
        trigger: "axis",
        backgroundColor: cardBg,
        borderColor: gridColor,
        borderWidth: 1,
        textStyle: { color: textColor, fontSize: 12 },
        formatter: (params: unknown) => {
          const arr = Array.isArray(params) ? params : [params];
          const first = arr[0] as { dataIndex?: number } | undefined;
          const pt =
            first?.dataIndex !== undefined ? series[first.dataIndex] : undefined;
          if (!pt) return "";
          return `<div style="font-weight:600;margin-bottom:2px">${pt.label}</div>
            <div>Principal / Paid: <strong>${formatMoney(pt.principal, { currency, mode: numberMode })}</strong></div>
            <div>Returns / Interest: <strong>${formatMoney(pt.gain, { currency, mode: numberMode })}</strong></div>`;
        },
      },
      xAxis: {
        type: "category",
        data: series.map((s) => s.label),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: axisLabelColor, fontSize: 11 },
      },
      yAxis: {
        type: "value",
        splitLine: { lineStyle: { color: gridColor, type: "dashed" } },
        axisLabel: {
          color: axisLabelColor,
          fontSize: 11,
          formatter: (val: number) => formatMoney(val, { currency, mode: "compact" }),
        },
      },
      series: [
        {
          name: "Principal",
          type: "bar",
          stack: "total",
          itemStyle: {
            color: isDark ? "#5a8fd6" : "#1e4d8c",
            borderRadius: [0, 0, 4, 4],
          },
          data: series.map((s) => Math.round(s.principal)),
        },
        {
          name: "Returns",
          type: "bar",
          stack: "total",
          itemStyle: {
            color: isDark ? "#4ca373" : "#246141",
            borderRadius: [4, 4, 0, 0],
          },
          data: series.map((s) => Math.round(s.gain)),
        },
      ],
    };
  }, [series, currency, numberMode, theme]);

  return (
    <div className="mt-4 h-60 w-full">
      <EChartsBox option={option} />
    </div>
  );
}
