"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { ArrowDownRight, ArrowUpRight, Boxes, Loader2, SlidersHorizontal } from "lucide-react";
import { adjustStockAction } from "@/features/inventory/actions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { InventoryTransaction, Product } from "@/types/database";

interface InventoryClientProps {
  products: Product[];
  transactions: InventoryTransaction[];
}

export function InventoryClient({
  products,
  transactions,
}: InventoryClientProps) {
  const t = useTranslations("inventory");
  const tCommon = useTranslations("common");
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState(products[0]?.id ?? "");
  const [type, setType] = useState<"restock" | "adjustment" | "return">("restock");
  const [quantityChange, setQuantityChange] = useState("10");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductId) return;
    setSaving(true);
    const res = await adjustStockAction({
      product_id: selectedProductId,
      type,
      quantity_change: Number(quantityChange),
      notes,
    });
    setSaving(false);

    if (!res.success) {
      toast.error(res.error || "Failed to adjust stock");
      return;
    }

    toast.success("Inventory updated");
    setOpen(false);
    setNotes("");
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
        <Button onClick={() => setOpen(true)} disabled={products.length === 0}>
          <SlidersHorizontal className="h-4 w-4" />
          {t("adjustStock")}
        </Button>
      </div>

      {/* Stock Movement History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Boxes className="h-5 w-5 text-cyan-400" />
            {t("history")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-400">
              {tCommon("noData")}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                  <tr>
                    <th className="pb-3 pr-4">{tCommon("date")}</th>
                    <th className="pb-3 pr-4">Product</th>
                    <th className="pb-3 pr-4">Type</th>
                    <th className="pb-3 pr-4">{t("quantityChange")}</th>
                    <th className="pb-3 pr-4">{t("previousStock")}</th>
                    <th className="pb-3 pr-4">{t("newStock")}</th>
                    <th className="pb-3">{tCommon("notes")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {transactions.map((tx) => {
                    const positive = tx.quantity_change > 0;
                    return (
                      <tr key={tx.id} className="hover:bg-slate-800/30">
                        <td className="py-3 pr-4 text-xs text-slate-400 whitespace-nowrap">
                          {new Date(tx.created_at).toLocaleString()}
                        </td>
                        <td className="py-3 pr-4 font-medium text-white">
                          {tx.product?.name ?? "Deleted Product"}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge variant={positive ? "success" : "secondary"}>
                            {t(tx.type)}
                          </Badge>
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`inline-flex items-center gap-1 font-semibold ${
                              positive ? "text-emerald-400" : "text-rose-400"
                            }`}
                          >
                            {positive ? (
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            ) : (
                              <ArrowDownRight className="h-3.5 w-3.5" />
                            )}
                            {positive ? `+${tx.quantity_change}` : tx.quantity_change}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-slate-400">{tx.previous_stock}</td>
                        <td className="py-3 pr-4 font-semibold text-white">
                          {tx.new_stock}
                        </td>
                        <td className="py-3 text-xs text-slate-400">
                          {tx.notes || "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("adjustStock")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Product</Label>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-700/80 bg-slate-900/80 px-3 text-sm text-slate-100"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (Stock: {p.stock_quantity})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Type</Label>
                <select
                  value={type}
                  onChange={(e) =>
                    setType(e.target.value as "restock" | "adjustment" | "return")
                  }
                  className="h-10 w-full rounded-xl border border-slate-700/80 bg-slate-900/80 px-3 text-sm text-slate-100"
                >
                  <option value="restock">{t("restock")}</option>
                  <option value="adjustment">{t("adjustment")}</option>
                  <option value="return">{t("return")}</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>{t("quantityChange")} (+/-)</Label>
                <Input
                  type="number"
                  required
                  value={quantityChange}
                  onChange={(e) => setQuantityChange(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>{tCommon("notes")}</Label>
              <Input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Supplier delivery #1042"
              />
            </div>
            <div className="flex justify-end gap-2">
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
    </div>
  );
}
