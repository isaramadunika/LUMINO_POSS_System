"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  Boxes,
  FileSpreadsheet,
  FolderKanban,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ScanBarcode,
  Settings,
  X,
  Zap,
} from "lucide-react";
import { LuminoLogo } from "@/components/layout/lumino-logo";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/features/authentication/actions";
import type { StoreContext } from "@/types/database";
import { cn } from "@/lib/utils";

interface DashboardShellProps {
  storeContext: StoreContext;
  children: React.ReactNode;
}

export function DashboardShell({ storeContext, children }: DashboardShellProps) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { href: "/dashboard", label: t("dashboard"), icon: LayoutDashboard },
    { href: "/pos", label: t("pos"), icon: ScanBarcode, highlight: true },
    { href: "/products", label: t("products"), icon: Package },
    { href: "/categories", label: t("categories"), icon: FolderKanban },
    { href: "/inventory", label: t("inventory"), icon: Boxes },
    { href: "/sales", label: t("sales"), icon: History },
    { href: "/utility-payments", label: t("utilityPayments"), icon: Zap },
    { href: "/analytics", label: t("analytics"), icon: BarChart3 },
    { href: "/reports", label: t("reports"), icon: FileSpreadsheet },
    { href: "/settings", label: t("settings"), icon: Settings },
  ];

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active =
          pathname === item.href ||
          (item.href !== "/dashboard" && pathname.startsWith(item.href));

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all active:scale-[0.98]",
              active
                ? "bg-gradient-to-r from-indigo-500/25 to-cyan-500/15 text-white ring-1 ring-inset ring-indigo-400/35"
                : item.highlight
                  ? "text-cyan-300 hover:bg-cyan-500/10 hover:text-cyan-200"
                  : "text-slate-400 hover:bg-slate-800/70 hover:text-slate-100"
            )}
          >
            <Icon className={cn("h-4 w-4 shrink-0", active && "text-cyan-300")} />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="lumino-bg-mesh flex min-h-screen">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden w-64 shrink-0 flex-col border-r border-slate-800/80 bg-[#080c18]/90 backdrop-blur-xl lg:flex">
        <div className="flex h-16 items-center border-b border-slate-800/80 px-5">
          <Link href="/dashboard">
            <LuminoLogo />
          </Link>
        </div>

        {/* Store Badge */}
        <div className="mx-3 mt-4 rounded-xl border border-slate-800 bg-slate-900/70 p-3">
          <div className="flex items-center gap-2.5">
            {storeContext.store.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={storeContext.store.logo_url}
                alt={storeContext.store.name}
                className="h-9 w-9 rounded-lg object-cover ring-1 ring-slate-700"
              />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-500/20 text-sm font-bold text-indigo-300">
                {storeContext.store.name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                {storeContext.store.name}
              </p>
              <p className="truncate text-xs text-slate-400">
                {storeContext.user.full_name}
              </p>
            </div>
          </div>
        </div>

        {renderNavLinks()}

        <div className="border-t border-slate-800/80 p-3">
          <form action={logoutAction}>
            <Button
              type="submit"
              variant="ghost"
              className="w-full justify-start text-slate-400 hover:text-rose-300"
            >
              <LogOut className="h-4 w-4" />
              {t("logout")}
            </Button>
          </form>
        </div>
      </aside>

      {/* Smooth Animated Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="no-print fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-slate-800 bg-[#080c18]"
            >
              <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4">
                <LuminoLogo />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>
              {renderNavLinks(() => setMobileOpen(false))}
              <div className="border-t border-slate-800 p-3">
                <form action={logoutAction}>
                  <Button
                    type="submit"
                    variant="ghost"
                    className="min-h-[44px] w-full justify-start text-slate-400 hover:text-rose-300"
                  >
                    <LogOut className="h-4 w-4" />
                    {t("logout")}
                  </Button>
                </form>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-800/80 bg-[#070913]/85 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="h-10 w-10 rounded-full lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div className="lg:hidden">
              <LuminoLogo compact />
            </div>
            <div className="hidden lg:block">
              <p className="text-sm font-semibold text-white">
                {storeContext.store.name}
              </p>
              <p className="text-xs text-slate-400">
                {storeContext.store.address || storeContext.user.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageSwitcher compact />
            <Button size="sm" asChild className="hidden rounded-full sm:inline-flex">
              <Link href="/pos">
                <ScanBarcode className="h-4 w-4" />
                {t("pos")}
              </Link>
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 pb-24 sm:p-6 lg:p-8 lg:pb-8">{children}</main>

        {/* Interactive Mobile Bottom Tab Bar */}
        <nav className="no-print fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 border-t border-white/[0.08] bg-[#080c18]/95 px-1.5 py-1.5 backdrop-blur-2xl lg:hidden">
          {[
            { href: "/dashboard", icon: LayoutDashboard, label: t("dashboard") },
            { href: "/pos", icon: ScanBarcode, label: "POS" },
            { href: "/products", icon: Package, label: t("products") },
            { href: "/utility-payments", icon: Zap, label: "Utility" },
            { href: "/analytics", icon: BarChart3, label: t("analytics") },
          ].map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl py-1 text-[10px] font-medium transition-all active:scale-95",
                  active
                    ? "bg-indigo-500/15 text-cyan-300"
                    : "text-slate-400 hover:text-slate-200"
                )}
              >
                <Icon className="h-4 w-4" />
                <span className="max-w-[62px] truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
