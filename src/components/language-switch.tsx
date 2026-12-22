"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import type { Locale } from "~/i18n/locales";
import { localeSwitchHref } from "~/i18n/locale-path";

const linkClass =
  "inline-flex min-h-8 min-w-10 items-center justify-center rounded-chip px-1.5 py-1 text-muted-foreground hover:text-foreground aria-[current=page]:font-medium aria-[current=page]:text-foreground max-[26rem]:aria-[current=page]:hidden pointer-coarse:min-h-11";

export function LanguageSwitch({ locale }: { locale: Locale }) {
  const pathname = usePathname() ?? "/";
  const t = useTranslations("SiteHeader");
  const [locationParts, setLocationParts] = useState({ search: "", hash: "" });

  useEffect(() => {
    const syncLocation = () => setLocationParts({ search: window.location.search, hash: window.location.hash });
    syncLocation();
    window.addEventListener("popstate", syncLocation);
    window.addEventListener("hashchange", syncLocation);
    return () => {
      window.removeEventListener("popstate", syncLocation);
      window.removeEventListener("hashchange", syncLocation);
    };
  }, [pathname]);

  function languageLink(target: Locale, label: string) {
    function preserveLocation(event: React.SyntheticEvent<HTMLAnchorElement>) {
      const { pathname, search, hash, origin } = window.location;
      event.currentTarget.href = new URL(localeSwitchHref(target, pathname, search, hash), origin).href;
    }

    return (
      <a
        href={localeSwitchHref(target, pathname, locationParts.search, locationParts.hash)}
        lang={target}
        hrefLang={target}
        aria-current={locale === target ? "page" : undefined}
        onClick={preserveLocation}
        onPointerDown={preserveLocation}
        onFocus={preserveLocation}
        className={linkClass}
      >
        {label}
      </a>
    );
  }

  return (
    <nav aria-label={t("languageLabel")} className="flex shrink-0 items-center gap-1 text-sm whitespace-nowrap">
      {languageLink("en", "English")}
      <span aria-hidden="true" className="text-border max-[26rem]:hidden">
        /
      </span>
      {languageLink("zh-CN", "中文")}
    </nav>
  );
}
