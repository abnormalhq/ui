import * as React from "react";
import { renderElement, type RenderProp } from "@ui-sdk/react/primitive";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

/**
 * Page links under a list or a table: a navigation landmark with a list of links, so every page has an address,
 * opens in a new tab and works without JavaScript. `label` names the landmark ("Pagination"), in the page's language.
 * Nothing here knows how many pages there are: the page decides which numbers to show and where the gaps go.
 * The nav is a container: narrower than 28rem (a phone, a side pane), Previous and Next that carry an icon show only the
 * icon, so the row stays one line; their words stay in the link for a screen reader.
 */
function Pagination({
  label,
  className,
  ...props
}: Omit<React.ComponentProps<"nav">, "aria-label"> & { label: string }) {
  return (
    <nav
      data-slot="pagination"
      aria-label={label}
      className={cn("@container/pagination flex w-full justify-center", className)}
      {...props}
    />
  );
}

// On a touch screen the links stand 12px apart, so each 32px link's 44px hit area (tap-target) fits in its own slot.
// data-spaced says so to the theme; a copy installed before it lacks the mark and keeps the height-only hit area.
function PaginationList({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="pagination-list"
      data-spaced=""
      className={cn("flex flex-wrap items-center gap-1 pointer-coarse:gap-3", className)}
      {...props}
    />
  );
}

function PaginationItem({ ...props }: React.ComponentProps<"li">) {
  return <li data-slot="pagination-item" {...props} />;
}

/**
 * One page's link, a ghost button in looks. `current` marks the page being shown: aria-current="page" and the
 * selected tint of a selected row. A bare number tells a screen reader little, so give each link an aria-label such as
 * "Page 3". Pass the router's link as `render`, with the words in the PaginationLink's children.
 * `disabled` is for Previous on the first page and Next on the last: the link loses its href, which takes it out of
 * the tab order, and is announced as a dimmed link rather than vanishing, so the row does not shift between pages.
 */
function PaginationLink({
  className,
  current = false,
  disabled = false,
  size = "icon",
  render,
  href,
  children,
  ...props
}: React.ComponentProps<"a"> & {
  current?: boolean;
  disabled?: boolean;
  size?: "default" | "icon";
  render?: RenderProp;
}) {
  // A disabled link goes nowhere, so the router's link is left out and a plain anchor keeps the words.
  return renderElement(
    "a",
    {
      "data-slot": "pagination-link",
      "data-current": current || undefined,
      "aria-current": current ? "page" : undefined,
      // An anchor without an href is not a link to assistive technology, so the role is spelled out.
      role: disabled ? "link" : undefined,
      "aria-disabled": disabled || undefined,
      href: disabled ? undefined : href,
      className: cn(
        buttonVariants({ variant: "ghost", size }),
        "min-w-8 tabular-nums data-current:bg-selected data-current:text-foreground data-current:hover:bg-selected",
        size === "icon" && "w-auto px-2",
        className,
      ),
      ...props,
      children,
    },
    disabled ? undefined : render,
  );
}

/**
 * Previous and Next are PaginationLinks with words in them: pass the words, and an icon if wanted, as children. In a
 * narrow pagination one with an icon folds to it: the words shrink to nothing rather than leave, so the link keeps its
 * name; one without an icon keeps its words.
 */
const foldToIcon =
  "@max-md/pagination:has-[>svg]:gap-0 @max-md/pagination:has-[>svg]:px-2 @max-md/pagination:has-[>svg]:text-[0px]";

function PaginationPrevious({ className, ...props }: React.ComponentProps<typeof PaginationLink>) {
  return (
    <PaginationLink
      data-slot="pagination-previous"
      size="default"
      className={cn("pl-2 [&>svg]:rtl:rotate-180", foldToIcon, className)}
      {...props}
    />
  );
}

function PaginationNext({ className, ...props }: React.ComponentProps<typeof PaginationLink>) {
  return (
    <PaginationLink
      data-slot="pagination-next"
      size="default"
      className={cn("pr-2 [&>svg]:rtl:rotate-180", foldToIcon, className)}
      {...props}
    />
  );
}

/** A gap in the numbers; `label` says what it stands for ("More pages"). */
function PaginationEllipsis({ label, className, ...props }: React.ComponentProps<"span"> & { label: string }) {
  return (
    <span
      data-slot="pagination-ellipsis"
      className={cn("flex size-8 items-center justify-center text-muted-foreground", className)}
      {...props}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="size-4"
      >
        <circle cx="12" cy="12" r="1" />
        <circle cx="19" cy="12" r="1" />
        <circle cx="5" cy="12" r="1" />
      </svg>
      <span className="sr-only">{label}</span>
    </span>
  );
}

export {
  Pagination,
  PaginationList,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
  PaginationEllipsis,
};
