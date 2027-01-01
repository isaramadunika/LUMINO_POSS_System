"use client";

import { useTranslations } from "next-intl";
import { Download, Printer } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";
import type { Product } from "@/types/database";

interface BarcodeLabelModalProps {
  product: Product | null;
  currencySymbol: string;
  storeName: string;
  onClose: () => void;
}

export function BarcodeLabelModal({
  product,
  currencySymbol,
  storeName,
  onClose,
}: BarcodeLabelModalProps) {
  const t = useTranslations("products");
  const tCommon = useTranslations("common");

  if (!product) return null;

  const barcodeUrl = `/api/barcode?text=${encodeURIComponent(
    product.barcode
  )}&format=${encodeURIComponent(product.barcode_format)}&output=png`;

  const handleDownload = () => {
    const link = document.createElement("a");
    link.href = barcodeUrl;
    link.download = `${product.barcode}-${product.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")}.png`;
    link.click();
  };

  return (
    <Dialog open={Boolean(product)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader className="no-print">
          <DialogTitle>{t("printLabel")}</DialogTitle>
          <DialogDescription>
            {product.name} ({product.barcode_format.toUpperCase()})
          </DialogDescription>
        </DialogHeader>

        <div className="print-surface mx-auto flex w-full max-w-xs flex-col items-center rounded-2xl border border-slate-700 bg-white p-5 text-center text-slate-950">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
            {storeName}
          </p>
          <p className="mt-1 line-clamp-2 text-sm font-semibold text-slate-900">
            {product.name}
          </p>
          <div className="my-3 flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={barcodeUrl}
              alt={product.barcode}
              className="max-h-24 w-auto object-contain"
            />
          </div>
          <div className="flex items-baseline gap-2">
            {product.discount_percent > 0 && (
              <span className="text-xs text-slate-500 line-through">
                {formatCurrency(product.selling_price, currencySymbol)}
              </span>
            )}
            <span className="text-base font-bold text-slate-950">
              {formatCurrency(product.final_price, currencySymbol)}
            </span>
          </div>
        </div>

        <div className="no-print flex items-center justify-end gap-2 pt-2">
          <Button variant="outline" onClick={handleDownload}>
            <Download className="h-4 w-4" />
            {tCommon("download")} PNG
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
