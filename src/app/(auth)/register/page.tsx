"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Building2, Loader2, Lock, Mail, MapPin, Phone, User } from "lucide-react";
import { registerStoreAction } from "@/features/authentication/actions";
import { LuminoLogo } from "@/components/layout/lumino-logo";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Locale } from "@/types/database";

export default function RegisterPage() {
  const t = useTranslations("auth");
  const tLang = useTranslations("languages");
  const router = useRouter();
  const locale = useLocale() as Locale;

  const [storeName, setStoreName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const result = await registerStoreAction({
      storeName,
      ownerName,
      email,
      password,
      phone,
      address,
      language: locale,
    });
    setLoading(false);

    if (!result.success) {
      toast.error(result.error || "Registration failed");
      return;
    }

    if (result.data?.needsEmailConfirmation) {
      toast.success("Account created! Please check your email to verify and sign in.");
      router.push("/login");
    } else {
      toast.success("Store workspace created successfully!");
      router.push("/dashboard");
      router.refresh();
    }
  };

  return (
    <div className="lumino-bg-mesh flex min-h-screen flex-col items-center justify-center p-4 py-10">
      <div className="mb-6 flex w-full max-w-lg items-center justify-between">
        <Link href="/">
          <LuminoLogo />
        </Link>
        <LanguageSwitcher compact />
      </div>

      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle className="text-xl">{t("registerTitle")}</CardTitle>
          <CardDescription>{t("registerSubtitle")}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-5 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
            <p className="mb-2 text-xs font-medium text-slate-400">{tLang("select")}</p>
            <LanguageSwitcher className="w-full justify-between" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="storeName">{t("storeName")} *</Label>
                <div className="relative">
                  <Building2 className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
                  <Input
                    id="storeName"
                    required
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    placeholder="Lumino Supermart"
                    className="pl-9"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ownerName">{t("ownerName")} *</Label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
                  <Input
                    id="ownerName"
                    required
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Alex Perera"
                    className="pl-9"
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="email">{t("email")} *</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
                  <Input
                    id="email"
                    type="email"
                    autoCapitalize="none"
                    autoCorrect="off"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value.trim())}
                    placeholder="owner@gmail.com"
                    className="pl-9"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">{t("password")} *</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
                  <Input
                    id="password"
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 8 characters"
                    className="pl-9"
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="phone">{t("phone")}</Label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
                  <Input
                    id="phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+94 77 123 4567"
                    className="pl-9"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="address">{t("address")}</Label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
                  <Input
                    id="address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Colombo, Sri Lanka"
                    className="pl-9"
                  />
                </div>
              </div>
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {t("signUp")}
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-400">
            {t("haveAccount")}{" "}
            <Link href="/login" className="font-medium text-cyan-400 hover:text-cyan-300">
              {t("loginLink")}
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
