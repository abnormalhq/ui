import type { Locale } from "./locales";

const unlocalizedRoots = ["/r", "/source", "/md", "/api", "/trpc", "/_next", "/fonts"];

function isUnlocalizedPath(pathname: string) {
  return unlocalizedRoots.some((root) => pathname === root || pathname.startsWith(`${root}/`));
}

function localePath(locale: Locale, pathname: string) {
  if (!pathname.startsWith("/") || isUnlocalizedPath(pathname)) return pathname;
  const unprefixed = pathname === "/zh" ? "/" : pathname.startsWith("/zh/") ? pathname.slice(3) : pathname;
  if (locale === "en") return unprefixed;
  return unprefixed === "/" ? "/zh" : `/zh${unprefixed}`;
}

export function localeHref(locale: Locale, href: string) {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  return href.replace(/^[^?#]+/, (pathname) => localePath(locale, pathname));
}

export function localeSwitchHref(locale: Locale, pathname: string, search: string, hash: string) {
  return `${localePath(locale, pathname)}${search}${hash}`;
}
