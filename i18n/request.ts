import { getRequestConfig } from "next-intl/server";
import { APP_LOCALE } from "@/lib/i18n/config";

// Single locale without i18n routing: es-CO only in v1 (REQ-036)
export default getRequestConfig(async () => ({
  locale: APP_LOCALE,
  messages: (await import(`../messages/${APP_LOCALE}.json`)).default,
}));
