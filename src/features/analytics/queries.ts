import {
  endOfDay,
  endOfMonth,
  format,
  startOfDay,
  startOfMonth,
  subDays,
  subMonths,
} from "date-fns";
import { createClient } from "@/lib/supabase/server";
import { roundMoney } from "@/lib/calculations/pricing";
import type { Product, Sale, SaleItem } from "@/types/database";

export type DateRangePreset =
  | "today"
  | "yesterday"
  | "last7"
  | "last30"
  | "thisMonth"
  | "prevMonth"
  | "custom";

export interface AnalyticsSnapshot {
  salesToday: number;
  salesThisMonth: number;
  totalRevenue: number;
  estimatedGrossProfit: number;
  totalDiscounts: number;
  totalTransactions: number;
  totalProducts: number;
  totalUnitsSold: number;
  lowStockProducts: Product[];
  bestSellingProducts: ProductPerformanceRow[];
  leastSoldProducts: ProductPerformanceRow[];
  highestRevenueProducts: ProductPerformanceRow[];
  highestProfitProducts: ProductPerformanceRow[];
  trendSeries: TrendPoint[];
  categorySales: { name: string; revenue: number; units: number }[];
  recentSales: Sale[];
}

export interface ProductPerformanceRow {
  productId: string;
  name: string;
  barcode: string;
  unitsSold: number;
  revenue: number;
  grossProfit: number;
  stock: number;
}

export interface TrendPoint {
  date: string;
  revenue: number;
  grossProfit: number;
  discounts: number;
  transactions: number;
}

export function resolveDateRange(
  preset: DateRangePreset,
  customStart?: string,
  customEnd?: string
): { start: Date; end: Date } {
  const now = new Date();
  switch (preset) {
    case "today":
      return { start: startOfDay(now), end: endOfDay(now) };
    case "yesterday": {
      const y = subDays(now, 1);
      return { start: startOfDay(y), end: endOfDay(y) };
    }
    case "last7":
      return { start: startOfDay(subDays(now, 6)), end: endOfDay(now) };
    case "last30":
      return { start: startOfDay(subDays(now, 29)), end: endOfDay(now) };
    case "thisMonth":
      return { start: startOfMonth(now), end: endOfDay(now) };
    case "prevMonth": {
      const prev = subMonths(now, 1);
      return { start: startOfMonth(prev), end: endOfMonth(prev) };
    }
    case "custom": {
      const s = customStart ? startOfDay(new Date(customStart)) : startOfDay(subDays(now, 29));
      const e = customEnd ? endOfDay(new Date(customEnd)) : endOfDay(now);
      return { start: s, end: e };
    }
    default:
      return { start: startOfDay(subDays(now, 29)), end: endOfDay(now) };
  }
}

export async function getStoreAnalytics(
  storeId: string,
  preset: DateRangePreset = "last30",
  customStart?: string,
  customEnd?: string
): Promise<AnalyticsSnapshot> {
  const supabase = await createClient();
  const { start, end } = resolveDateRange(preset, customStart, customEnd);
  const todayStart = startOfDay(new Date()).toISOString();
  const monthStart = startOfMonth(new Date()).toISOString();

  const [
    { data: productsRaw },
    { data: rangeSalesRaw },
    { data: monthSalesRaw },
  ] = await Promise.all([
    supabase
      .from("products")
      .select("*, category:categories(id, name, color)")
      .eq("store_id", storeId)
      .order("stock_quantity", { ascending: true }),
    supabase
      .from("sales")
      .select("*, sale_items(*), payments(*)")
      .eq("store_id", storeId)
      .eq("status", "completed")
      .gte("created_at", start.toISOString())
      .lte("created_at", end.toISOString())
      .order("created_at", { ascending: false }),
    supabase
      .from("sales")
      .select("id, total_amount, created_at")
      .eq("store_id", storeId)
      .eq("status", "completed")
      .gte("created_at", monthStart),
  ]);

  const products = (productsRaw as Product[]) ?? [];
  const sales = (rangeSalesRaw as Sale[]) ?? [];
  const monthSales = monthSalesRaw ?? [];

  const salesToday = roundMoney(
    monthSales
      .filter((s) => s.created_at >= todayStart)
      .reduce((acc, s) => acc + Number(s.total_amount || 0), 0)
  );
  const salesThisMonth = roundMoney(
    monthSales.reduce((acc, s) => acc + Number(s.total_amount || 0), 0)
  );

  let totalRevenue = 0;
  let totalDiscounts = 0;
  let estimatedGrossProfit = 0;
  let totalUnitsSold = 0;

  const trendMap = new Map<string, TrendPoint>();
  const categoryMap = new Map<string, { name: string; revenue: number; units: number }>();
  const productPerfMap = new Map<string, ProductPerformanceRow>();

  for (const p of products) {
    productPerfMap.set(p.id, {
      productId: p.id,
      name: p.name,
      barcode: p.barcode,
      unitsSold: 0,
      revenue: 0,
      grossProfit: 0,
      stock: p.stock_quantity,
    });
  }

  for (const sale of sales) {
    const saleRev = Number(sale.total_amount || 0);
    const saleDisc = Number(sale.discount_total || 0);
    totalRevenue += saleRev;
    totalDiscounts += saleDisc;

    const dayKey = format(new Date(sale.created_at), "MMM dd");
    const existingTrend = trendMap.get(dayKey) ?? {
      date: dayKey,
      revenue: 0,
      grossProfit: 0,
      discounts: 0,
      transactions: 0,
    };

    let saleProfit = 0;
    const items = (sale.sale_items as SaleItem[]) ?? [];
    for (const item of items) {
      const qty = Number(item.quantity || 0);
      const lineRev = Number(item.line_total || 0);
      const unitProfit =
        Number(item.final_unit_price || 0) - Number(item.cost_price_snapshot || 0);
      const lineProfit = unitProfit * qty;

      totalUnitsSold += qty;
      saleProfit += lineProfit;

      const catName = item.category_name_snapshot || "Uncategorized";
      const catEntry = categoryMap.get(catName) ?? {
        name: catName,
        revenue: 0,
        units: 0,
      };
      catEntry.revenue = roundMoney(catEntry.revenue + lineRev);
      catEntry.units += qty;
      categoryMap.set(catName, catEntry);

      if (item.product_id) {
        const perf = productPerfMap.get(item.product_id) ?? {
          productId: item.product_id,
          name: item.product_name_snapshot,
          barcode: item.barcode_snapshot,
          unitsSold: 0,
          revenue: 0,
          grossProfit: 0,
          stock: 0,
        };
        perf.unitsSold += qty;
        perf.revenue = roundMoney(perf.revenue + lineRev);
        perf.grossProfit = roundMoney(perf.grossProfit + lineProfit);
        productPerfMap.set(item.product_id, perf);
      }
    }

    estimatedGrossProfit += saleProfit;
    existingTrend.revenue = roundMoney(existingTrend.revenue + saleRev);
    existingTrend.grossProfit = roundMoney(existingTrend.grossProfit + saleProfit);
    existingTrend.discounts = roundMoney(existingTrend.discounts + saleDisc);
    existingTrend.transactions += 1;
    trendMap.set(dayKey, existingTrend);
  }

  const perfList = Array.from(productPerfMap.values());
  const lowStockProducts = products.filter(
    (p) => p.stock_quantity <= p.min_stock_level
  );

  return {
    salesToday,
    salesThisMonth,
    totalRevenue: roundMoney(totalRevenue),
    estimatedGrossProfit: roundMoney(estimatedGrossProfit),
    totalDiscounts: roundMoney(totalDiscounts),
    totalTransactions: sales.length,
    totalProducts: products.length,
    totalUnitsSold,
    lowStockProducts: lowStockProducts.slice(0, 10),
    bestSellingProducts: [...perfList]
      .filter((p) => p.unitsSold > 0)
      .sort((a, b) => b.unitsSold - a.unitsSold)
      .slice(0, 8),
    leastSoldProducts: [...perfList]
      .sort((a, b) => a.unitsSold - b.unitsSold)
      .slice(0, 8),
    highestRevenueProducts: [...perfList]
      .filter((p) => p.revenue > 0)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 8),
    highestProfitProducts: [...perfList]
      .filter((p) => p.grossProfit > 0)
      .sort((a, b) => b.grossProfit - a.grossProfit)
      .slice(0, 8),
    trendSeries: Array.from(trendMap.values()).reverse(),
    categorySales: Array.from(categoryMap.values()).sort(
      (a, b) => b.revenue - a.revenue
    ),
    recentSales: sales.slice(0, 6),
  };
}
