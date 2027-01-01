"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  AlertTriangle,
  ArrowUpRight,
  DollarSign,
  Package,
  Percent,
  Plus,
  Receipt,
  ScanBarcode,
  ShoppingBag,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import type { AnalyticsSnapshot } from "@/features/analytics/queries";

interface DashboardClientProps {
  analytics: AnalyticsSnapshot;
  currencySymbol: string;
  storeName: string;
}

export function DashboardClient({
  analytics,
  currencySymbol,
  storeName,
}: DashboardClientProps) {
  const t = useTranslations("dashboard");
  const tCommon = useTranslations("common");

  const kpis = [
    {
      label: t("todaySales"),
      value: formatCurrency(analytics.salesToday, currencySymbol),
      icon: DollarSign,
      accent: "text-cyan-400 bg-cyan-500/15",
    },
    {
      label: t("monthSales"),
      value: formatCurrency(analytics.salesThisMonth, currencySymbol),
      icon: TrendingUp,
      accent: "text-indigo-400 bg-indigo-500/15",
    },
    {
      label: t("grossProfit"),
      value: formatCurrency(analytics.estimatedGrossProfit, currencySymbol),
      icon: ArrowUpRight,
      accent: "text-emerald-400 bg-emerald-500/15",
    },
    {
      label: t("totalDiscounts"),
      value: formatCurrency(analytics.totalDiscounts, currencySymbol),
      icon: Percent,
      accent: "text-amber-400 bg-amber-500/15",
    },
    {
      label: t("totalTransactions"),
      value: String(analytics.totalTransactions),
      icon: Receipt,
      accent: "text-violet-400 bg-violet-500/15",
    },
    {
      label: t("productsSold"),
      value: String(analytics.totalUnitsSold),
      icon: ShoppingBag,
      accent: "text-sky-400 bg-sky-500/15",
    },
    {
      label: t("totalProducts"),
      value: String(analytics.totalProducts),
      icon: Package,
      accent: "text-fuchsia-400 bg-fuchsia-500/15",
    },
    {
      label: t("lowStock"),
      value: String(analytics.lowStockProducts.length),
      icon: AlertTriangle,
      accent: "text-rose-400 bg-rose-500/15",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            {t("title")} — {storeName}
          </h1>
          <p className="mt-1 text-sm text-slate-400">{t("subtitle")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link href="/products">
              <Plus className="h-4 w-4" />
              {t("addProduct")}
            </Link>
          </Button>
          <Button asChild>
            <Link href="/pos">
              <ScanBarcode className="h-4 w-4" />
              {t("openPos")}
            </Link>
          </Button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label}>
              <CardContent className="flex items-center justify-between p-5">
                <div>
                  <p className="text-xs font-medium text-slate-400">{kpi.label}</p>
                  <p className="mt-1.5 text-xl font-bold text-white">
                    {kpi.value}
                  </p>
                </div>
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${kpi.accent}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <p className="text-xs text-slate-500">{t("profitNote")}</p>

      {/* Revenue vs Gross Profit Chart + Low Stock */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader>
            <CardTitle>30-Day Revenue & Estimated Gross Profit</CardTitle>
            <CardDescription>
              Real-time database totals (Revenue vs. Cost-based Gross Profit)
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            {analytics.trendSeries.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                {tCommon("noData")}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.trendSeries}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="profGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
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
                    name="Revenue"
                    stroke="#818cf8"
                    fill="url(#revGrad)"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="grossProfit"
                    name="Estimated Gross Profit"
                    stroke="#34d399"
                    fill="url(#profGrad)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              {t("lowStock")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {analytics.lowStockProducts.length === 0 ? (
              <p className="py-8 text-center text-sm text-emerald-400">
                {t("noLowStock")}
              </p>
            ) : (
              analytics.lowStockProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">
                      {p.name}
                    </p>
                    <p className="font-mono text-[11px] text-slate-400">
                      Min: {p.min_stock_level}
                    </p>
                  </div>
                  <Badge variant={p.stock_quantity === 0 ? "destructive" : "warning"}>
                    {p.stock_quantity} left
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Best Sellers & Recent Sales */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("bestSellers")}</CardTitle>
          </CardHeader>
          <CardContent>
            {analytics.bestSellingProducts.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">
                {tCommon("noData")}
              </p>
            ) : (
              <div className="space-y-2.5">
                {analytics.bestSellingProducts.map((item) => (
                  <div
                    key={item.productId}
                    className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-900/60 px-3.5 py-2.5 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-white">{item.name}</p>
                      <p className="text-xs text-slate-400">
                        {item.unitsSold} units sold
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-cyan-300">
                        {formatCurrency(item.revenue, currencySymbol)}
                      </p>
                      <p className="text-[11px] text-emerald-400">
                        Profit: {formatCurrency(item.grossProfit, currencySymbol)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{t("recentSales")}</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/sales">View All</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {analytics.recentSales.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">
                {tCommon("noData")}
              </p>
            ) : (
              <div className="space-y-2.5">
                {analytics.recentSales.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-900/60 px-3.5 py-2.5 text-sm"
                  >
                    <div>
                      <p className="font-mono text-xs font-semibold text-cyan-300">
                        {s.invoice_number}
                      </p>
                      <p className="text-xs text-slate-400">
                        {new Date(s.created_at).toLocaleString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-white">
                        {formatCurrency(s.total_amount, currencySymbol)}
                      </p>
                      <Badge variant="secondary" className="text-[10px]">
                        {s.payments?.[0]?.method ?? "Cash"}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
