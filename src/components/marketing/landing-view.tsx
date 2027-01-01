"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Globe,
  Receipt,
  ScanBarcode,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { LuminoLogo } from "@/components/layout/lumino-logo";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const Hero3DCanvas = dynamic(
  () => import("@/components/marketing/hero-3d").then((m) => m.Hero3DCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[320px] w-full items-center justify-center sm:h-[380px] lg:h-[420px]">
        <div className="h-44 w-44 animate-pulse rounded-full bg-indigo-500/20 blur-2xl" />
      </div>
    ),
  }
);

export function LandingView() {
  const t = useTranslations("landing");

  const features = [
    {
      icon: ScanBarcode,
      title: t("feature1Title"),
      desc: t("feature1Desc"),
      color: "from-indigo-500/25 to-violet-500/10 text-indigo-300",
    },
    {
      icon: Receipt,
      title: t("feature2Title"),
      desc: t("feature2Desc"),
      color: "from-cyan-500/25 to-sky-500/10 text-cyan-300",
    },
    {
      icon: BarChart3,
      title: t("feature3Title"),
      desc: t("feature3Desc"),
      color: "from-emerald-500/25 to-teal-500/10 text-emerald-300",
    },
    {
      icon: Globe,
      title: t("feature4Title"),
      desc: t("feature4Desc"),
      color: "from-fuchsia-500/25 to-indigo-500/10 text-fuchsia-300",
    },
  ];

  return (
    <div className="lumino-bg-mesh min-h-screen">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-800/70 bg-[#070913]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <LuminoLogo />
          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageSwitcher compact className="hidden sm:inline-flex" />
            <Button variant="ghost" size="sm" asChild>
              <Link href="/login">{t("login")}</Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/register">
                {t("getStarted")}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-6 sm:pt-16 lg:px-8">
        <div className="mb-4 flex justify-center sm:hidden">
          <LanguageSwitcher compact />
        </div>

        <div className="grid items-center gap-10 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="space-y-6 lg:col-span-7"
          >
            <Badge variant="info" className="gap-1.5 px-3 py-1 text-xs">
              <Sparkles className="h-3.5 w-3.5" />
              {t("badge")}
            </Badge>

            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
              <span className="lumino-gradient-text">{t("heroTitle")}</span>
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              {t("heroSubtitle")}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button size="lg" asChild>
                <Link href="/register">
                  {t("getStarted")}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/login">{t("login")}</Link>
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                EAN-13 / UPC / Code 128 / QR
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-cyan-400" />
                Multi-Tenant Supabase RLS
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Zap className="h-4 w-4 text-indigo-400" />
                English • සිංහල • தமிழ்
              </span>
            </div>
          </motion.div>

          {/* Selective 3D Visual + Glass Preview Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-5"
          >
            <div className="glass-panel relative overflow-hidden rounded-3xl p-4 sm:p-5">
              <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-indigo-500/20 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-16 -left-16 h-48 w-48 rounded-full bg-cyan-500/20 blur-3xl" />

              <Hero3DCanvas />

              {/* Live POS Architecture Preview Strip */}
              <div className="mt-2 grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-slate-700/60 bg-slate-900/75 p-3">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400">
                    Barcode Engine
                  </p>
                  <p className="mt-1 text-sm font-semibold text-white">ZXing + bwip</p>
                </div>
                <div className="rounded-xl border border-slate-700/60 bg-slate-900/75 p-3">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400">
                    Checkout
                  </p>
                  <p className="mt-1 text-sm font-semibold text-cyan-300">ACID RPC</p>
                </div>
                <div className="rounded-xl border border-slate-700/60 bg-slate-900/75 p-3">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400">
                    Languages
                  </p>
                  <p className="mt-1 text-sm font-semibold text-indigo-300">EN / SI / TA</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Core Capabilities Grid */}
        <section className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="glass-panel group rounded-2xl p-6 transition-transform duration-200 hover:-translate-y-1"
              >
                <div
                  className={`mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${f.color}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold text-white">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{f.desc}</p>
              </div>
            );
          })}
        </section>
      </main>

      <footer className="border-t border-slate-800/70 py-8 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} LUMINO POS v1.0 — Smart Retail Cloud Platform
      </footer>
    </div>
  );
}
