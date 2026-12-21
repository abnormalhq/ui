"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { Kbd } from "@/components/ui/kbd";
import { SearchInput } from "@/components/ui/search-input";
import type { Locale } from "~/i18n/locales";
import { localeHref } from "~/i18n/locale-path";
import { closestItems, searchAliases } from "~/search";
import { cn } from "@/lib/utils";

export type NavGroup = { title: string; items: { name: string; title: string; description?: string }[] };

/** The event the sidebar's shortcut sends when its own search box is hidden (a narrow window): the header opens the menu. */
export const OPEN_NAVIGATION_EVENT = "abnormal-ui:open-navigation";

/** "/" or Mod+K, outside a field: the keys that focus the search, as on GitHub and most documentation sites. */
function isSearchShortcut(event: KeyboardEvent) {
  const target = event.target as HTMLElement | null;
  const editing = target?.closest("input, textarea, select, [contenteditable=''], [contenteditable='true']");
  if (event.key === "/" && !event.metaKey && !event.ctrlKey && !event.altKey) return !editing;
  return event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey;
}

function NavLink({
  href,
  label,
  locale,
  onNavigate,
}: {
  href: string;
  label: string;
  locale: Locale;
  onNavigate?: () => void;
}) {
  const localizedHref = localeHref(locale, href);
  const current = usePathname() === localizedHref;
  return (
    <Link
      href={localizedHref}
      aria-current={current ? "page" : undefined}
      onClick={onNavigate}
      className={cn(
        "flex min-h-8 items-center rounded-chip px-2 py-1 text-base transition-colors duration-150 motion-reduce:transition-none pointer-coarse:min-h-11",
        current
          ? "bg-selected font-semibold text-foreground"
          : "text-muted-foreground hover:bg-control hover:text-foreground",
      )}
    >
      {label}
    </Link>
  );
}

const shortTitle = (title: string) => title.replace(/^Abnormal /, "");

export function SiteNav({
  groups,
  locale,
  onNavigate,
  shortcut = false,
}: {
  groups: NavGroup[];
  locale: Locale;
  onNavigate?: () => void;
  /** Listen for "/" and Mod+K on the page and focus this search box: the one always-mounted copy sets it. */
  shortcut?: boolean;
}) {
  const t = useTranslations("Navigation");
  const [query, setQuery] = useState("");
  const resultsId = useId();
  const input = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  // Every word has to appear in the item's name, its group, its description or the words people search it by
  // (src/search.ts), so "menu over" finds the overlay menus and "modal" finds the dialogs.
  const matches = (group: NavGroup, item: NavGroup["items"][number]) => {
    const text =
      `${shortTitle(item.title)} ${item.name} ${group.title} ${item.description ?? ""} ${searchAliases[item.name] ?? ""}`.toLowerCase();
    return words.every((word) => text.includes(word));
  };
  const shown = groups
    .map((group) => (words.length ? { ...group, items: group.items.filter((item) => matches(group, item)) } : group))
    .filter((group) => group.items.length > 0);
  const count = shown.reduce((total, group) => total + group.items.length, 0);
  const closest =
    count === 0 && words.length > 0
      ? closestItems(
          query,
          groups.flatMap((group) => group.items),
        )
      : [];

  useEffect(() => {
    if (!shortcut) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || !isSearchShortcut(event)) return;
      event.preventDefault();
      // Below the desktop width the sidebar, and this box with it, is hidden: the header's menu opens instead.
      if (input.current?.offsetParent) input.current.focus();
      else window.dispatchEvent(new Event(OPEN_NAVIGATION_EVENT));
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [shortcut]);

  return (
    <nav
      aria-label={t("label")}
      className="flex h-full flex-col"
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        const target = event.target;
        if (event.key === "Enter" && target === input.current && words.length && count === 1) {
          event.preventDefault();
          results.current?.querySelector("a")?.click();
          return;
        }
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
        if (target !== input.current && !(target instanceof HTMLAnchorElement)) return;
        const stops = [input.current, ...(results.current?.querySelectorAll("a") ?? [])];
        const index = stops.findIndex((stop) => stop === target);
        const next = stops[index + (event.key === "ArrowDown" ? 1 : -1)];
        if (next) {
          event.preventDefault();
          next.focus();
        }
      }}
    >
      <div className="grid shrink-0 gap-2 border-b border-border pb-3">
        <SearchInput
          ref={input}
          size={shortcut ? "sm" : "lg"}
          hint={
            <Kbd aria-hidden="true" className="pointer-coarse:hidden">
              /
            </Kbd>
          }
          aria-keyshortcuts="/ Control+K Meta+K"
          aria-label={t("searchLabel")}
          aria-controls={resultsId}
          placeholder={t("searchPlaceholder")}
          clearLabel={t("clear")}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            if (results.current) results.current.scrollTop = 0;
          }}
          inputClassName="text-sm"
        />
        {words.length > 0 && (
          <p role="status" className="px-2 text-xs text-muted-foreground">
            {t("results", { count })}
          </p>
        )}
      </div>
      <div
        id={resultsId}
        ref={results}
        className="-mx-1 grid min-h-0 content-start gap-6 overflow-y-auto overscroll-contain scroll-py-3 px-1 pt-3 pb-6"
      >
        {words.length > 0 && count === 0 && (
          // Nothing matched: the names that come closest to what was typed, then the two pages that list everything.
          <div className="grid gap-2 px-2 text-sm">
            {closest.length > 0 && (
              <div className="grid gap-1">
                <p className="text-xs text-muted-foreground">{t("closest")}</p>
                <ul className="grid gap-0.5">
                  {closest.map((item) => (
                    <li key={item.name}>
                      <Link
                        href={localeHref(locale, `/components/${item.name}`)}
                        onClick={onNavigate}
                        className="rounded-chip underline decoration-border underline-offset-4 hover:decoration-current"
                      >
                        {shortTitle(item.title)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              {t.rich("browseAll", {
                overview: (chunks) => (
                  <Link
                    href={localeHref(locale, "/")}
                    onClick={onNavigate}
                    className="text-foreground underline decoration-border underline-offset-4 hover:decoration-current"
                  >
                    {chunks}
                  </Link>
                ),
                gallery: (chunks) => (
                  <Link
                    href={localeHref(locale, "/gallery")}
                    onClick={onNavigate}
                    className="text-foreground underline decoration-border underline-offset-4 hover:decoration-current"
                  >
                    {chunks}
                  </Link>
                ),
              })}
            </p>
          </div>
        )}
        {words.length === 0 && (
          <div className="grid gap-1">
            <NavLink href="/" label={t("overview")} locale={locale} onNavigate={onNavigate} />
            <NavLink href="/gallery" label={t("gallery")} locale={locale} onNavigate={onNavigate} />
            <NavLink href="/design" label={t("familyStyle")} locale={locale} onNavigate={onNavigate} />
          </div>
        )}
        {shown.map((group, index) => (
          // A labelled group, not a heading: the page's own h1 comes after the navigation, and the outline starts there.
          <div key={group.title} role="group" aria-labelledby={`${resultsId}-${index}`} className="grid gap-1">
            <p id={`${resultsId}-${index}`} className="px-2 pb-1 text-xs font-medium text-muted-foreground">
              {group.title}
            </p>
            {group.items.map((item) => (
              <NavLink
                key={item.name}
                href={`/components/${item.name}`}
                label={shortTitle(item.title)}
                locale={locale}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        ))}
      </div>
    </nav>
  );
}
