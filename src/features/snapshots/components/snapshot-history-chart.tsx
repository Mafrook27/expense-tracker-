"use client";

import { useMemo } from "react";
import type { EChartsCoreOption } from "echarts/core";
import type { SupportedCurrency } from "@/shared/config/brand";
import {
  convertFromInr,
  formatMoney,
  formatMonthLabel,
  type NumberFormatMode,
} from "@/shared/lib/format";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { EChartsBox } from "@/shared/ui/echarts-box";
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
  const {
    state: { theme },
  } = usePreferences();

  const option = useMemo<EChartsCoreOption>(() => {
    const isDark = theme === "dark";
    const lineColor =
      metric === "totalLiabilities"
        ? isDark
          ? "#e05c50"
          : "#c0392b"
        : metric === "totalAssets"
          ? isDark
            ? "#5a8fd6"
            : "#1e4d8c"
          : isDark
            ? "#4ca373"
            : "#246141";

    const fillStart =
      metric === "totalLiabilities"
        ? "rgba(192, 57, 43, 0.22)"
        : metric === "totalAssets"
          ? "rgba(30, 77, 140, 0.22)"
          : "rgba(36, 97, 65, 0.20)";

    const gridColor = isDark ? "#2e2b25" : "#e5e0d6";
    const axisLabelColor = isDark ? "#a59f94" : "#666157";
    const cardBg = isDark ? "#1c1b18" : "#fdfcfa";
    const textColor = isDark ? "#f2efe9" : "#1c1a17";

    const metricLabel =
      metric === "totalAssets"
        ? "Assets"
        : metric === "totalLiabilities"
          ? "Liabilities"
          : "Net Worth";

    return {
      animationDuration: 420,
      grid: { top: 18, right: 16, bottom: 30, left: 64 },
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
          const snap =
            first?.dataIndex !== undefined ? snapshots[first.dataIndex] : undefined;
          if (!snap) return "";
          const formatted = formatMoney(snap[metric], {
            currency,
            mode: numberMode,
            masked: privacyMode,
          });
          return `<div style="font-weight:600;margin-bottom:2px">${formatMonthLabel(snap.date)}</div><div>${metricLabel}: <strong>${formatted}</strong></div>`;
        },
      },
      xAxis: {
        type: "category",
        boundaryGap: snapshots.length === 1,
        data: snapshots.map((s) => formatMonthLabel(s.date)),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: axisLabelColor, fontSize: 11, margin: 12 },
      },
      yAxis: {
        type: "value",
        scale: true,
        splitNumber: 4,
        splitLine: { lineStyle: { color: gridColor, type: "dashed" } },
        axisLabel: {
          color: axisLabelColor,
          fontSize: 11,
          formatter: (val: number) =>
            privacyMode
              ? "•••"
              : formatMoney(val, { currency, mode: "compact", masked: false }),
        },
      },
      series: [
        {
          name: metricLabel,
          type: "line",
          smooth: 0.35,
          showSymbol: snapshots.length <= 3,
          symbol: "circle",
          symbolSize: snapshots.length === 1 ? 10 : 7,
          itemStyle: {
            color: cardBg,
            borderColor: lineColor,
            borderWidth: 2.5,
          },
          lineStyle: { color: lineColor, width: 2.5 },
          areaStyle:
            snapshots.length > 1
              ? {
                  color: {
                    type: "linear",
                    x: 0,
                    y: 0,
                    x2: 0,
                    y2: 1,
                    colorStops: [
                      { offset: 0, color: fillStart },
                      { offset: 1, color: "rgba(36, 97, 65, 0.01)" },
                    ],
                  },
                }
              : undefined,
          data: snapshots.map((s) => Math.round(convertFromInr(s[metric], currency))),
        },
      ],
    };
  }, [snapshots, metric, currency, numberMode, privacyMode, theme]);

  return (
    <div className="mt-4 h-60 w-full">
      <EChartsBox option={option} />
    </div>
  );
}
