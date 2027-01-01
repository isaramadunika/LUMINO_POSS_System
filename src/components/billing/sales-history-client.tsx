"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Eye, History } from "lucide-react";
import { InvoiceReceiptModal } from "@/components/billing/invoice-receipt-modal";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import type { Sale, Store, StoreSettings } from "@/types/database";

interface SalesHistoryClientProps {
  sales: Sale[];
  store: Store;
  settings: StoreSettings;
}

export function SalesHistoryClient({
  sales,
  store,
  settings,
}: SalesHistoryClientProps) {
  const t = useTranslations("sales");
  const tCommon = useTranslations("common");
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const sym = settings.currency_symbol || "Rs.";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">
          {t("title")}
        </h1>
        <p className="mt-1 text-sm text-slate-400">{t("subtitle")}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5 text-cyan-400" />
            {t("title")} ({sales.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {sales.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-400">
              {tCommon("noData")}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                  <tr>
                    <th className="pb-3 pr-4">{t("invoiceNumber")}</th>
                    <th className="pb-3 pr-4">{tCommon("date")}</th>
                    <th className="pb-3 pr-4">{t("items")}</th>
                    <th className="pb-3 pr-4">{t("paymentMethod")}</th>
                    <th className="pb-3 pr-4">Discount</th>
                    <th className="pb-3 pr-4">{tCommon("total")}</th>
                    <th className="pb-3 text-right">{tCommon("actions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {sales.map((sale) => (
                    <tr key={sale.id} className="hover:bg-slate-800/30">
                      <td className="py-3 pr-4 font-mono text-xs font-semibold text-cyan-300">
                        {sale.invoice_number}
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-400 whitespace-nowrap">
                        {new Date(sale.created_at).toLocaleString()}
                      </td>
                      <td className="py-3 pr-4 text-slate-300">
                        {(sale.sale_items ?? []).reduce((a, b) => a + b.quantity, 0)}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant="secondary">
                          {sale.payments?.[0]?.method ?? "Cash"}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 text-emerald-400">
                        {sale.discount_total > 0
                          ? `-${formatCurrency(sale.discount_total, sym)}`
                          : "—"}
                      </td>
                      <td className="py-3 pr-4 font-semibold text-white">
                        {formatCurrency(sale.total_amount, sym)}
                      </td>
                      <td className="py-3 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedSale(sale)}
                        >
                          <Eye className="h-4 w-4" />
                          {t("viewReceipt")}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <InvoiceReceiptModal
        sale={selectedSale}
        store={store}
        settings={settings}
        onClose={() => setSelectedSale(null)}
      />
    </div>
  );
}
