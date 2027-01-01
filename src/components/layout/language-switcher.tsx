"use client";

import { useTransition } from "react";
import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { Globe } from "lucide-react";
import { LOCALE_LABELS, SUPPORTED_LOCALES } from "@/lib/i18n/config";
import { setUserLocaleAction } from "@/features/authentication/actions";
import type { Locale } from "@/types/database";
import { cn } from "@/lib/utils";

interface LanguageSwitcherProps {
  compact?: boolean;
  className?: string;
  onSelect?: (locale: Locale) => void;
}

export function LanguageSwitcher({
  compact = false,
  className,
  onSelect,
}: LanguageSwitcherProps) {
  const currentLocale = useLocale() as Locale;
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleChange = (locale: Locale) => {
    onSelect?.(locale);
    startTransition(async () => {
      await setUserLocaleAction(locale);
      router.refresh();
    });
  };

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 rounded-xl border border-slate-700/70 bg-slate-900/70 p-1",
        isPending && "opacity-70",
        className
      )}
      role="group"
      aria-label="Language Selector"
    >
      {!compact && <Globe className="ml-1.5 mr-1 h-3.5 w-3.5 text-slate-400" />}
      {SUPPORTED_LOCALES.map((loc) => {
        const active = currentLocale === loc;
        return (
          <button
            key={loc}
            type="button"
            disabled={isPending}
            onClick={() => handleChange(loc)}
            className={cn(
              "rounded-lg px-2.5 py-1 text-xs font-medium transition-all cursor-pointer",
              active
                ? "bg-indigo-500 text-white shadow-sm shadow-indigo-500/30"
                : "text-slate-300 hover:bg-slate-800 hover:text-white"
            )}
          >
            {LOCALE_LABELS[loc].native}
          </button>
        );
      })}
    </div>
  );
}
