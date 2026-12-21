export type Locale = "en" | "zh-CN";

export function isLocale(value: string | undefined): value is Locale {
  return value === "en" || value === "zh-CN";
}
