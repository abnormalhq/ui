import * as React from "react";
import { renderElement, type RenderProp } from "@ui-sdk/react/primitive";
import { cn } from "@/lib/utils";

/**
 * A row of feature cards on a landing page: one column on phones, two from `sm`, three from `lg` (pass grid classes
 * for four). Cards sit 24px apart (12px on a phone), the first on the page's left edge and the last on its right, and
 * every card in a row is the same height, so plan rows that come out full. Pass a `ul role="list"` as `render` and
 * give each card an `li` as `render` when the cards are a list: the grid takes the list markers away, and Safari then
 * stops announcing a list unless the role says so.
 */
function Bento({ className, render, ...props }: React.ComponentProps<"div"> & { render?: RenderProp }) {
  return renderElement(
    "div",
    {
      "data-slot": "bento",
      className: cn("grid list-none gap-3 p-0 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3", className),
      ...props,
    },
    render,
  );
}

/**
 * A feature card with a title, short description and a product preview. Linked cards darken their
 * border on hover. A `wide` card takes two columns from `sm` up.
 */
function BentoTile({
  className,
  wide = false,
  render,
  ...props
}: React.ComponentProps<"article"> & {
  /** Spans two columns from `sm` up. */
  wide?: boolean;
  render?: RenderProp;
}) {
  return renderElement(
    "article",
    {
      "data-slot": "bento-tile",
      "data-wide": wide || undefined,
      className: cn(
        "relative flex min-w-0 flex-col overflow-hidden rounded-tile border border-border bg-popover p-6 text-left sm:p-7 lg:p-8",
        "[&[href]]:transition-colors [&[href]]:duration-150 [&[href]]:hover:border-border-strong",
        wide && "sm:col-span-2",
        className,
      ),
      ...props,
    },
    render,
  );
}

/** The card's title, 20px at weight 500 on one line; an h3 unless `render` gives it the level the page needs. */
function BentoTitle({ className, render, ...props }: React.ComponentProps<"h3"> & { render?: RenderProp }) {
  return renderElement(
    "h3",
    {
      "data-slot": "bento-title",
      className: cn("text-xl/[1.35] font-medium tracking-title text-foreground", className),
      ...props,
    },
    render,
  );
}

/** At most two lines at 16px in the text color, never small gray text. */
function BentoDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="bento-description"
      className={cn("mt-2 max-w-[46ch] text-md/[1.5] text-pretty text-foreground/80", className)}
      {...props}
    />
  );
}

/**
 * Show the product at its working size on a neutral inset surface. Set the same height across a row
 * with `h-*`. If the preview repeats the text above it, mark it `aria-hidden`.
 */
function BentoVisual({ className, children, ...props }: Omit<React.ComponentProps<"div">, "dangerouslySetInnerHTML">) {
  return (
    <div
      data-slot="bento-visual"
      className={cn(
        "relative -mb-6 mt-8 min-h-48 overflow-hidden rounded-t-panel bg-lit p-6 pb-0 sm:-mb-7 lg:-mb-8 lg:p-8 lg:pb-0",
        "after:pointer-events-none after:absolute after:inset-0 after:rounded-t-panel after:border after:border-b-0 after:border-border",
        className,
      )}
      {...props}
    >
      <div className="h-full mask-b-from-[calc(100%-4rem)] mask-b-to-100%">{children}</div>
    </div>
  );
}

export { Bento, BentoTile, BentoTitle, BentoDescription, BentoVisual };
