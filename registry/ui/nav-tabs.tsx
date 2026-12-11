"use client";

import * as React from "react";
import { cva } from "class-variance-authority";
import { renderElement, type RenderProp } from "@ui-sdk/react/primitive";
import { cn } from "@/lib/utils";
import { scrollIntoRow, useScrollFade, useWheelSideways } from "@/components/ui/use-scroll-fade";

/** The row per look; the items take theirs from navTabVariants. */
const NAV_TABS_LISTS = {
  underline: "items-end gap-1 border-b border-border",
  pill: "items-center gap-2 py-0.5",
  segmented: "w-fit max-w-full items-center gap-0.5 rounded-button bg-control p-0.5",
};

/** The current tab is the one with aria-current, which NavTab sets from `current`. */
const navTabVariants = cva(
  "relative inline-flex items-center justify-center gap-1.5 whitespace-nowrap text-muted-foreground transition-colors duration-100 select-none hover:text-foreground focus-visible:-outline-offset-2 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        underline:
          "h-9 px-2.5 text-base font-medium after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-signal after:opacity-0 after:transition-[opacity,scale] after:duration-150 after:ease-settle motion-safe:after:scale-x-60 aria-[current]:text-foreground aria-[current]:after:opacity-100 motion-safe:aria-[current]:after:scale-x-100",
        // The keyboard outline sits inside the tab: on the current pill it takes the pill's text color (see TabsTrigger).
        pill: "h-8 rounded-button px-3 text-base font-semibold aria-[current]:bg-primary aria-[current]:text-primary-foreground aria-[current]:hover:text-primary-foreground aria-[current]:focus-visible:outline-primary-foreground",
        segmented:
          "h-7 rounded-button px-3 text-sm font-medium transition-[background-color,color,box-shadow] duration-150 ease-settle active:bg-control active:duration-75 aria-[current]:bg-[color:var(--segment,var(--popover))] aria-[current]:text-foreground aria-[current]:shadow-control",
      },
    },
    defaultVariants: { variant: "underline" },
  },
);

type NavTabsVariant = keyof typeof NAV_TABS_LISTS;

const NavTabsContext = React.createContext<NavTabsVariant>("underline");

/**
 * Tabs that are links: each view has its own address (a settings page, a period of a report, a tool of a section),
 * so the choice survives a reload, a shared link and the back button. They are a navigation landmark of links, named
 * by `label`, and the current one carries aria-current, "page" or, for a section of the same page, "location";
 * a screen reader reads it as the current link, not as a selected tab. For views that swap in place use Tabs.
 * Three looks: `underline`, Tabs' hairline with the signal bar; `pill`, ink pills for the sections under a
 * page title; `segmented`, a sunken track whose current tab is raised, for a period or a mode beside a chart.
 * The row stays one line and scrolls sideways without a scrollbar of its own: its edges fade where tabs are cut off,
 * a vertical mouse wheel scrolls it, and the current tab is brought into view whenever it changes, without moving the
 * page. It renders on the server, links and all, and works before any script runs.
 */
function NavTabs({
  label,
  variant = "underline",
  className,
  listClassName,
  children,
  ...props
}: Omit<React.ComponentProps<"nav">, "aria-label"> & {
  /** The landmark's name, such as "Settings sections". */
  label: string;
  variant?: NavTabsVariant;
  /** Classes for the scrolling row; `className` goes to the landmark around it. */
  listClassName?: string;
}) {
  const list = React.useRef<HTMLUListElement>(null);
  useScrollFade(list, "x");
  useWheelSideways(list);

  React.useEffect(() => {
    const row = list.current;
    if (!row) return;
    let current: Element | null = null;
    const reveal = (behavior: ScrollBehavior) => {
      const item = row.querySelector<HTMLElement>("[aria-current]:not([aria-current='false'])");
      if (!item || item === current) return;
      current = item;
      scrollIntoRow(row, item, behavior);
    };
    reveal("auto");
    // The current tab moves with the router, which may keep this row mounted: follow the attribute itself.
    const observer = typeof MutationObserver === "undefined" ? undefined : new MutationObserver(() => reveal("smooth"));
    observer?.observe(row, { attributes: true, attributeFilter: ["aria-current"], subtree: true, childList: true });
    return () => observer?.disconnect();
  }, []);

  return (
    <nav data-slot="nav-tabs" data-variant={variant} aria-label={label} className={cn("min-w-0", className)} {...props}>
      <ul
        ref={list}
        data-slot="nav-tabs-list"
        className={cn(
          "flex min-w-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          NAV_TABS_LISTS[variant],
          listClassName,
        )}
      >
        <NavTabsContext.Provider value={variant}>{children}</NavTabsContext.Provider>
      </ul>
    </nav>
  );
}

/**
 * One tab: a link, or with `render` the router's link (or a button that opens something, such as a custom period).
 * `current` marks it with aria-current: true for "page", or "location" for a section of the page being read.
 */
function NavTab({
  current = false,
  render,
  className,
  ...props
}: Omit<React.ComponentProps<"a">, "aria-current"> & {
  current?: boolean | "page" | "location";
  render?: RenderProp;
}) {
  const variant = React.useContext(NavTabsContext);
  return (
    <li data-slot="nav-tab-item" className="flex shrink-0">
      {renderElement(
        "a",
        {
          "data-slot": "nav-tab",
          "aria-current": current === false ? undefined : current === true ? "page" : current,
          className: cn(navTabVariants({ variant }), className),
          ...props,
        },
        render,
      )}
    </li>
  );
}

export { NavTabs, NavTab };
