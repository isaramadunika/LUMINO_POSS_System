"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatCurrency } from "@/lib/utils";
import type { AnalyticsSnapshot, DateRangePreset } from "@/features/analytics/queries";

interface AnalyticsClientProps {
  analytics: AnalyticsSnapshot;
  preset: DateRangePreset;
  customStart?: string;
  customEnd?: string;
  currencySymbol: string;
}

const PRESETS: DateRangePreset[] = [
  "today",
  "yesterday",
  "last7",
  "last30",
  "thisMonth",
  "prevMonth",
];

export function AnalyticsClient({
  analytics,
  preset,
  customStart,
  customEnd,
  currencySymbol,
}: AnalyticsClientProps) {
  const t = useTranslations("analytics");
  const tCommon = useTranslations("common");
  const router = useRouter();

  const [start, setStart] = useState(customStart || "");
  const [end, setEnd] = useState(customEnd || "");

  const navigateRange = (nextPreset: DateRangePreset) => {
    router.push(`/analytics?range=${nextPreset}`);
  };

  const applyCustomRange = (e: React.FormEvent) => {
    e.preventDefault();
    if (!start || !end) return;
    router.push(`/analytics?range=custom&start=${start}&end=${end}`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">
          {t("title")}
        </h1>
        <p className="mt-1 text-sm text-slate-400">{t("subtitle")}</p>
      </div>

      {/* Date Filters */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <Button
                key={p}
                size="sm"
                variant={preset === p ? "default" : "outline"}
                onClick={() => navigateRange(p)}
              >
                {t(`dateRanges.${p}`)}
              </Button>
            ))}
          </div>
          <form onSubmit={applyCustomRange} className="flex flex-wrap items-center gap-2">
            <Input
              type="date"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              className="h-8 w-36 text-xs"
            />
            <span className="text-xs text-slate-500">to</span>
            <Input
              type="date"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              className="h-8 w-36 text-xs"
            />
            <Button type="submit" size="sm" variant="secondary">
              {tCommon("filter")}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Financial Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-slate-400">{t("revenue")}</p>
            <p className="mt-1 text-2xl font-bold text-white">
              {formatCurrency(analytics.totalRevenue, currencySymbol)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {analytics.totalTransactions} transactions • {analytics.totalUnitsSold} units
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-slate-400">{t("grossProfit")}</p>
            <p className="mt-1 text-2xl font-bold text-emerald-400">
              {formatCurrency(analytics.estimatedGrossProfit, currencySymbol)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Margin:{" "}
              {analytics.totalRevenue > 0
                ? `${((analytics.estimatedGrossProfit / analytics.totalRevenue) * 100).toFixed(1)}%`
                : "0.0%"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-slate-400">{t("discounts")}</p>
            <p className="mt-1 text-2xl font-bold text-amber-300">
              {formatCurrency(analytics.totalDiscounts, currencySymbol)}
            </p>
            <p className="mt-1 text-xs text-slate-500">{t("discountAnalysis")}</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>{t("salesTrend")}</CardTitle>
            <CardDescription>Revenue, Estimated Gross Profit, and Discounts</CardDescription>
          </CardHeader>
          <CardContent className="h-80">
            {analytics.trendSeries.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                {tCommon("noData")}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.trendSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      border: "1px solid rgba(148,163,184,0.2)",
                      borderRadius: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    name={t("revenue")}
                    stroke="#818cf8"
                    fill="#6366f1"
                    fillOpacity={0.22}
                  />
                  <Area
                    type="monotone"
                    dataKey="grossProfit"
                    name={t("grossProfit")}
                    stroke="#34d399"
                    fill="#10b981"
                    fillOpacity={0.22}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>{t("categorySales")}</CardTitle>
          </CardHeader>
          <CardContent className="h-80">
            {analytics.categorySales.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                {tCommon("noData")}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.categorySales} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis type="number" stroke="#94a3b8" fontSize={12} />
                  <YAxis dataKey="name" type="category" width={100} stroke="#94a3b8" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      border: "1px solid rgba(148,163,184,0.2)",
                      borderRadius: "12px",
                    }}
                  />
                  <Bar dataKey="revenue" name={t("revenue")} fill="#22d3ee" radius={[0, 8, 8, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Product Performance Tables */}
      <div className="grid gap-6 lg:grid-cols-3">
        {[
          { title: t("topProducts"), rows: analytics.highestRevenueProducts },
          { title: t("topProfitProducts"), rows: analytics.highestProfitProducts },
          { title: t("leastSold"), rows: analytics.leastSoldProducts },
        ].map((section) => (
          <Card key={section.title}>
            <CardHeader>
              <CardTitle>{section.title}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {section.rows.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">
                  {tCommon("noData")}
                </p>
              ) : (
                section.rows.map((r) => (
                  <div
                    key={r.productId}
                    className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-white">{r.name}</p>
                      <p className="text-slate-400">
                        {r.unitsSold} sold • Stock: {r.stock}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-cyan-300">
                        {formatCurrency(r.revenue, currencySymbol)}
                      </p>
                      <p className="text-[11px] text-emerald-400">
                        +{formatCurrency(r.grossProfit, currencySymbol)}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
