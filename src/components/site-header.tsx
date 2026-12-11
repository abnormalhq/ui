"use client";

import { MenuIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { BrandMark, BrandName } from "@/components/ui/brand-mark";
import { Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { TextLink } from "@/components/ui/text-link";
import { ThemePicker, type ThemePreference } from "@/components/ui/theme-picker";
import { useThemePreference } from "@/components/ui/use-theme-preference";
import { LanguageSwitch } from "~/components/language-switch";
import type { Locale } from "~/i18n/locales";
import { localeHref } from "~/i18n/locale-path";
import { OPEN_NAVIGATION_EVENT, SiteNav, type NavGroup } from "~/components/site-nav";
import { IconButton } from "@/components/ui/icon-button";

/** The registry's ThemePicker over the preference the registry's ThemeScript keeps. */
function SiteThemePicker() {
  const t = useTranslations("SiteHeader");
  const [value, setValue] = useThemePreference();
  const labels: Record<ThemePreference, string> = {
    system: t("themeSystem"),
    light: t("themeLight"),
    dark: t("themeDark"),
  };
  return (
    <ThemePicker
      value={value}
      onValueChange={setValue}
      labels={labels}
      defaultMark={t("themeDefault")}
      label={t("themeLabel", { theme: labels[value ?? "system"] })}
    />
  );
}

function MobileNav({ groups, locale }: { groups: NavGroup[]; locale: Locale }) {
  const t = useTranslations("SiteHeader");
  const [open, setOpen] = useState(false);
  // Opened by the search shortcut on a narrow window, where the sidebar's search box is hidden: focus goes to the search.
  const [fromShortcut, setFromShortcut] = useState(false);

  useEffect(() => {
    const openForSearch = () => {
      setFromShortcut(true);
      setOpen(true);
      // Already open, the sheet applies no initial focus again: focus its search box directly. Closed, there is no box
      // yet, and initialFocus below does it once the sheet opens.
      document.querySelector<HTMLElement>("#site-navigation input[type='search']")?.focus();
    };
    window.addEventListener(OPEN_NAVIGATION_EVENT, openForSearch);
    return () => window.removeEventListener(OPEN_NAVIGATION_EVENT, openForSearch);
  }, []);

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setFromShortcut(false);
      }}
    >
      <SheetTrigger
        render={
          <IconButton
            variant="ghost"
            size="icon"
            className="pointer-coarse:size-11 lg:hidden"
            label={t("openNavigation")}
          />
        }
      >
        <MenuIcon />
      </SheetTrigger>
      <SheetContent
        id="site-navigation"
        side="left"
        closeLabel={t("closeNavigation")}
        aria-describedby={undefined}
        // Opened by the search shortcut, the menu starts in its search box; opened by its button, on the panel.
        initialFocus={
          fromShortcut ? () => document.querySelector<HTMLElement>("#site-navigation input[type='search']") : "content"
        }
      >
        <SheetHeader>
          <SheetTitle>Abnormal UI</SheetTitle>
        </SheetHeader>
        <SheetBody className="overflow-hidden">
          <SiteNav
            groups={groups}
            locale={locale}
            onNavigate={() => {
              // A close from here does not go through onOpenChange, so the shortcut's flag is cleared here too.
              setOpen(false);
              setFromShortcut(false);
            }}
          />
        </SheetBody>
      </SheetContent>
    </Sheet>
  );
}

export function SiteHeader({ groups, locale }: { groups: NavGroup[]; locale: Locale }) {
  const t = useTranslations("SiteHeader");
  return (
    // abnormal-allow: above the demos' own sticky page headers (z-header) as they scroll under it.
    <header className="sticky top-0 z-40 border-b border-border bg-background">
      <div className="flex h-14 items-center gap-2 px-4 max-[26rem]:gap-1 max-[26rem]:px-2 md:px-6">
        <MobileNav groups={groups} locale={locale} />
        <Link href={localeHref(locale, "/")} className="flex items-center gap-2.5">
          <BrandMark className="size-6" />
          <BrandName className="text-lg" />
          <span className="sr-only">{t("overview")}</span>
        </Link>
        <div className="ml-auto flex items-center gap-3 max-[26rem]:gap-1">
          <TextLink href="/r/registry.json" className="text-sm max-[37.4375rem]:hidden">
            registry.json
          </TextLink>
          <LanguageSwitch locale={locale} />
          <SiteThemePicker />
        </div>
      </div>
    </header>
  );
}
