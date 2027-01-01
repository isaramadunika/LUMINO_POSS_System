"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { ImagePlus, Loader2, Save, Settings } from "lucide-react";
import {
  updateStoreLogoAction,
  updateStoreSettingsAction,
} from "@/features/authentication/actions";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Locale, StoreContext } from "@/types/database";

export function SettingsClient({ storeContext }: { storeContext: StoreContext }) {
  const t = useTranslations("settings");
  const tAuth = useTranslations("auth");
  const tCommon = useTranslations("common");
  const router = useRouter();

  const [name, setName] = useState(storeContext.store.name);
  const [address, setAddress] = useState(storeContext.store.address ?? "");
  const [phone, setPhone] = useState(storeContext.store.phone ?? "");
  const [email, setEmail] = useState(storeContext.store.email ?? "");
  const [logoUrl, setLogoUrl] = useState(storeContext.store.logo_url ?? "");

  const [currencySymbol, setCurrencySymbol] = useState(
    storeContext.settings.currency_symbol
  );
  const [invoicePrefix, setInvoicePrefix] = useState(
    storeContext.settings.invoice_prefix
  );
  const [receiptHeader, setReceiptHeader] = useState(
    storeContext.settings.receipt_header ?? ""
  );
  const [receiptFooter, setReceiptFooter] = useState(
    storeContext.settings.receipt_footer ?? ""
  );
  const [lowStockThreshold, setLowStockThreshold] = useState(
    String(storeContext.settings.low_stock_threshold)
  );
  const [defaultLanguage, setDefaultLanguage] = useState<Locale>(
    storeContext.user.preferred_language
  );
  const [customMethods, setCustomMethods] = useState(
    (storeContext.settings.custom_payment_methods || []).join(", ")
  );

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop() || "png";
      const filePath = `${storeContext.store.id}/logo-${Date.now()}.${ext}`;
      const { error } = await supabase.storage
        .from("store-logos")
        .upload(filePath, file, { upsert: true });
      if (error) throw error;

      const { data } = supabase.storage.from("store-logos").getPublicUrl(filePath);
      const res = await updateStoreLogoAction(data.publicUrl);
      if (!res.success) throw new Error(res.error);

      setLogoUrl(data.publicUrl);
      toast.success("Store logo updated");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Logo upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const methodsArray = customMethods
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await updateStoreSettingsAction({
      name,
      address,
      phone,
      email,
      currency_symbol: currencySymbol,
      invoice_prefix: invoicePrefix,
      receipt_header: receiptHeader,
      receipt_footer: receiptFooter,
      low_stock_threshold: Number(lowStockThreshold) || 5,
      default_language: defaultLanguage,
      custom_payment_methods: methodsArray,
    });
    setSaving(false);

    if (!res.success) {
      toast.error(res.error || "Failed to save settings");
      return;
    }

    toast.success(t("saved"));
    router.refresh();
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">
          {t("title")}
        </h1>
        <p className="mt-1 text-sm text-slate-400">{t("subtitle")}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-cyan-400" />
            {t("storeProfile")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {/* Logo Upload */}
          <div className="mb-6 flex items-center gap-4">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt={name}
                className="h-16 w-16 rounded-2xl object-cover ring-1 ring-slate-700"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-500/20 text-lg font-bold text-indigo-300">
                {name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800">
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ImagePlus className="h-4 w-4 text-cyan-400" />
              )}
              <span>{t("uploadLogo")}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleLogoUpload}
                disabled={uploading}
              />
            </label>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{tAuth("storeName")} *</Label>
                <Input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{tAuth("phone")}</Label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{tAuth("email")}</Label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{tAuth("address")}</Label>
                <Input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>{t("currencySymbol")}</Label>
                <Input
                  value={currencySymbol}
                  onChange={(e) => setCurrencySymbol(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("invoicePrefix")}</Label>
                <Input
                  value={invoicePrefix}
                  onChange={(e) => setInvoicePrefix(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Language</Label>
                <select
                  value={defaultLanguage}
                  onChange={(e) => setDefaultLanguage(e.target.value as Locale)}
                  className="h-10 w-full rounded-xl border border-slate-700/80 bg-slate-900/80 px-3 text-sm text-slate-100"
                >
                  <option value="en">English</option>
                  <option value="si">සිංහල (Sinhala)</option>
                  <option value="ta">தமிழ் (Tamil)</option>
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{t("receiptHeader")}</Label>
                <Input
                  value={receiptHeader}
                  onChange={(e) => setReceiptHeader(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("receiptFooter")}</Label>
                <Input
                  value={receiptFooter}
                  onChange={(e) => setReceiptFooter(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{t("lowStockThreshold")}</Label>
                <Input
                  type="number"
                  min="0"
                  value={lowStockThreshold}
                  onChange={(e) => setLowStockThreshold(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("customPaymentMethods")}</Label>
                <Input
                  value={customMethods}
                  onChange={(e) => setCustomMethods(e.target.value)}
                  placeholder="QR Pay, LankaQR, Store Credit"
                />
              </div>
            </div>

            <div className="pt-2">
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {tCommon("save")}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
