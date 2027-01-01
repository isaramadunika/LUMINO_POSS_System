"use client";

import { useTranslations } from "next-intl";
import { CheckCircle2, Printer } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";
import type { Sale, Store, StoreSettings } from "@/types/database";

interface InvoiceReceiptModalProps {
  sale: Sale | null;
  store: Store;
  settings: StoreSettings;
  onClose: () => void;
}

export function InvoiceReceiptModal({
  sale,
  store,
  settings,
  onClose,
}: InvoiceReceiptModalProps) {
  const t = useTranslations("pos");
  const tCommon = useTranslations("common");

  if (!sale) return null;

  const payment = sale.payments?.[0];
  const sym = settings.currency_symbol || "Rs.";

  return (
    <Dialog open={Boolean(sale)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader className="no-print">
          <DialogTitle className="flex items-center gap-2 text-emerald-400">
            <CheckCircle2 className="h-5 w-5" />
            {t("invoiceTitle")} — {sale.invoice_number}
          </DialogTitle>
        </DialogHeader>

        <div className="print-surface rounded-2xl border border-slate-700 bg-white p-6 text-slate-900">
          {/* Store Header */}
          <div className="border-b border-dashed border-slate-300 pb-4 text-center">
            {store.logo_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={store.logo_url}
                alt={store.name}
                className="mx-auto mb-2 h-12 w-12 rounded-lg object-contain"
              />
            )}
            <h2 className="text-lg font-bold uppercase tracking-wide text-slate-950">
              {store.name}
            </h2>
            {store.address && (
              <p className="text-xs text-slate-600">{store.address}</p>
            )}
            {store.phone && (
              <p className="text-xs text-slate-600">{store.phone}</p>
            )}
            {settings.receipt_header && (
              <p className="mt-1.5 text-xs italic text-slate-500">
                {settings.receipt_header}
              </p>
            )}
          </div>

          {/* Invoice Metadata */}
          <div className="flex items-center justify-between border-b border-dashed border-slate-300 py-3 text-xs">
            <div>
              <p className="font-semibold text-slate-800">
                {t("invoiceNumber")}: {sale.invoice_number}
              </p>
              <p className="text-slate-600">
                {new Date(sale.created_at).toLocaleString()}
              </p>
            </div>
            {payment && (
              <div className="text-right">
                <p className="font-semibold uppercase text-slate-800">
                  {payment.method}
                </p>
                {payment.reference_number && (
                  <p className="text-slate-500">Ref: {payment.reference_number}</p>
                )}
              </div>
            )}
          </div>

          {/* Items */}
          <div className="divide-y divide-slate-200 py-2 text-xs">
            {(sale.sale_items ?? []).map((item) => (
              <div key={item.id} className="py-2">
                <div className="flex items-start justify-between gap-2 font-medium text-slate-900">
                  <span>{item.product_name_snapshot}</span>
                  <span>{formatCurrency(item.line_total, sym)}</span>
                </div>
                <div className="mt-0.5 flex flex-wrap gap-x-3 text-[11px] text-slate-600">
                  <span>
                    {item.quantity} × {formatCurrency(item.final_unit_price, sym)}
                  </span>
                  {item.discount_percent > 0 && (
                    <span className="text-emerald-700">
                      ({t("originalPrice")}: {formatCurrency(item.unit_price, sym)} |{" "}
                      {t("discount")}: {item.discount_percent}% / -
                      {formatCurrency(item.discount_amount, sym)})
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Summary */}
          <div className="space-y-1.5 border-t border-dashed border-slate-300 pt-3 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>{t("subtotal")}</span>
              <span>{formatCurrency(sale.subtotal, sym)}</span>
            </div>
            {sale.discount_total > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>{t("totalDiscount")}</span>
                <span>-{formatCurrency(sale.discount_total, sym)}</span>
              </div>
            )}
            {sale.additional_charges > 0 && (
              <div className="flex justify-between text-slate-600">
                <span>{t("additionalCharges")}</span>
                <span>{formatCurrency(sale.additional_charges, sym)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-300 pt-2 text-base font-bold text-slate-950">
              <span>{t("finalTotal")}</span>
              <span>{formatCurrency(sale.total_amount, sym)}</span>
            </div>
            {payment && payment.amount_tendered !== null && (
              <div className="flex justify-between pt-1 text-slate-600">
                <span>{t("amountTendered")}</span>
                <span>{formatCurrency(payment.amount_tendered, sym)}</span>
              </div>
            )}
            {payment && payment.change_given > 0 && (
              <div className="flex justify-between font-medium text-slate-800">
                <span>{t("changeDue")}</span>
                <span>{formatCurrency(payment.change_given, sym)}</span>
              </div>
            )}
          </div>

          {settings.receipt_footer && (
            <p className="mt-4 border-t border-dashed border-slate-300 pt-3 text-center text-[11px] text-slate-500">
              {settings.receipt_footer}
            </p>
          )}
        </div>

        <div className="no-print flex items-center justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            {t("newSale")}
          </Button>
          <Button onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            {tCommon("print")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
