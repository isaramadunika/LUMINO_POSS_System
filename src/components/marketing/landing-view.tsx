"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  CreditCard,
  Globe,
  Layers,
  Menu,
  Minus,
  Plus,
  Receipt,
  ScanBarcode,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Store,
  X,
  Zap,
} from "lucide-react";
import { LuminoLogo } from "@/components/layout/lumino-logo";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { SiteFooter } from "@/components/marketing/site-footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { calculateBillSummary, calculateLineTotals } from "@/lib/calculations/pricing";
import { formatCurrency } from "@/lib/utils";

type DemoTab = "billing" | "scanner" | "analytics" | "utility";

const SAMPLE_ITEMS = [
  {
    id: "cola",
    name: "Coca-Cola 1L",
    barcode: "4791029001234",
    unitPrice: 350,
    costPrice: 260,
    discountPercent: 10,
  },
  {
    id: "coffee",
    name: "Ceylon Gold Roast 250g",
    barcode: "4791029005678",
    unitPrice: 1200,
    costPrice: 880,
    discountPercent: 5,
  },
  {
    id: "milk",
    name: "Fresh Milk 1L Pack",
    barcode: "4791029009012",
    unitPrice: 480,
    costPrice: 390,
    discountPercent: 0,
  },
];

const BARCODE_FORMATS = ["EAN-13", "UPC-A", "Code 128", "QR Code"] as const;

export function LandingView() {
  const t = useTranslations("landing");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<DemoTab>("billing");
  const [selectedFormat, setSelectedFormat] = useState<string>("EAN-13");
  const [demoQty, setDemoQty] = useState<Record<string, number>>({
    cola: 2,
    coffee: 1,
    milk: 1,
  });

  const adjustDemoQty = (id: string, delta: number) => {
    setDemoQty((prev) => ({
      ...prev,
      [id]: Math.max(0, Math.min(20, (prev[id] ?? 0) + delta)),
    }));
  };

  const demoSummary = calculateBillSummary(
    SAMPLE_ITEMS.map((item) => ({
      unitPrice: item.unitPrice,
      costPrice: item.costPrice,
      discountPercent: item.discountPercent,
      quantity: demoQty[item.id] ?? 0,
    }))
  );

  const demoTabs: { id: DemoTab; label: string; icon: typeof ScanBarcode }[] = [
    { id: "billing", label: "Smart Billing", icon: Receipt },
    { id: "scanner", label: "Mobile Scanner", icon: ScanBarcode },
    { id: "analytics", label: "Live Profit", icon: BarChart3 },
    { id: "utility", label: "Utility Bills", icon: Zap },
  ];

  const bentoFeatures = [
    {
      icon: ScanBarcode,
      title: t("feature1Title"),
      desc: t("feature1Desc"),
      tag: "Camera + USB HID",
      span: "lg:col-span-7",
      gradient: "from-indigo-500/20 via-slate-900/80 to-slate-900/90",
    },
    {
      icon: Receipt,
      title: t("feature2Title"),
      desc: t("feature2Desc"),
      tag: "ACID Checkout",
      span: "lg:col-span-5",
      gradient: "from-cyan-500/20 via-slate-900/80 to-slate-900/90",
    },
    {
      icon: BarChart3,
      title: t("feature3Title"),
      desc: t("feature3Desc"),
      tag: "Real DB Queries",
      span: "lg:col-span-5",
      gradient: "from-emerald-500/20 via-slate-900/80 to-slate-900/90",
    },
    {
      icon: Globe,
      title: t("feature4Title"),
      desc: t("feature4Desc"),
      tag: "EN • සිංහල • தமிழ்",
      span: "lg:col-span-7",
      gradient: "from-violet-500/20 via-slate-900/80 to-slate-900/90",
    },
  ];

  return (
    <div className="min-h-screen bg-[#060810] text-slate-50">
      {/* Apple-Style Translucent Sticky Navbar */}
      <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-[#060810]/80 backdrop-blur-2xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="shrink-0">
            <LuminoLogo />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-7 text-xs font-medium text-slate-300 md:flex">
            <a href="#interactive-demo" className="transition-colors hover:text-white">
              Live Demo
            </a>
            <a href="#mobile-pos" className="transition-colors hover:text-white">
              Mobile POS
            </a>
            <a href="#features" className="transition-colors hover:text-white">
              Capabilities
            </a>
            <a href="#retail-types" className="transition-colors hover:text-white">
              Industries
            </a>
          </nav>

          {/* Desktop Actions */}
          <div className="hidden items-center gap-2.5 md:flex">
            <LanguageSwitcher compact />
            <Button variant="ghost" size="sm" className="rounded-full" asChild>
              <Link href="/login">{t("login")}</Link>
            </Button>
            <Button size="sm" className="rounded-full px-4" asChild>
              <Link href="/register">
                {t("getStarted")}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>

          {/* Mobile Interactive Menu Toggle */}
          <div className="flex items-center gap-2 md:hidden">
            <Button size="sm" className="h-9 rounded-full px-3.5 text-xs" asChild>
              <Link href="/register">Start</Link>
            </Button>
            <button
              type="button"
              aria-label="Toggle Menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-slate-200 transition-colors active:scale-95"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Interactive Mobile Dropdown Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="overflow-hidden border-t border-white/[0.08] bg-[#080b16]/95 backdrop-blur-2xl md:hidden"
            >
              <div className="space-y-4 px-4 py-5">
                <div className="grid gap-1">
                  {[
                    { href: "#interactive-demo", label: "Interactive POS Demo" },
                    { href: "#mobile-pos", label: "Mobile Barcode Scanning" },
                    { href: "#features", label: "Platform Capabilities" },
                    { href: "#retail-types", label: "Built for Retail" },
                  ].map((item) => (
                    <a
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex min-h-[44px] items-center justify-between rounded-xl px-3 text-sm font-medium text-slate-200 active:bg-white/[0.06]"
                    >
                      <span>{item.label}</span>
                      <ArrowRight className="h-4 w-4 text-slate-500" />
                    </a>
                  ))}
                </div>

                <div className="border-t border-white/[0.08] pt-4">
                  <p className="mb-2 text-xs text-slate-400">Language</p>
                  <LanguageSwitcher className="w-full justify-between" />
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <Button
                    variant="outline"
                    className="h-11 rounded-full border-white/15"
                    asChild
                  >
                    <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                      {t("login")}
                    </Link>
                  </Button>
                  <Button className="h-11 rounded-full" asChild>
                    <Link href="/register" onClick={() => setMobileMenuOpen(false)}>
                      {t("getStarted")}
                    </Link>
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main>
        {/* Apple Keynote Centered Hero with Studio POS Product Photography */}
        <section className="relative overflow-hidden px-4 pb-16 pt-12 sm:px-6 sm:pt-20 lg:px-8 lg:pt-24">
          {/* Subtle Ambient Luminescence */}
          <div className="pointer-events-none absolute left-1/2 top-0 h-[420px] w-[780px] -translate-x-1/2 rounded-full bg-gradient-to-b from-indigo-500/20 via-cyan-500/10 to-transparent blur-3xl" />

          <div className="relative mx-auto max-w-5xl text-center">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="flex flex-col items-center"
            >
              <Badge
                variant="info"
                className="mb-5 gap-1.5 rounded-full border-cyan-400/25 bg-cyan-500/10 px-4 py-1.5 text-xs font-medium text-cyan-200"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {t("badge")}
              </Badge>

              <h1 className="max-w-4xl text-3xl font-semibold tracking-[-0.03em] text-white sm:text-5xl lg:text-[64px] lg:leading-[1.06]">
                <span className="lumino-gradient-text">{t("heroTitle")}</span>
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                {t("heroSubtitle")}
              </p>

              <div className="mt-8 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
                <Button
                  size="lg"
                  className="h-12 w-full rounded-full px-8 text-sm font-semibold sm:w-auto"
                  asChild
                >
                  <Link href="/register">
                    {t("getStarted")}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="h-12 w-full rounded-full border-white/15 bg-white/[0.04] px-8 text-sm hover:bg-white/[0.09] sm:w-auto"
                  asChild
                >
                  <Link href="/login">{t("login")}</Link>
                </Button>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  EAN-13 / UPC / Code 128 / QR
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-cyan-400" />
                  Multi-Tenant Supabase RLS
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Globe className="h-4 w-4 text-indigo-400" />
                  English • සිංහල • தமிழ்
                </span>
              </div>
            </motion.div>

            {/* Studio POS Hardware & Software Product Image Frame */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.12 }}
              className="mt-12 sm:mt-16"
            >
              <div className="group relative overflow-hidden rounded-[28px] border border-white/[0.12] bg-slate-950/90 p-2 shadow-[0_32px_90px_-25px_rgba(79,70,229,0.45)] sm:p-3">
                <div className="relative overflow-hidden rounded-[22px] bg-slate-950">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/lumino-pos-hero.jpg"
                    alt="LUMINO POS countertop touchscreen terminal with contactless card reader and mobile barcode scanner"
                    className="aspect-[16/10] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.015] sm:aspect-[16/9]"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060810]/85 via-transparent to-transparent" />

                  {/* Interactive Bottom Glass Spec Strip */}
                  <div className="absolute bottom-3 left-3 right-3 grid grid-cols-3 gap-2 sm:bottom-5 sm:left-5 sm:right-5 sm:gap-3">
                    <div className="rounded-2xl border border-white/15 bg-slate-950/75 px-3 py-2.5 text-left backdrop-blur-xl sm:px-4 sm:py-3">
                      <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                        Checkout Engine
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-white sm:text-sm">
                        Server ACID RPC
                      </p>
                    </div>
                    <div className="rounded-2xl border border-white/15 bg-slate-950/75 px-3 py-2.5 text-left backdrop-blur-xl sm:px-4 sm:py-3">
                      <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                        Barcode Support
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-cyan-300 sm:text-sm">
                        Camera &amp; USB
                      </p>
                    </div>
                    <div className="rounded-2xl border border-white/15 bg-slate-950/75 px-3 py-2.5 text-left backdrop-blur-xl sm:px-4 sm:py-3">
                      <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                        Languages
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-indigo-300 sm:text-sm">
                        EN / සිං / தமி
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Interactive POS Experience Section (Touch-Friendly & Responsive) */}
        <section
          id="interactive-demo"
          className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
        >
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-400">
              Interactive Preview
            </p>
            <h2 className="mt-2.5 text-2xl font-semibold tracking-tight text-white sm:text-4xl">
              Designed to feel effortless at peak checkout hours.
            </h2>
            <p className="mt-3 text-sm text-slate-400 sm:text-base">
              Tap through the live modules below to experience how LUMINO POS handles
              discounts, mobile scanning, and profit visibility.
            </p>
          </div>

          {/* Apple-Style Segmented Control (Scrollable on Mobile) */}
          <div className="mt-8 flex justify-start overflow-x-auto pb-2 sm:justify-center">
            <div className="inline-flex items-center gap-1 rounded-full border border-white/[0.1] bg-white/[0.03] p-1.5 backdrop-blur-xl">
              {demoTabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative flex min-h-[40px] shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-all cursor-pointer sm:text-sm ${
                      active
                        ? "bg-white text-slate-950 shadow-md"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Tab Viewport */}
          <div className="mt-6 overflow-hidden rounded-3xl border border-white/[0.1] bg-gradient-to-b from-slate-900/90 to-slate-950/95 p-5 sm:p-8">
            <AnimatePresence mode="wait">
              {activeTab === "billing" && (
                <motion.div
                  key="billing"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.22 }}
                  className="grid gap-6 lg:grid-cols-12"
                >
                  <div className="space-y-3 lg:col-span-7">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-semibold text-white">
                        Try Live Discount &amp; Bill Calculation
                      </h3>
                      <Badge variant="info">Interactive</Badge>
                    </div>
                    <p className="text-xs text-slate-400">
                      Adjust quantities below — discounts and gross margin update in real
                      time using exact integer-cent math.
                    </p>

                    <div className="space-y-2.5 pt-1">
                      {SAMPLE_ITEMS.map((item) => {
                        const qty = demoQty[item.id] ?? 0;
                        const line = calculateLineTotals({
                          unitPrice: item.unitPrice,
                          costPrice: item.costPrice,
                          discountPercent: item.discountPercent,
                          quantity: qty,
                        });

                        return (
                          <div
                            key={item.id}
                            className="flex flex-col justify-between gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 sm:flex-row sm:items-center"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="font-medium text-white">{item.name}</p>
                                {item.discountPercent > 0 && (
                                  <Badge variant="success">
                                    -{item.discountPercent}%
                                  </Badge>
                                )}
                              </div>
                              <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                                {item.barcode}
                              </p>
                              <p className="mt-1 text-xs text-slate-300">
                                {formatCurrency(line.finalUnitPrice, "Rs.")}{" "}
                                {item.discountPercent > 0 && (
                                  <span className="text-slate-500 line-through">
                                    {formatCurrency(item.unitPrice, "Rs.")}
                                  </span>
                                )}
                              </p>
                            </div>

                            <div className="flex items-center justify-between gap-4 sm:justify-end">
                              <div className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-slate-950 p-1">
                                <button
                                  type="button"
                                  aria-label={`Decrease ${item.name}`}
                                  onClick={() => adjustDemoQty(item.id, -1)}
                                  className="flex h-9 w-9 items-center justify-center rounded-full text-slate-300 transition-colors hover:bg-slate-800 active:scale-95 cursor-pointer"
                                >
                                  <Minus className="h-4 w-4" />
                                </button>
                                <span className="w-7 text-center text-sm font-semibold text-white">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Increase ${item.name}`}
                                  onClick={() => adjustDemoQty(item.id, 1)}
                                  className="flex h-9 w-9 items-center justify-center rounded-full text-slate-300 transition-colors hover:bg-slate-800 active:scale-95 cursor-pointer"
                                >
                                  <Plus className="h-4 w-4" />
                                </button>
                              </div>
                              <span className="min-w-[88px] text-right text-sm font-bold text-cyan-300">
                                {formatCurrency(line.lineTotal, "Rs.")}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Live Receipt Summary Card */}
                  <div className="flex flex-col justify-between rounded-2xl border border-indigo-400/20 bg-slate-950/90 p-5 lg:col-span-5">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                        Live Bill Summary
                      </p>
                      <div className="mt-5 space-y-3 text-sm">
                        <div className="flex justify-between text-slate-400">
                          <span>Items in Bill</span>
                          <span className="font-medium text-white">
                            {demoSummary.totalItemsCount}
                          </span>
                        </div>
                        <div className="flex justify-between text-slate-400">
                          <span>Subtotal</span>
                          <span>{formatCurrency(demoSummary.subtotal, "Rs.")}</span>
                        </div>
                        <div className="flex justify-between text-emerald-400">
                          <span>Auto Discount Savings</span>
                          <span>
                            -{formatCurrency(demoSummary.discountTotal, "Rs.")}
                          </span>
                        </div>
                        <div className="flex justify-between border-t border-white/10 pt-3 text-lg font-bold text-white">
                          <span>Final Payable</span>
                          <span className="text-cyan-300">
                            {formatCurrency(demoSummary.totalAmount, "Rs.")}
                          </span>
                        </div>
                        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                          Estimated Gross Profit on this bill:{" "}
                          <strong className="font-semibold text-white">
                            {formatCurrency(demoSummary.estimatedGrossProfit, "Rs.")}
                          </strong>
                        </div>
                      </div>
                    </div>

                    <Button className="mt-6 h-11 w-full rounded-full" asChild>
                      <Link href="/register">
                        Launch Real POS Terminal
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  </div>
                </motion.div>
              )}

              {activeTab === "scanner" && (
                <motion.div
                  key="scanner"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.22 }}
                  className="grid items-center gap-8 lg:grid-cols-12"
                >
                  <div className="overflow-hidden rounded-2xl border border-white/10 lg:col-span-6">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/lumino-mobile-scan.jpg"
                      alt="Smartphone scanning a retail product barcode with LUMINO POS"
                      className="aspect-[4/3] w-full object-cover"
                    />
                  </div>
                  <div className="space-y-4 lg:col-span-6">
                    <Badge variant="info">Zero Extra Hardware Required</Badge>
                    <h3 className="text-xl font-semibold text-white sm:text-2xl">
                      Turn any smartphone into a high-speed barcode scanner.
                    </h3>
                    <p className="text-sm leading-relaxed text-slate-300">
                      Scan products directly into your catalog or active POS bill using
                      your rear smartphone camera, laptop webcam, or external USB/Bluetooth
                      scanner. Repeated scans automatically increment item quantity.
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {BARCODE_FORMATS.map((fmt) => (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() => setSelectedFormat(fmt)}
                          className={`min-h-[38px] rounded-full px-3.5 text-xs font-medium transition-all cursor-pointer ${
                            selectedFormat === fmt
                              ? "bg-cyan-400 text-slate-950"
                              : "border border-white/15 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]"
                          }`}
                        >
                          {fmt}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-slate-400">
                      Selected format:{" "}
                      <span className="font-semibold text-cyan-300">{selectedFormat}</span>{" "}
                      — also supports printable PNG barcode labels via built-in{" "}
                      <code className="text-slate-200">bwip-js</code> generator.
                    </p>
                  </div>
                </motion.div>
              )}

              {activeTab === "analytics" && (
                <motion.div
                  key="analytics"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.22 }}
                  className="grid gap-5 md:grid-cols-3"
                >
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                    <p className="text-xs text-slate-400">True Separation</p>
                    <h4 className="mt-1 text-lg font-semibold text-white">
                      Revenue ≠ Profit
                    </h4>
                    <p className="mt-2 text-xs leading-relaxed text-slate-300">
                      Every completed sale stores a historical cost-price snapshot so
                      Estimated Gross Profit stays accurate even when supplier costs change.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                    <p className="text-xs text-slate-400">Flexible Timeframes</p>
                    <h4 className="mt-1 text-lg font-semibold text-cyan-300">
                      7 Instant Date Filters
                    </h4>
                    <p className="mt-2 text-xs leading-relaxed text-slate-300">
                      Switch between Today, Yesterday, Last 7 Days, Last 30 Days, This
                      Month, Previous Month, or any Custom Date Range.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                    <p className="text-xs text-slate-400">Actionable Exports</p>
                    <h4 className="mt-1 text-lg font-semibold text-emerald-300">
                      One-Click CSV Reports
                    </h4>
                    <p className="mt-2 text-xs leading-relaxed text-slate-300">
                      Download verified Sales Summaries, Inventory Valuation sheets, and
                      Utility Bill Payment ledgers anytime.
                    </p>
                  </div>
                </motion.div>
              )}

              {activeTab === "utility" && (
                <motion.div
                  key="utility"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.22 }}
                  className="grid items-center gap-6 lg:grid-cols-12"
                >
                  <div className="space-y-3 lg:col-span-7">
                    <Badge variant="warning">Internal Authorization Workflow</Badge>
                    <h3 className="text-xl font-semibold text-white">
                      Electricity &amp; Utility Bill Recording with Authorized Receipts
                    </h3>
                    <p className="text-sm leading-relaxed text-slate-300">
                      Record customer electricity bills with account references, move
                      payments cleanly through Pending → Paid → Authorized, and print
                      transparent store-authorized receipts with full audit trails.
                    </p>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5 lg:col-span-5">
                    {["1. Record", "2. Verify", "3. Authorize"].map((step, i) => (
                      <div
                        key={step}
                        className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-center"
                      >
                        <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-full bg-indigo-500/20 text-xs font-bold text-cyan-300">
                          {i + 1}
                        </div>
                        <p className="mt-2 text-xs font-medium text-white">{step}</p>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        {/* Mobile-First Showcase Section */}
        <section
          id="mobile-pos"
          className="border-y border-white/[0.06] bg-white/[0.015] py-16 lg:py-24"
        >
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            <div className="space-y-5 lg:col-span-6">
              <Badge variant="default" className="rounded-full px-3.5 py-1">
                <Smartphone className="mr-1.5 h-3.5 w-3.5" />
                Mobile-First Retail Experience
              </Badge>
              <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-4xl">
                Every workflow works seamlessly on your phone.
              </h2>
              <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
                Walk the aisles to register new stock, scan barcodes straight from your
                phone camera, adjust inventory, or complete customer bills with thumb-friendly
                bottom navigation and zero horizontal scrolling.
              </p>
              <div className="grid gap-3 pt-2 sm:grid-cols-2">
                {[
                  "Touch-friendly 44px+ POS controls",
                  "Rear-camera priority ZXing scanning",
                  "Instant thumb bottom navigation bar",
                  "Print-ready mobile receipts & labels",
                ].map((point) => (
                  <div
                    key={point}
                    className="flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-3 text-xs font-medium text-slate-200"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-cyan-400" />
                    <span>{point}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-[28px] border border-white/[0.12] bg-slate-950 p-2 shadow-2xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/lumino-mobile-scan.jpg"
                  alt="Mobile barcode scanning on smartphone with LUMINO POS"
                  className="aspect-[16/11] w-full rounded-[22px] object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Apple-Style Bento Grid Features */}
        <section
          id="features"
          className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
        >
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
              Core Capabilities
            </p>
            <h2 className="mt-2.5 text-2xl font-semibold tracking-tight text-white sm:text-4xl">
              Everything your store needs. Nothing that slows you down.
            </h2>
          </div>

          <div className="mt-10 grid gap-5 lg:grid-cols-12">
            {bentoFeatures.map((item) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  whileHover={{ y: -4 }}
                  whileTap={{ scale: 0.99 }}
                  transition={{ type: "spring", stiffness: 320, damping: 24 }}
                  className={`rounded-3xl border border-white/[0.1] bg-gradient-to-br ${item.gradient} p-6 sm:p-8 ${item.span}`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.06] text-cyan-300">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-[11px] font-medium text-slate-300">
                      {item.tag}
                    </span>
                  </div>
                  <h3 className="mt-6 text-lg font-semibold text-white sm:text-xl">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    {item.desc}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Retail Industries Strip */}
        <section
          id="retail-types"
          className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8"
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Store, title: "Supermarkets", desc: "Fast barcode scanning & multi-category checkout." },
              { icon: Layers, title: "Grocery Shops", desc: "Live low-stock alerts & instant restock logging." },
              { icon: ShieldCheck, title: "Pharmacies", desc: "Exact unit pricing, audit trails & clean receipts." },
              { icon: CreditCard, title: "Retail & Boutiques", desc: "Percentage discounts & custom payment methods." },
            ].map((ind) => {
              const Icon = ind.icon;
              return (
                <div
                  key={ind.title}
                  className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5 transition-colors hover:border-white/[0.16]"
                >
                  <Icon className="h-5 w-5 text-indigo-400" />
                  <h3 className="mt-3 text-sm font-semibold text-white">{ind.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    {ind.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
