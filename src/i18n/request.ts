import * as rootParams from "next/root-params";
import { getRequestConfig } from "next-intl/server";
import type { Locale } from "./locales";

/** The page's language: Chinese pages sit under [locale], whose one value is zh; English ones have no such segment. */
async function pageLocale(): Promise<Locale> {
  return (await rootParams.locale()) === "zh" ? "zh-CN" : "en";
}

export default getRequestConfig(async ({ locale: overrideLocale }) => {
  const locale = overrideLocale ?? (await pageLocale());
  const messages =
    locale === "zh-CN" ? (await import("./messages/zh-CN.json")).default : (await import("./messages/en.json")).default;

  return { locale, messages, timeZone: "UTC" };
});
