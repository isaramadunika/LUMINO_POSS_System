"use client";

import { useTranslations } from "next-intl";
import { Printer, ShieldCheck, Zap } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";
import type { Store, StoreSettings, UtilityPayment } from "@/types/database";

interface UtilityReceiptModalProps {
  payment: UtilityPayment | null;
  store: Store;
  settings: StoreSettings;
  onClose: () => void;
}

export function UtilityReceiptModal({
  payment,
  store,
  settings,
  onClose,
}: UtilityReceiptModalProps) {
  const t = useTranslations("utility");
  const tCommon = useTranslations("common");

  if (!payment) return null;
  const sym = settings.currency_symbol || "Rs.";

  return (
    <Dialog open={Boolean(payment)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader className="no-print">
          <DialogTitle className="flex items-center gap-2 text-cyan-300">
            <Zap className="h-5 w-5" />
            {t("viewReceipt")} — {payment.receipt_number}
          </DialogTitle>
        </DialogHeader>

        <div className="print-surface rounded-2xl border border-slate-700 bg-white p-6 text-slate-900">
          <div className="border-b border-dashed border-slate-300 pb-4 text-center">
            <h2 className="text-lg font-bold uppercase text-slate-950">
              {store.name}
            </h2>
            {store.address && (
              <p className="text-xs text-slate-600">{store.address}</p>
            )}
            {store.phone && (
              <p className="text-xs text-slate-600">{store.phone}</p>
            )}
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800">
              <ShieldCheck className="h-3.5 w-3.5" />
              {t("viewReceipt")}
            </div>
          </div>

          <div className="mt-4 space-y-2.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">{t("receiptNumber")}</span>
              <span className="font-mono font-semibold text-slate-900">
                {payment.receipt_number}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{t("utilityType")}</span>
              <span className="font-medium capitalize text-slate-900">
                {payment.utility_type} ({payment.provider_name})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{t("customerName")}</span>
              <span className="font-medium text-slate-900">
                {payment.customer_name}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{t("accountReference")}</span>
              <span className="font-mono font-medium text-slate-900">
                {payment.account_reference}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{t("transactionReference")}</span>
              <span className="font-mono text-slate-900">
                {payment.transaction_reference}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{t("paymentDate")}</span>
              <span className="text-slate-900">
                {new Date(payment.payment_date).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Payment Method</span>
              <span className="text-slate-900">{payment.payment_method}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{tCommon("status")}</span>
              <span className="font-bold uppercase text-emerald-700">
                {payment.status}
              </span>
            </div>

            <div className="flex justify-between border-t border-dashed border-slate-300 pt-3 text-base font-bold text-slate-950">
              <span>{tCommon("amount")}</span>
              <span>{formatCurrency(payment.amount, sym)}</span>
            </div>

            {payment.authorized_by_name && (
              <div className="mt-3 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900">
                <p className="font-semibold">
                  {t("authorizedBy")}: {payment.authorized_by_name}
                </p>
                {payment.authorized_at && (
                  <p className="text-[11px] text-emerald-700">
                    Authorized on: {new Date(payment.authorized_at).toLocaleString()}
                  </p>
                )}
              </div>
            )}

            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] leading-relaxed text-amber-900">
              {t("internalNotice")}
            </div>
          </div>
        </div>

        <div className="no-print flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            {tCommon("close")}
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
