"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Loader2, Lock, Mail } from "lucide-react";
import {
  loginAction,
  resendConfirmationEmailAction,
} from "@/features/authentication/actions";
import { LuminoLogo } from "@/components/layout/lumino-logo";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Locale } from "@/types/database";

export default function LoginPage() {
  const t = useTranslations("auth");
  const tLang = useTranslations("languages");
  const router = useRouter();
  const locale = useLocale() as Locale;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [resending, setResending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setNeedsConfirmation(false);
    const result = await loginAction({ email, password, language: locale });
    setLoading(false);

    if (!result.success) {
      if ((result.data as { needsConfirmation?: boolean } | undefined)?.needsConfirmation) {
        setNeedsConfirmation(true);
      }
      toast.error(result.error || "Sign in failed");
      return;
    }

    toast.success("Welcome back to LUMINO POS");
    router.push("/dashboard");
    router.refresh();
  };

  const handleResend = async () => {
    setResending(true);
    const res = await resendConfirmationEmailAction(email);
    setResending(false);
    if (!res.success) {
      toast.error(res.error || "Could not resend confirmation email");
      return;
    }
    toast.success("Verification email resent! Check your inbox and spam folder.");
  };

  return (
    <div className="lumino-bg-mesh flex min-h-screen flex-col items-center justify-center p-4">
      <div className="mb-6 flex w-full max-w-md items-center justify-between">
        <Link href="/">
          <LuminoLogo />
        </Link>
        <LanguageSwitcher compact />
      </div>

      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-xl">{t("loginTitle")}</CardTitle>
          <CardDescription>{t("loginSubtitle")}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-5 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
            <p className="mb-2 text-xs font-medium text-slate-400">{tLang("select")}</p>
            <LanguageSwitcher className="w-full justify-between" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">{t("email")}</Label>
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
                  placeholder="you@gmail.com"
                  className="pl-9"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">{t("password")}</Label>
                <Link
                  href="/forgot-password"
                  className="text-xs text-indigo-400 hover:text-indigo-300"
                >
                  {t("forgotPasswordLink")}
                </Link>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
                <Input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="pl-9"
                />
              </div>
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {t("signIn")}
            </Button>

            {needsConfirmation && (
              <Button
                type="button"
                variant="outline"
                className="w-full"
                disabled={resending}
                onClick={handleResend}
              >
                {resending && <Loader2 className="h-4 w-4 animate-spin" />}
                Resend Verification Email
              </Button>
            )}
          </form>

          <p className="mt-5 text-center text-sm text-slate-400">
            {t("noAccount")}{" "}
            <Link
              href="/register"
              className="font-medium text-cyan-400 hover:text-cyan-300"
            >
              {t("registerLink")}
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
