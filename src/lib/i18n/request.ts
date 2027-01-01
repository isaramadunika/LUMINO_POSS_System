import { getRequestConfig } from "next-intl/server";
import { cookies } from "next/headers";
import { LOCALE_COOKIE, normalizeLocale } from "./config";

export default getRequestConfig(async () => {
  const cookieStore = await cookies();
  const locale = normalizeLocale(cookieStore.get(LOCALE_COOKIE)?.value);

  const messages = (await import(`@/locales/${locale}/common.json`)).default;

  return {
    locale,
    messages,
  };
});
