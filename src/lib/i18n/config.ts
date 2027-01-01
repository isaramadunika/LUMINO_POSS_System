import type { Locale } from "@/types/database";

export const SUPPORTED_LOCALES: Locale[] = ["en", "si", "ta"];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "NEXT_LOCALE";

export const LOCALE_LABELS: Record<Locale, { label: string; native: string }> = {
  en: { label: "English", native: "English" },
  si: { label: "Sinhala", native: "සිංහල" },
  ta: { label: "Tamil", native: "தமிழ்" },
};

export function normalizeLocale(input?: string | null): Locale {
  if (input === "si" || input === "ta" || input === "en") {
    return input;
  }
  return DEFAULT_LOCALE;
}
