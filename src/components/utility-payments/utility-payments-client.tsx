"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  CheckCircle2,
  Eye,
  Loader2,
  Plus,
  ShieldCheck,
  XCircle,
  Zap,
} from "lucide-react";
import {
  createUtilityPaymentAction,
  updateUtilityPaymentStatusAction,
} from "@/features/payments/actions";
import { UtilityReceiptModal } from "@/components/utility-payments/utility-receipt-modal";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatCurrency } from "@/lib/utils";
import type {
  Store,
  StoreSettings,
  UtilityPayment,
  UtilityPaymentStatus,
} from "@/types/database";

interface UtilityPaymentsClientProps {
  initialPayments: UtilityPayment[];
  store: Store;
  settings: StoreSettings;
}

const STATUS_BADGE: Record<
  UtilityPaymentStatus,
  "warning" | "info" | "success" | "destructive"
> = {
  pending: "warning",
  paid: "info",
  authorized: "success",
  cancelled: "destructive",
};

export function UtilityPaymentsClient({
  initialPayments,
  store,
  settings,
}: UtilityPaymentsClientProps) {
  const t = useTranslations("utility");
  const tCommon = useTranslations("common");
  const router = useRouter();

  const [payments, setPayments] = useState<UtilityPayment[]>(initialPayments);
  const [open, setOpen] = useState(false);
  const [receiptPayment, setReceiptPayment] = useState<UtilityPayment | null>(null);
  const [saving, setSaving] = useState(false);

  const [utilityType, setUtilityType] = useState<
    "electricity" | "water" | "telecom" | "other"
  >("electricity");
  const [providerName, setProviderName] = useState("CEB / LECO Electricity");
  const [customerName, setCustomerName] = useState("");
  const [accountReference, setAccountReference] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(
    new Date().toISOString().slice(0, 16)
  );
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [transactionReference, setTransactionReference] = useState("");
  const [status, setStatus] = useState<UtilityPaymentStatus>("paid");
  const [notes, setNotes] = useState("");

  const sym = settings.currency_symbol || "Rs.";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await createUtilityPaymentAction({
      utility_type: utilityType,
      provider_name: providerName,
      customer_name: customerName,
      account_reference: accountReference,
      amount: Number(amount),
      payment_date: paymentDate,
      payment_method: paymentMethod,
      transaction_reference: transactionReference,
      status,
      notes,
    });
    setSaving(false);

    if (!res.success || !res.data) {
      toast.error(res.error || "Failed to record utility payment");
      return;
    }

    setPayments((prev) => [res.data!, ...prev]);
    setOpen(false);
    setCustomerName("");
    setAccountReference("");
    setAmount("");
    setTransactionReference("");
    setNotes("");
    toast.success(`Utility payment ${res.data.receipt_number} recorded`);
    if (res.data.status === "authorized") {
      setReceiptPayment(res.data);
    }
    router.refresh();
  };

  const handleStatusUpdate = async (
    item: UtilityPayment,
    nextStatus: UtilityPaymentStatus
  ) => {
    const res = await updateUtilityPaymentStatusAction(item.id, nextStatus);
    if (!res.success || !res.data) {
      toast.error(res.error || "Status update failed");
      return;
    }
    setPayments((prev) =>
      prev.map((p) => (p.id === res.data!.id ? res.data! : p))
    );
    toast.success(`Payment marked as ${nextStatus}`);
    if (nextStatus === "authorized") {
      setReceiptPayment(res.data);
    }
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            {t("title")}
          </h1>
          <p className="mt-1 text-sm text-slate-400">{t("subtitle")}</p>
        </div>
        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" />
          {t("newPayment")}
        </Button>
      </div>

      {/* Explicit Internal Workflow Notice */}
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-200">
        {t("internalNotice")}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-amber-400" />
            {t("title")} ({payments.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {payments.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-400">
              {tCommon("noData")}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                  <tr>
                    <th className="pb-3 pr-4">{t("receiptNumber")}</th>
                    <th className="pb-3 pr-4">{t("customerName")}</th>
                    <th className="pb-3 pr-4">{t("accountReference")}</th>
                    <th className="pb-3 pr-4">{tCommon("amount")}</th>
                    <th className="pb-3 pr-4">{tCommon("status")}</th>
                    <th className="pb-3 pr-4">{t("authorizedBy")}</th>
                    <th className="pb-3 text-right">{tCommon("actions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {payments.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-800/30">
                      <td className="py-3 pr-4 font-mono text-xs font-semibold text-cyan-300">
                        {item.receipt_number}
                      </td>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-white">
                          {item.customer_name}
                        </p>
                        <p className="text-xs text-slate-400">
                          {item.provider_name}
                        </p>
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs text-slate-300">
                        {item.account_reference}
                      </td>
                      <td className="py-3 pr-4 font-semibold text-white">
                        {formatCurrency(item.amount, sym)}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={STATUS_BADGE[item.status]}>
                          {t(`statuses.${item.status}`)}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-400">
                        {item.authorized_by_name || "—"}
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          {item.status === "pending" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleStatusUpdate(item, "paid")}
                              title={t("markPaid")}
                            >
                              <CheckCircle2 className="h-4 w-4 text-cyan-400" />
                            </Button>
                          )}
                          {(item.status === "pending" ||
                            item.status === "paid") && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                handleStatusUpdate(item, "authorized")
                              }
                              title={t("authorize")}
                            >
                              <ShieldCheck className="h-4 w-4 text-emerald-400" />
                            </Button>
                          )}
                          {item.status !== "cancelled" &&
                            item.status !== "authorized" && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  handleStatusUpdate(item, "cancelled")
                                }
                                title={t("cancelPayment")}
                              >
                                <XCircle className="h-4 w-4 text-rose-400" />
                              </Button>
                            )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setReceiptPayment(item)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("newPayment")}</DialogTitle>
            <DialogDescription>{t("subtitle")}</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{t("utilityType")}</Label>
                <select
                  value={utilityType}
                  onChange={(e) =>
                    setUtilityType(
                      e.target.value as
                        | "electricity"
                        | "water"
                        | "telecom"
                        | "other"
                    )
                  }
                  className="h-10 w-full rounded-xl border border-slate-700/80 bg-slate-900/80 px-3 text-sm text-slate-100"
                >
                  <option value="electricity">{t("electricity")}</option>
                  <option value="water">{t("water")}</option>
                  <option value="telecom">{t("telecom")}</option>
                  <option value="other">{t("other")}</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>{t("providerName")} *</Label>
                <Input
                  required
                  value={providerName}
                  onChange={(e) => setProviderName(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{t("customerName")} *</Label>
                <Input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nimal Silva"
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("accountReference")} *</Label>
                <Input
                  required
                  value={accountReference}
                  onChange={(e) => setAccountReference(e.target.value)}
                  placeholder="ACC-00482910"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{tCommon("amount")} ({sym}) *</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("paymentDate")} *</Label>
                <Input
                  type="datetime-local"
                  required
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Payment Method</Label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-700/80 bg-slate-900/80 px-3 text-sm text-slate-100"
                >
                  <option value="Cash">Cash</option>
                  <option value="Card">Card</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>{t("transactionReference")} *</Label>
                <Input
                  required
                  value={transactionReference}
                  onChange={(e) => setTransactionReference(e.target.value)}
                  placeholder="TXN-98231"
                />
              </div>
              <div className="space-y-1.5">
                <Label>{tCommon("status")}</Label>
                <select
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as UtilityPaymentStatus)
                  }
                  className="h-10 w-full rounded-xl border border-slate-700/80 bg-slate-900/80 px-3 text-sm text-slate-100"
                >
                  <option value="pending">{t("statuses.pending")}</option>
                  <option value="paid">{t("statuses.paid")}</option>
                  <option value="authorized">{t("statuses.authorized")}</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>{tCommon("notes")}</Label>
              <Input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional counter notes"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                {tCommon("cancel")}
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {tCommon("save")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <UtilityReceiptModal
        payment={receiptPayment}
        store={store}
        settings={settings}
        onClose={() => setReceiptPayment(null)}
      />
    </div>
  );
}
