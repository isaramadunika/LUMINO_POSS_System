"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  Barcode,
  Camera,
  Edit2,
  ImagePlus,
  Loader2,
  Package,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import {
  createProductAction,
  deleteProductAction,
  findProductByBarcodeAction,
  updateProductAction,
} from "@/features/products/actions";
import { calculateProductDiscount } from "@/lib/calculations/pricing";
import { createClient } from "@/lib/supabase/client";
import {
  formatCurrency,
  generateCode128Barcode,
  generateInternalEAN13,
} from "@/lib/utils";
import { CameraBarcodeScanner } from "@/components/barcode/camera-scanner";
import { BarcodeLabelModal } from "@/components/products/barcode-label-modal";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { BarcodeFormat, Category, Product } from "@/types/database";

interface ProductsClientProps {
  initialProducts: Product[];
  categories: Category[];
  storeId: string;
  storeName: string;
  currencySymbol: string;
}

const BARCODE_FORMATS: { value: BarcodeFormat; label: string }[] = [
  { value: "ean13", label: "EAN-13" },
  { value: "ean8", label: "EAN-8" },
  { value: "upca", label: "UPC-A" },
  { value: "upce", label: "UPC-E" },
  { value: "code128", label: "Code 128" },
  { value: "code39", label: "Code 39" },
  { value: "qrcode", label: "QR Code" },
];

export function ProductsClient({
  initialProducts,
  categories,
  storeId,
  storeName,
  currencySymbol,
}: ProductsClientProps) {
  const t = useTranslations("products");
  const tCommon = useTranslations("common");
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [labelProduct, setLabelProduct] = useState<Product | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Form fields
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [barcode, setBarcode] = useState("");
  const [barcodeFormat, setBarcodeFormat] = useState<BarcodeFormat>("ean13");
  const [sellingPrice, setSellingPrice] = useState("0");
  const [costPrice, setCostPrice] = useState("0");
  const [discountPercent, setDiscountPercent] = useState("0");
  const [stockQuantity, setStockQuantity] = useState("0");
  const [minStockLevel, setMinStockLevel] = useState("5");
  const [imageUrl, setImageUrl] = useState("");

  const livePricing = useMemo(
    () =>
      calculateProductDiscount(
        Number(sellingPrice) || 0,
        Number(discountPercent) || 0
      ),
    [sellingPrice, discountPercent]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCategory =
        categoryFilter === "all" ||
        (categoryFilter === "uncategorized" && !p.category_id) ||
        p.category_id === categoryFilter;
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [products, search, categoryFilter]);

  const resetForm = () => {
    setEditing(null);
    setName("");
    setDescription("");
    setCategoryId("");
    setBarcode(generateInternalEAN13());
    setBarcodeFormat("ean13");
    setSellingPrice("");
    setCostPrice("0");
    setDiscountPercent("0");
    setStockQuantity("0");
    setMinStockLevel("5");
    setImageUrl("");
    setScannerOpen(false);
  };

  const openCreate = () => {
    resetForm();
    setDialogOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setName(p.name);
    setDescription(p.description ?? "");
    setCategoryId(p.category_id ?? "");
    setBarcode(p.barcode);
    setBarcodeFormat(p.barcode_format);
    setSellingPrice(String(p.selling_price));
    setCostPrice(String(p.cost_price));
    setDiscountPercent(String(p.discount_percent));
    setStockQuantity(String(p.stock_quantity));
    setMinStockLevel(String(p.min_stock_level));
    setImageUrl(p.image_url ?? "");
    setScannerOpen(false);
    setDialogOpen(true);
  };

  const handleGenerateBarcode = () => {
    if (barcodeFormat === "ean13") {
      setBarcode(generateInternalEAN13());
    } else {
      setBarcode(generateCode128Barcode());
    }
  };

  const handleBarcodeScanned = async (scannedCode: string) => {
    setScannerOpen(false);
    const res = await findProductByBarcodeAction(scannedCode);
    if (res.success && res.data && res.data.id !== editing?.id) {
      toast.info(`${t("existingProductLoaded")}: ${res.data.name}`);
      openEdit(res.data);
      return;
    }
    setBarcode(scannedCode);
    if (/^\d{13}$/.test(scannedCode)) setBarcodeFormat("ean13");
    else if (/^\d{8}$/.test(scannedCode)) setBarcodeFormat("ean8");
    else if (/^\d{12}$/.test(scannedCode)) setBarcodeFormat("upca");
    else setBarcodeFormat("code128");
    toast.success(`Barcode detected: ${scannedCode}`);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      toast.error("Image must be smaller than 4 MB");
      return;
    }
    setUploading(true);
    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop() || "png";
      const filePath = `${storeId}/${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 7)}.${ext}`;
      const { error } = await supabase.storage
        .from("product-images")
        .upload(filePath, file, { upsert: true });
      if (error) throw error;

      const { data } = supabase.storage
        .from("product-images")
        .getPublicUrl(filePath);
      setImageUrl(data.publicUrl);
      toast.success("Product image uploaded");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Image upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericDiscount = Number(discountPercent) || 0;
    const numericSelling = Number(sellingPrice) || 0;
    if (numericSelling < 0) {
      toast.error("Selling price cannot be negative");
      return;
    }
    if (numericDiscount < 0 || numericDiscount > 100) {
      toast.error("Discount must be between 0% and 100%");
      return;
    }

    setSaving(true);
    const payload = {
      name,
      description,
      category_id: categoryId || null,
      barcode: barcode.trim() || generateInternalEAN13(),
      barcode_format: barcodeFormat,
      selling_price: numericSelling,
      cost_price: Number(costPrice) || 0,
      discount_percent: numericDiscount,
      stock_quantity: Number(stockQuantity) || 0,
      min_stock_level: Number(minStockLevel) || 0,
      image_url: imageUrl || null,
    };

    const result = editing
      ? await updateProductAction(editing.id, payload)
      : await createProductAction(payload);
    setSaving(false);

    if (!result.success || !result.data) {
      toast.error(result.error || "Failed to save product");
      return;
    }

    if (editing) {
      setProducts((prev) =>
        prev.map((p) => (p.id === result.data!.id ? result.data! : p))
      );
      toast.success("Product updated");
    } else {
      setProducts((prev) => [result.data!, ...prev]);
      toast.success("Product added");
    }

    setDialogOpen(false);
    router.refresh();
  };

  const handleDelete = async (p: Product) => {
    if (!window.confirm(`${tCommon("confirmDelete")} (${p.name})`)) return;
    const result = await deleteProductAction(p.id);
    if (!result.success) {
      toast.error(result.error || "Delete failed");
      return;
    }
    setProducts((prev) => prev.filter((item) => item.id !== p.id));
    toast.success("Product deleted");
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
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          {t("addProduct")}
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("searchPlaceholder")}
              className="pl-9"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-10 rounded-xl border border-slate-700/80 bg-slate-900/80 px-3 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-400"
          >
            <option value="all">
              {tCommon("all")} {t("category")}
            </option>
            <option value="uncategorized">{t("uncategorized")}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </CardContent>
      </Card>

      {/* Product Grid / Table */}
      {filteredProducts.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <Package className="h-10 w-10 text-slate-600" />
            <p className="mt-3 text-sm text-slate-400">{tCommon("noData")}</p>
            <Button onClick={openCreate} className="mt-4" size="sm">
              <Plus className="h-4 w-4" />
              {t("addProduct")}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredProducts.map((p) => {
            const isOut = p.stock_quantity === 0;
            const isLow = p.stock_quantity > 0 && p.stock_quantity <= p.min_stock_level;
            return (
              <Card key={p.id} className="overflow-hidden">
                <CardContent className="p-4">
                  <div className="flex gap-3.5">
                    {p.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={p.image_url}
                        alt={p.name}
                        className="h-16 w-16 shrink-0 rounded-xl object-cover ring-1 ring-slate-700"
                      />
                    ) : (
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-slate-800/80 text-slate-500">
                        <Package className="h-7 w-7" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="truncate text-sm font-semibold text-white">
                          {p.name}
                        </h3>
                        <Badge
                          variant={
                            isOut ? "destructive" : isLow ? "warning" : "success"
                          }
                        >
                          {isOut
                            ? t("outOfStockBadge")
                            : isLow
                              ? t("lowStockBadge")
                              : `${p.stock_quantity}`}
                        </Badge>
                      </div>
                      <p className="mt-0.5 truncate font-mono text-xs text-slate-400">
                        {p.barcode}
                      </p>
                      <div className="mt-2 flex flex-wrap items-baseline gap-2">
                        <span className="text-base font-bold text-cyan-300">
                          {formatCurrency(p.final_price, currencySymbol)}
                        </span>
                        {p.discount_percent > 0 && (
                          <>
                            <span className="text-xs text-slate-500 line-through">
                              {formatCurrency(p.selling_price, currencySymbol)}
                            </span>
                            <Badge variant="info">-{p.discount_percent}%</Badge>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3">
                    <span className="text-xs text-slate-400">
                      {p.category?.name ?? t("uncategorized")}
                    </span>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setLabelProduct(p)}
                        title={t("printLabel")}
                      >
                        <Barcode className="h-4 w-4 text-cyan-400" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEdit(p)}
                        title={tCommon("edit")}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(p)}
                        title={tCommon("delete")}
                      >
                        <Trash2 className="h-4 w-4 text-rose-400" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Product Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editing ? t("editProduct") : t("addProduct")}
            </DialogTitle>
            <DialogDescription>
              Scan an existing barcode with your camera or auto-generate a unique label.
            </DialogDescription>
          </DialogHeader>

          {scannerOpen && (
            <CameraBarcodeScanner
              continuous={false}
              title={t("scanBarcode")}
              onDetected={handleBarcodeScanned}
              onClose={() => setScannerOpen(false)}
            />
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Barcode Row */}
            <div className="grid gap-3 sm:grid-cols-12">
              <div className="space-y-1.5 sm:col-span-6">
                <Label>{t("barcode")} *</Label>
                <Input
                  required
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  placeholder="2001234567890"
                  className="font-mono"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-3">
                <Label>{t("barcodeFormat")}</Label>
                <select
                  value={barcodeFormat}
                  onChange={(e) =>
                    setBarcodeFormat(e.target.value as BarcodeFormat)
                  }
                  className="h-10 w-full rounded-xl border border-slate-700/80 bg-slate-900/80 px-2.5 text-sm text-slate-100"
                >
                  {BARCODE_FORMATS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end gap-1.5 sm:col-span-3">
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  onClick={handleGenerateBarcode}
                  title={t("generateBarcode")}
                >
                  <RefreshCw className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => setScannerOpen((v) => !v)}
                >
                  <Camera className="h-4 w-4 text-cyan-400" />
                  <span className="sr-only sm:not-sr-only">Scan</span>
                </Button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{t("name")} *</Label>
                <Input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Coca-Cola 1L"
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("category")}</Label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-700/80 bg-slate-900/80 px-3 text-sm text-slate-100"
                >
                  <option value="">{t("uncategorized")}</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>{t("description")}</Label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional product notes or pack size"
              />
            </div>

            {/* Pricing & Auto Discount Calculation */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>{t("sellingPrice")} ({currencySymbol}) *</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("costPrice")} ({currencySymbol})</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={costPrice}
                  onChange={(e) => setCostPrice(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("discountPercent")}</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(e.target.value)}
                />
              </div>
            </div>

            {/* Live Discount Preview Box */}
            <div className="grid grid-cols-3 gap-3 rounded-xl border border-indigo-500/25 bg-indigo-500/10 p-3 text-xs">
              <div>
                <p className="text-slate-400">{t("sellingPrice")}</p>
                <p className="mt-0.5 font-semibold text-white">
                  {formatCurrency(livePricing.originalPrice, currencySymbol)}
                </p>
              </div>
              <div>
                <p className="text-slate-400">{t("discountAmount")}</p>
                <p className="mt-0.5 font-semibold text-amber-300">
                  -{formatCurrency(livePricing.discountAmount, currencySymbol)} (
                  {livePricing.discountPercent}%)
                </p>
              </div>
              <div>
                <p className="text-slate-400">{t("finalPrice")}</p>
                <p className="mt-0.5 text-sm font-bold text-cyan-300">
                  {formatCurrency(livePricing.finalPrice, currencySymbol)}
                </p>
              </div>
            </div>

            {/* Stock & Image */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>{t("stock")} *</Label>
                <Input
                  type="number"
                  min="0"
                  required
                  value={stockQuantity}
                  onChange={(e) => setStockQuantity(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("minStock")}</Label>
                <Input
                  type="number"
                  min="0"
                  value={minStockLevel}
                  onChange={(e) => setMinStockLevel(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("image")}</Label>
                <label className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-600 bg-slate-900/60 px-3 text-xs text-slate-300 hover:border-indigo-400">
                  {uploading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ImagePlus className="h-4 w-4 text-cyan-400" />
                  )}
                  <span>{imageUrl ? "Change Image" : t("uploadImage")}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageUpload}
                    disabled={uploading}
                  />
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                {tCommon("cancel")}
              </Button>
              <Button type="submit" disabled={saving || uploading}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editing ? tCommon("update") : tCommon("save")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <BarcodeLabelModal
        product={labelProduct}
        currencySymbol={currencySymbol}
        storeName={storeName}
        onClose={() => setLabelProduct(null)}
      />
    </div>
  );
}
