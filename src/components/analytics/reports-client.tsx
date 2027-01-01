"use client";

import { useTranslations } from "next-intl";
import { Download, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import type { Product, Sale, UtilityPayment } from "@/types/database";

interface ReportsClientProps {
  sales: Sale[];
  products: Product[];
  utilityPayments: UtilityPayment[];
  currencySymbol: string;
}

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (val: string | number) => {
    const str = String(val ?? "");
    return `"${str.replace(/"/g, '""')}"`;
  };
  const csv = [
    headers.map(escape).join(","),
    ...rows.map((r) => r.map(escape).join(",")),
  ].join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ReportsClient({
  sales,
  products,
  utilityPayments,
  currencySymbol,
}: ReportsClientProps) {
  const t = useTranslations("reports");
  const tCommon = useTranslations("common");

  const totalSalesRev = sales.reduce((a, s) => a + Number(s.total_amount || 0), 0);
  const totalInventoryCost = products.reduce(
    (a, p) => a + Number(p.cost_price || 0) * Number(p.stock_quantity || 0),
    0
  );
  const totalUtilityAmt = utilityPayments
    .filter((u) => u.status !== "cancelled")
    .reduce((a, u) => a + Number(u.amount || 0), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">
          {t("title")}
        </h1>
        <p className="mt-1 text-sm text-slate-400">{t("subtitle")}</p>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-cyan-400" />
              {t("salesReport")}
            </CardTitle>
            <CardDescription>{sales.length} completed invoices</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-2xl font-bold text-white">
              {formatCurrency(totalSalesRev, currencySymbol)}
            </p>
            <Button
              className="w-full"
              onClick={() =>
                downloadCsv(
                  "lumino-sales-report.csv",
                  ["Invoice", "Date", "Subtotal", "Discount", "Charges", "Total", "Status"],
                  sales.map((s) => [
                    s.invoice_number,
                    s.created_at,
                    s.subtotal,
                    s.discount_total,
                    s.additional_charges,
                    s.total_amount,
                    s.status,
                  ])
                )
              }
            >
              <Download className="h-4 w-4" />
              {tCommon("exportCsv")}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-indigo-400" />
              {t("inventoryReport")}
            </CardTitle>
            <CardDescription>{products.length} catalog products</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-2xl font-bold text-white">
              {formatCurrency(totalInventoryCost, currencySymbol)}
            </p>
            <Button
              className="w-full"
              onClick={() =>
                downloadCsv(
                  "lumino-inventory-report.csv",
                  [
                    "Name",
                    "Barcode",
                    "Selling Price",
                    "Cost Price",
                    "Discount %",
                    "Final Price",
                    "Stock",
                    "Min Stock",
                  ],
                  products.map((p) => [
                    p.name,
                    p.barcode,
                    p.selling_price,
                    p.cost_price,
                    p.discount_percent,
                    p.final_price,
                    p.stock_quantity,
                    p.min_stock_level,
                  ])
                )
              }
            >
              <Download className="h-4 w-4" />
              {tCommon("exportCsv")}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-amber-400" />
              {t("utilityReport")}
            </CardTitle>
            <CardDescription>{utilityPayments.length} utility records</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-2xl font-bold text-white">
              {formatCurrency(totalUtilityAmt, currencySymbol)}
            </p>
            <Button
              className="w-full"
              onClick={() =>
                downloadCsv(
                  "lumino-utility-payments.csv",
                  [
                    "Receipt #",
                    "Type",
                    "Provider",
                    "Customer",
                    "Account Ref",
                    "Amount",
                    "Method",
                    "Status",
                    "Authorized By",
                  ],
                  utilityPayments.map((u) => [
                    u.receipt_number,
                    u.utility_type,
                    u.provider_name,
                    u.customer_name,
                    u.account_reference,
                    u.amount,
                    u.payment_method,
                    u.status,
                    u.authorized_by_name ?? "",
                  ])
                )
              }
            >
              <Download className="h-4 w-4" />
              {tCommon("exportCsv")}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
