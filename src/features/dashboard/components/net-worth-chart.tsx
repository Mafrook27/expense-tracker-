"use client";

import { useMemo } from "react";
import type { EChartsCoreOption } from "echarts/core";
import type { SupportedCurrency } from "@/shared/config/brand";
import { formatMoney, type NumberFormatMode } from "@/shared/lib/format";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { EChartsBox } from "@/shared/ui/echarts-box";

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
  const {
    state: { theme, privacyMode },
  } = usePreferences();

  const option = useMemo<EChartsCoreOption>(() => {
    const isDark = theme === "dark";
    const lineColor = isDark ? "#4ca373" : "#246141";
    const areaStart = isDark ? "rgba(76, 163, 115, 0.28)" : "rgba(36, 97, 65, 0.20)";
    const areaEnd = isDark ? "rgba(76, 163, 115, 0.01)" : "rgba(36, 97, 65, 0.01)";
    const axisLabelColor = isDark ? "#a59f94" : "#666157";
    const gridColor = isDark ? "#2e2b25" : "#e5e0d6";
    const cardBg = isDark ? "#1c1b18" : "#fdfcfa";
    const textColor = isDark ? "#f2efe9" : "#1c1a17";

    return {
      animationDuration: 420,
      grid: { top: 14, right: 12, bottom: 26, left: 10, containLabel: false },
      tooltip: {
        trigger: "axis",
        backgroundColor: cardBg,
        borderColor: gridColor,
        borderWidth: 1,
        textStyle: { color: textColor, fontSize: 12 },
        axisPointer: {
          type: "line",
          lineStyle: { color: lineColor, width: 1, type: "dashed" },
        },
        formatter: (params: unknown) => {
          const arr = Array.isArray(params) ? params : [params];
          const first = arr[0] as { dataIndex?: number } | undefined;
          const pt = first?.dataIndex !== undefined ? series[first.dataIndex] : undefined;
          if (!pt) return "";
          const formatted = formatMoney(pt.inrValue, {
            currency,
            mode: numberMode,
            masked: privacyMode,
          });
          return `<div style="font-weight:600;margin-bottom:2px">${pt.label}</div><div>Net Worth: <strong>${formatted}</strong></div>`;
        },
      },
      xAxis: {
        type: "category",
        boundaryGap: series.length === 1,
        data: series.map((p) => p.label),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: axisLabelColor, fontSize: 11, margin: 10 },
      },
      yAxis: {
        type: "value",
        show: false,
        scale: true,
      },
      series: [
        {
          name: "Net Worth",
          type: "line",
          smooth: 0.35,
          showSymbol: series.length <= 2,
          symbol: "circle",
          symbolSize: series.length === 1 ? 9 : 6,
          itemStyle: {
            color: cardBg,
            borderColor: lineColor,
            borderWidth: 2.5,
          },
          lineStyle: {
            color: lineColor,
            width: 2.5,
          },
          areaStyle:
            series.length > 1
              ? {
                  color: {
                    type: "linear",
                    x: 0,
                    y: 0,
                    x2: 0,
                    y2: 1,
                    colorStops: [
                      { offset: 0, color: areaStart },
                      { offset: 1, color: areaEnd },
                    ],
                  },
                }
              : undefined,
          data: series.map((p) => p.value),
        },
      ],
    };
  }, [series, currency, numberMode, privacyMode, theme]);

  return (
    <div className="mt-4 h-44 w-full">
      <EChartsBox option={option} />
    </div>
  );
}
