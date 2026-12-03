"use client";

import { useMemo } from "react";
import type { EChartsCoreOption } from "echarts/core";
import type { SupportedCurrency } from "@/shared/config/brand";
import {
  convertFromInr,
  formatMoney,
  type NumberFormatMode,
} from "@/shared/lib/format";
import { usePreferences } from "@/shared/providers/preferences-provider";
import { EChartsBox } from "@/shared/ui/echarts-box";
import type { MonthlyCashflowPoint } from "@/features/money-insights/types";

export default function CashflowTrendChart({
  series,
  currency,
  numberMode,
}: {
  series: MonthlyCashflowPoint[];
  currency: SupportedCurrency;
  numberMode: NumberFormatMode;
}) {
  const {
    state: { theme, privacyMode },
  } = usePreferences();

  const option = useMemo<EChartsCoreOption>(() => {
    const isDark = theme === "dark";
    const inflowColor = isDark ? "#4ca373" : "#246141";
    const outflowColor = isDark ? "#e07a5f" : "#c2593f";
    const investedColor = isDark ? "#5a8fd6" : "#1e4d8c";
    const netColor = isDark ? "#f2efe9" : "#1c1a17";
    const axisLabelColor = isDark ? "#a59f94" : "#666157";
    const splitLineColor = isDark ? "#2e2b25" : "#e5e0d6";
    const cardBg = isDark ? "#1c1b18" : "#fdfcfa";
    const textColor = isDark ? "#f2efe9" : "#1c1a17";

    return {
      animationDuration: 420,
      grid: { top: 34, right: 16, bottom: 28, left: 16, containLabel: true },
      legend: {
        top: 0,
        right: 0,
        itemWidth: 10,
        itemHeight: 10,
        textStyle: { color: axisLabelColor, fontSize: 11 },
      },
      tooltip: {
        trigger: "axis",
        backgroundColor: cardBg,
        borderColor: splitLineColor,
        borderWidth: 1,
        textStyle: { color: textColor, fontSize: 12 },
        axisPointer: { type: "shadow" },
        formatter: (params: unknown) => {
          const arr = Array.isArray(params) ? params : [params];
          const first = arr[0] as { dataIndex?: number } | undefined;
          const pt =
            first?.dataIndex !== undefined ? series[first.dataIndex] : undefined;
          if (!pt) return "";

          const fmt = (val: number, signed = false) =>
            formatMoney(val, {
              currency,
              mode: numberMode,
              signed,
              masked: privacyMode,
            });

          return [
            `<div style="font-weight:600;margin-bottom:4px">${pt.label}</div>`,
            `<div>Inflow: <strong>${fmt(pt.inflow)}</strong></div>`,
            `<div>Outflow: <strong>${fmt(pt.outflow)}</strong></div>`,
            `<div>Invested: <strong>${fmt(pt.invested)}</strong></div>`,
            `<div style="margin-top:3px;border-top:1px solid ${splitLineColor};padding-top:3px">Net Saved: <strong>${fmt(pt.saved, true)}</strong> (${pt.savingsRate.toFixed(0)}%)</div>`,
          ].join("");
        },
      },
      xAxis: {
        type: "category",
        data: series.map((s) => s.label),
        axisLine: { lineStyle: { color: splitLineColor } },
        axisTick: { show: false },
        axisLabel: { color: axisLabelColor, fontSize: 11 },
      },
      yAxis: {
        type: "value",
        splitLine: { lineStyle: { color: splitLineColor, type: "dashed" } },
        axisLabel: {
          color: axisLabelColor,
          fontSize: 11,
          formatter: (val: number) =>
            privacyMode
              ? "••"
              : new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
                  notation: "compact",
                  maximumFractionDigits: 1,
                }).format(val),
        },
      },
      series: [
        {
          name: "Inflow",
          type: "bar",
          barMaxWidth: 18,
          itemStyle: { color: inflowColor, borderRadius: [4, 4, 0, 0] },
          data: series.map((s) => convertFromInr(s.inflow, currency)),
        },
        {
          name: "Outflow",
          type: "bar",
          barMaxWidth: 18,
          itemStyle: { color: outflowColor, borderRadius: [4, 4, 0, 0] },
          data: series.map((s) => convertFromInr(s.outflow, currency)),
        },
        {
          name: "Invested",
          type: "bar",
          barMaxWidth: 18,
          itemStyle: { color: investedColor, borderRadius: [4, 4, 0, 0] },
          data: series.map((s) => convertFromInr(s.invested, currency)),
        },
        {
          name: "Net Saved",
          type: "line",
          smooth: true,
          symbolSize: 6,
          lineStyle: { color: netColor, width: 2 },
          itemStyle: { color: netColor },
          data: series.map((s) => convertFromInr(s.saved, currency)),
        },
      ],
    };
  }, [series, currency, numberMode, theme, privacyMode]);

  return <EChartsBox option={option} className="h-72 w-full" />;
}
