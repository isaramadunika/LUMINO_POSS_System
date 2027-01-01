"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight, CheckCircle2, Globe, Lock, ShieldCheck, Smartphone } from "lucide-react";
import { LuminoLogo } from "@/components/layout/lumino-logo";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { Button } from "@/components/ui/button";

export function SiteFooter() {
  const t = useTranslations("landing");
  const tNav = useTranslations("nav");

  return (
    <footer className="relative border-t border-white/[0.08] bg-[#05070e]">
      {/* Final Apple-style CTA Banner */}
      <div className="mx-auto max-w-6xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-white/[0.1] bg-gradient-to-br from-indigo-950/70 via-slate-900/90 to-cyan-950/50 p-8 text-center sm:p-12">
          <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-96 -translate-x-1/2 rounded-full bg-indigo-500/20 blur-3xl" />
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">
            LUMINO POS v1.0
          </p>
          <h2 className="mx-auto mt-3 max-w-2xl text-2xl font-semibold tracking-tight text-white sm:text-4xl">
            Upgrade your checkout counter in under a minute.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Built for supermarkets, pharmacies, grocery shops, and modern retail teams.
            Start with instant camera barcode scanning and live profit tracking.
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button
              size="lg"
              className="w-full rounded-full px-7 sm:w-auto"
              asChild
            >
              <Link href="/dashboard">
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="w-full rounded-full border-white/15 bg-white/[0.04] px-7 hover:bg-white/[0.09] sm:w-auto"
              asChild
            >
              <Link href="/pos">Open POS Terminal</Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Multi-Column Apple-Style Footer Directory */}
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="space-y-4 lg:col-span-4">
            <LuminoLogo />
            <p className="max-w-xs text-xs leading-relaxed text-slate-400">
              Cloud-native multi-tenant Point of Sale platform unifying barcode scanning,
              automated discounts, inventory control, utility bill receipts, and live profit
              analytics.
            </p>
            <div className="pt-1">
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                <Globe className="h-3.5 w-3.5 text-cyan-400" />
                Interface Language
              </p>
              <LanguageSwitcher compact />
            </div>
          </div>

          {/* POS Modules */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              POS Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs text-slate-400">
              <li>
                <a href="#interactive-demo" className="transition-colors hover:text-white">
                  {tNav("pos")}
                </a>
              </li>
              <li>
                <a href="#mobile-pos" className="transition-colors hover:text-white">
                  Mobile Barcode Scanner
                </a>
              </li>
              <li>
                <a href="#features" className="transition-colors hover:text-white">
                  {tNav("products")} &amp; {tNav("inventory")}
                </a>
              </li>
              <li>
                <a href="#features" className="transition-colors hover:text-white">
                  {tNav("utilityPayments")}
                </a>
              </li>
              <li>
                <a href="#features" className="transition-colors hover:text-white">
                  {tNav("analytics")} &amp; {tNav("reports")}
                </a>
              </li>
            </ul>
          </div>

          {/* Account & Access */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              Store Access
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs text-slate-400">
              <li>
                <Link href="/register" className="transition-colors hover:text-white">
                  Create Store
                </Link>
              </li>
              <li>
                <Link href="/login" className="transition-colors hover:text-white">
                  {t("login")}
                </Link>
              </li>
              <li>
                <Link href="/forgot-password" className="transition-colors hover:text-white">
                  Reset Password
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="transition-colors hover:text-white">
                  {tNav("dashboard")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Trust & Infrastructure */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              Security &amp; Cloud
            </h3>
            <ul className="mt-4 space-y-3 text-xs text-slate-400">
              <li className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>Row Level Security (RLS) tenant data isolation</span>
              </li>
              <li className="flex items-start gap-2">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                <span>Server-verified ACID checkout &amp; stock locking</span>
              </li>
              <li className="flex items-start gap-2">
                <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
                <span>Optimized for iOS, Android, Tablet &amp; Desktop</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/[0.08] pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} LUMINO POS. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              All Cloud Systems Operational
            </span>
            <span className="text-slate-600">|</span>
            <span>English • සිංහල • தமிழ்</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
