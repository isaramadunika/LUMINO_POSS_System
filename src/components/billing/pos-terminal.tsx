"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  Camera,
  CreditCard,
  Loader2,
  Minus,
  Package,
  Plus,
  Receipt,
  ScanBarcode,
  Search,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import { usePosStore } from "@/stores/pos-store";
import { useBarcodeWedge } from "@/hooks/use-barcode-wedge";
import {
  calculateBillSummary,
  calculateChangeDue,
  calculateLineTotals,
} from "@/lib/calculations/pricing";
import { completeSaleAction } from "@/features/billing/actions";
import { findProductByBarcodeAction } from "@/features/products/actions";
import { CameraBarcodeScanner } from "@/components/barcode/camera-scanner";
import { InvoiceReceiptModal } from "@/components/billing/invoice-receipt-modal";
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
import { formatCurrency } from "@/lib/utils";
import type { Category, Product, Sale, Store, StoreSettings } from "@/types/database";

interface PosTerminalProps {
  initialProducts: Product[];
  categories: Category[];
  store: Store;
  settings: StoreSettings;
}

export function PosTerminal({
  initialProducts,
  categories,
  store,
  settings,
}: PosTerminalProps) {
  const t = useTranslations("pos");
  const tCommon = useTranslations("common");
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [scannerOpen, setScannerOpen] = useState(false);

  // Payment modal state
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [amountTendered, setAmountTendered] = useState("");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [processing, setProcessing] = useState(false);
  const [completedSale, setCompletedSale] = useState<Sale | null>(null);

  const {
    items,
    additionalCharges,
    notes,
    addProduct,
    incrementQuantity,
    decrementQuantity,
    removeItem,
    setAdditionalCharges,
    setNotes,
    clearCart,
  } = usePosStore();

  const sym = settings.currency_symbol || "Rs.";

  const paymentMethods = useMemo(() => {
    const base = ["Cash", "Card", "Bank Transfer"];
    const custom = settings.custom_payment_methods || [];
    return Array.from(new Set([...base, ...custom]));
  }, [settings.custom_payment_methods]);

  const billSummary = useMemo(
    () =>
      calculateBillSummary(
        items.map((i) => ({
          unitPrice: i.product.selling_price,
          costPrice: i.product.cost_price,
          discountPercent: i.product.discount_percent,
          quantity: i.quantity,
        })),
        additionalCharges
      ),
    [items, additionalCharges]
  );

  const handleAddToBill = useCallback(
    (product: Product) => {
      const res = addProduct(product);
      if (!res.added) {
        toast.error(t("insufficientStock"));
        return;
      }
      toast.success(`${product.name} added`, { duration: 1200 });
    },
    [addProduct, t]
  );

  const handleBarcodeLookup = useCallback(
    async (rawCode: string) => {
      const code = rawCode.trim();
      if (!code) return;

      // Instant lookup in loaded catalog first for zero-latency billing
      const localMatch = products.find((p) => p.barcode === code);
      if (localMatch) {
        handleAddToBill(localMatch);
        return;
      }

      // Fallback live database lookup in case product was just added on another device
      const res = await findProductByBarcodeAction(code);
      if (res.success && res.data) {
        setProducts((prev) => [res.data!, ...prev]);
        handleAddToBill(res.data);
      } else {
        toast.error(`${t("barcodeNotFound")}: ${code}`);
      }
    },
    [products, handleAddToBill, t]
  );

  // Support external USB/Bluetooth barcode scanners automatically
  useBarcodeWedge(handleBarcodeLookup, !paymentOpen);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCat =
        selectedCategory === "all" || p.category_id === selectedCategory;
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [products, search, selectedCategory]);

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && search.trim()) {
      e.preventDefault();
      handleBarcodeLookup(search.trim());
      setSearch("");
    }
  };

  const openPaymentModal = () => {
    if (items.length === 0) return;
    setAmountTendered(String(billSummary.totalAmount));
    setReferenceNumber("");
    setPaymentOpen(true);
  };

  const changeDue = useMemo(() => {
    if (paymentMethod.toLowerCase() !== "cash") return 0;
    return calculateChangeDue(billSummary.totalAmount, Number(amountTendered) || 0);
  }, [paymentMethod, billSummary.totalAmount, amountTendered]);

  const handleCompletePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      paymentMethod.toLowerCase() === "cash" &&
      (Number(amountTendered) || 0) < billSummary.totalAmount
    ) {
      toast.error("Amount tendered must cover the final payable total");
      return;
    }

    setProcessing(true);
    const res = await completeSaleAction({
      items: items.map((i) => ({
        product_id: i.product.id,
        quantity: i.quantity,
      })),
      payment_method: paymentMethod,
      amount_tendered:
        paymentMethod.toLowerCase() === "cash"
          ? Number(amountTendered) || billSummary.totalAmount
          : billSummary.totalAmount,
      additional_charges: additionalCharges,
      reference_number: referenceNumber,
      notes,
    });
    setProcessing(false);

    if (!res.success || !res.data) {
      toast.error(res.error || "Checkout failed");
      return;
    }

    // Update local stock counts immediately for fast consecutive billing
    setProducts((prev) =>
      prev.map((p) => {
        const sold = items.find((i) => i.product.id === p.id);
        if (!sold) return p;
        return { ...p, stock_quantity: Math.max(0, p.stock_quantity - sold.quantity) };
      })
    );

    clearCart();
    setPaymentOpen(false);
    setCompletedSale(res.data);
    toast.success(`Invoice ${res.data.invoice_number} completed!`);
    router.refresh();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            {t("title")}
          </h1>
          <p className="text-xs text-slate-400">
            Supports smartphone camera, laptop webcam, and USB/Bluetooth barcode scanners.
          </p>
        </div>
        <Button
          variant={scannerOpen ? "destructive" : "default"}
          onClick={() => setScannerOpen((v) => !v)}
        >
          <Camera className="h-4 w-4" />
          {scannerOpen ? t("closeScanner") : t("openScanner")}
        </Button>
      </div>

      {/* Live Camera Barcode Scanner */}
      {scannerOpen && (
        <div className="max-w-xl">
          <CameraBarcodeScanner
            continuous
            title={t("openScanner")}
            onDetected={handleBarcodeLookup}
            onClose={() => setScannerOpen(false)}
          />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Product Catalog & Barcode Search */}
        <div className="space-y-4 lg:col-span-7">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder={t("scanOrSearch")}
              className="h-11 pl-10 text-sm"
            />
          </div>

          {/* Category Filter Chips */}
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                selectedCategory === "all"
                  ? "bg-indigo-500 text-white"
                  : "border border-slate-700 bg-slate-900/70 text-slate-300 hover:bg-slate-800"
              }`}
            >
              {tCommon("all")}
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  selectedCategory === cat.id
                    ? "bg-indigo-500 text-white"
                    : "border border-slate-700 bg-slate-900/70 text-slate-300 hover:bg-slate-800"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Product Grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {filteredProducts.map((p) => {
              const outOfStock = p.stock_quantity <= 0;
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={outOfStock}
                  onClick={() => handleAddToBill(p)}
                  className={`glass-panel flex flex-col justify-between rounded-2xl p-3 text-left transition-all cursor-pointer ${
                    outOfStock
                      ? "opacity-45 cursor-not-allowed"
                      : "hover:border-cyan-400/50 hover:bg-slate-800/70 active:scale-[0.98]"
                  }`}
                >
                  <div>
                    <div className="relative mb-2.5 aspect-[4/3] w-full overflow-hidden rounded-xl bg-slate-900">
                      {p.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={p.image_url}
                          alt={p.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-600">
                          <Package className="h-7 w-7" />
                        </div>
                      )}
                      {p.discount_percent > 0 && (
                        <span className="absolute right-1.5 top-1.5 rounded-full bg-emerald-500/90 px-2 py-0.5 text-[10px] font-bold text-white">
                          -{p.discount_percent}%
                        </span>
                      )}
                    </div>
                    <p className="line-clamp-2 text-xs font-semibold text-white">
                      {p.name}
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[10px] text-slate-400">
                      {p.barcode}
                    </p>
                  </div>

                  <div className="mt-2.5 flex items-end justify-between gap-1">
                    <div>
                      <p className="text-sm font-bold text-cyan-300">
                        {formatCurrency(p.final_price, sym)}
                      </p>
                      {p.discount_percent > 0 && (
                        <p className="text-[10px] text-slate-500 line-through">
                          {formatCurrency(p.selling_price, sym)}
                        </p>
                      )}
                    </div>
                    <Badge
                      variant={
                        outOfStock
                          ? "destructive"
                          : p.stock_quantity <= p.min_stock_level
                            ? "warning"
                            : "secondary"
                      }
                      className="text-[10px]"
                    >
                      {p.stock_quantity}
                    </Badge>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Interactive Bill Panel */}
        <div className="lg:col-span-5">
          <Card className="sticky top-20 flex flex-col">
            <CardHeader className="flex flex-row items-center justify-between border-b border-slate-800/80 pb-4">
              <CardTitle className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5 text-cyan-400" />
                Current Bill ({billSummary.totalItemsCount})
              </CardTitle>
              {items.length > 0 && (
                <Button variant="ghost" size="sm" onClick={clearCart}>
                  <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                  {t("clearBill")}
                </Button>
              )}
            </CardHeader>

            <CardContent className="flex flex-col gap-4 pt-4">
              {items.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <ScanBarcode className="h-10 w-10 text-slate-600" />
                  <p className="mt-3 max-w-xs text-sm text-slate-400">
                    {t("cartEmpty")}
                  </p>
                </div>
              ) : (
                <>
                  {/* Line Items with Discount Breakdown Directly Underneath */}
                  <div className="max-h-[380px] space-y-3 overflow-y-auto pr-1">
                    {items.map((item) => {
                      const line = calculateLineTotals({
                        unitPrice: item.product.selling_price,
                        costPrice: item.product.cost_price,
                        discountPercent: item.product.discount_percent,
                        quantity: item.quantity,
                      });

                      return (
                        <div
                          key={item.product.id}
                          className="rounded-xl border border-slate-800 bg-slate-900/75 p-3"
                        >
                          <div className="flex items-start gap-3">
                            {item.product.image_url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={item.product.image_url}
                                alt={item.product.name}
                                className="h-11 w-11 shrink-0 rounded-lg object-cover"
                              />
                            ) : (
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-slate-500">
                                <Package className="h-5 w-5" />
                              </div>
                            )}

                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <p className="truncate text-sm font-semibold text-white">
                                  {item.product.name}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => removeItem(item.product.id)}
                                  className="text-slate-500 hover:text-rose-400 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                              <p className="font-mono text-[10px] text-slate-500">
                                {item.product.barcode}
                              </p>

                              {/* Discount details directly under product */}
                              <div className="mt-1.5 space-y-0.5 text-[11px] text-slate-400">
                                <p>
                                  {t("originalPrice")}:{" "}
                                  <span className="text-slate-200">
                                    {formatCurrency(line.unitPrice, sym)}
                                  </span>
                                </p>
                                {line.discountPercent > 0 && (
                                  <p className="text-emerald-400">
                                    {t("discount")}: {line.discountPercent}% (
                                    {t("discountAmount")}: -
                                    {formatCurrency(line.unitDiscountAmount, sym)}) •{" "}
                                    {t("discountedUnitPrice")}:{" "}
                                    <span className="font-semibold">
                                      {formatCurrency(line.finalUnitPrice, sym)}
                                    </span>
                                  </p>
                                )}
                              </div>

                              {/* Quantity & Line Total */}
                              <div className="mt-2.5 flex items-center justify-between">
                                <div className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 p-0.5">
                                  <button
                                    type="button"
                                    onClick={() => decrementQuantity(item.product.id)}
                                    className="flex h-7 w-7 items-center justify-center rounded-md text-slate-300 hover:bg-slate-800 cursor-pointer"
                                  >
                                    <Minus className="h-3.5 w-3.5" />
                                  </button>
                                  <span className="w-8 text-center text-xs font-semibold text-white">
                                    {item.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (!incrementQuantity(item.product.id)) {
                                        toast.error(t("insufficientStock"));
                                      }
                                    }}
                                    className="flex h-7 w-7 items-center justify-center rounded-md text-slate-300 hover:bg-slate-800 cursor-pointer"
                                  >
                                    <Plus className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                                <span className="text-sm font-bold text-cyan-300">
                                  {formatCurrency(line.lineTotal, sym)}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Additional Charges */}
                  <div className="grid grid-cols-2 gap-3 border-t border-slate-800 pt-3">
                    <div className="space-y-1">
                      <Label className="text-[11px]">{t("additionalCharges")}</Label>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={additionalCharges || ""}
                        onChange={(e) =>
                          setAdditionalCharges(Number(e.target.value) || 0)
                        }
                        placeholder="0.00"
                        className="h-9 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px]">{tCommon("notes")}</Label>
                      <Input
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Optional note"
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>

                  {/* Summary Totals */}
                  <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-sm">
                    <div className="flex justify-between text-slate-400">
                      <span>{t("subtotal")}</span>
                      <span>{formatCurrency(billSummary.subtotal, sym)}</span>
                    </div>
                    <div className="flex justify-between text-emerald-400">
                      <span>{t("totalDiscount")}</span>
                      <span>-{formatCurrency(billSummary.discountTotal, sym)}</span>
                    </div>
                    {billSummary.additionalCharges > 0 && (
                      <div className="flex justify-between text-slate-400">
                        <span>{t("additionalCharges")}</span>
                        <span>
                          {formatCurrency(billSummary.additionalCharges, sym)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-slate-800 pt-2.5 text-lg font-bold text-white">
                      <span>{t("finalTotal")}</span>
                      <span className="text-cyan-300">
                        {formatCurrency(billSummary.totalAmount, sym)}
                      </span>
                    </div>
                  </div>

                  <Button size="lg" className="w-full" onClick={openPaymentModal}>
                    <CreditCard className="h-4 w-4" />
                    {t("completeSale")}
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Payment Recording Modal */}
      <Dialog open={paymentOpen} onOpenChange={setPaymentOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Receipt className="h-5 w-5 text-cyan-400" />
              {t("paymentTitle")}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleCompletePayment} className="space-y-4">
            <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-4 text-center">
              <p className="text-xs text-slate-300">{t("finalTotal")}</p>
              <p className="mt-1 text-2xl font-bold text-white">
                {formatCurrency(billSummary.totalAmount, sym)}
              </p>
            </div>

            <div className="space-y-1.5">
              <Label>{t("paymentMethod")}</Label>
              <div className="grid grid-cols-2 gap-2">
                {paymentMethods.map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-medium transition-all cursor-pointer ${
                      paymentMethod === method
                        ? "border-cyan-400 bg-cyan-500/15 text-cyan-200"
                        : "border-slate-700 bg-slate-900/70 text-slate-300 hover:bg-slate-800"
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>
            </div>

            {paymentMethod.toLowerCase() === "cash" && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>{t("amountTendered")}</Label>
                  <Input
                    type="number"
                    step="0.01"
                    min={billSummary.totalAmount}
                    required
                    value={amountTendered}
                    onChange={(e) => setAmountTendered(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("changeDue")}</Label>
                  <div className="flex h-10 items-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 text-sm font-bold text-emerald-300">
                    {formatCurrency(changeDue, sym)}
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label>{t("referenceNumber")}</Label>
              <Input
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="Card auth / Transfer ref"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPaymentOpen(false)}
              >
                {tCommon("cancel")}
              </Button>
              <Button type="submit" variant="success" disabled={processing}>
                {processing && <Loader2 className="h-4 w-4 animate-spin" />}
                {t("confirmPayment")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <InvoiceReceiptModal
        sale={completedSale}
        store={store}
        settings={settings}
        onClose={() => setCompletedSale(null)}
      />
    </div>
  );
}
