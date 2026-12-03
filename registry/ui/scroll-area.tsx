"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import * as ScrollAreaPrimitive from "@ui-sdk/react/scroll-area";
import { type ScrollAxis, usePointerFocus, useScrollFade, useWheelSideways } from "@/components/ui/use-scroll-fade";

/**
 * A box that scrolls its content under thin bars of its own, the same in every browser and system: a long list in a
 * panel, a message thread, a code sample. The scrolling is the browser's; only the bars are drawn, and they appear
 * while the pointer is over the area or it is scrolling. Give it a height (or a max-height) with a class.
 * A keyboard user must be able to scroll it too. While the content overflows and holds nothing focusable, the
 * viewport is a tab stop, so arrow keys, Page Up, Page Down and Space scroll it; an area that fits adds none. Its focus ring is the keyboard's: a click
 * that focuses it draws none, even after a key is pressed (usePointerFocus). Name it with aria-label or
 * aria-labelledby and it also becomes a region to assistive technology; the component has no words to name it with.
 * `orientation` picks the bars: vertical, horizontal or both.
 * `fade` fades an edge while there is more content past it, so a cut-off row does not look as if it ended there. It
 * is a mask on the scrolling element, so it works over any background.
 * `strip` is a one-line row that scrolls sideways, such as filters above a list: the bar is horizontal, the content
 * keeps its own width on one line, and a vertical mouse wheel scrolls it sideways until an end, then the page again.
 */
function ScrollArea({
  className,
  children,
  orientation: orientationProp = "vertical",
  fade = false,
  strip = false,
  viewportClassName,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  ...props
}: React.ComponentProps<typeof ScrollAreaPrimitive.ScrollArea> & {
  orientation?: "vertical" | "horizontal" | "both";
  /** Fade the edges that have more content past them. */
  fade?: boolean;
  /** A one-line row that scrolls sideways, with a vertical wheel too; the bar is horizontal whatever `orientation` says. */
  strip?: boolean;
  /** Classes for the scrolling element itself, such as padding that should scroll with the content. */
  viewportClassName?: string;
}) {
  const orientation = strip ? "horizontal" : orientationProp;
  const viewport = React.useRef<HTMLDivElement>(null);
  useScrollFade(
    viewport,
    !fade ? null : orientation === "vertical" ? "y" : orientation === "horizontal" ? "x" : "both",
  );
  useWheelSideways(viewport, strip);
  usePointerFocus(viewport);
  const named = ariaLabel !== undefined || ariaLabelledby !== undefined;
  return (
    <ScrollAreaPrimitive.ScrollArea
      data-strip={strip ? "" : undefined}
      className={cn("relative overflow-hidden", className)}
      {...props}
    >
      <ScrollAreaPrimitive.ScrollAreaViewport
        ref={viewport}
        role={named ? "region" : undefined}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        className={cn(
          "size-full rounded-[inherit] focus-visible:-outline-offset-2 data-pointer-focus:outline-none",
          viewportClassName,
        )}
      >
        {/* The content is as wide as the viewport; a strip's is as wide as its content, on one line. */}
        <ScrollAreaPrimitive.ScrollAreaContent className={strip ? "w-max" : undefined}>
          {children}
        </ScrollAreaPrimitive.ScrollAreaContent>
      </ScrollAreaPrimitive.ScrollAreaViewport>
      {orientation !== "horizontal" && <ScrollBar orientation="vertical" />}
      {orientation !== "vertical" && <ScrollBar orientation="horizontal" />}
      <ScrollAreaPrimitive.ScrollAreaCorner />
    </ScrollAreaPrimitive.ScrollArea>
  );
}

/** A bar. ScrollArea places its own; this is exported for a layout that needs one with other classes. */
function ScrollBar({
  className,
  orientation = "vertical",
  ...props
}: React.ComponentProps<typeof ScrollAreaPrimitive.ScrollAreaScrollbar>) {
  return (
    <ScrollAreaPrimitive.ScrollAreaScrollbar
      orientation={orientation}
      className={cn(
        "flex touch-none p-0.5 opacity-0 transition-opacity duration-100 select-none data-[orientation=horizontal]:h-2.5 data-[orientation=horizontal]:flex-col data-[orientation=vertical]:w-2.5 data-visible:opacity-100 motion-reduce:transition-none",
        className,
      )}
      {...props}
    >
      {/* The theme's scrollbar color, as native scrollbars use, keeps the thumb at 3:1 against the page; a theme from before it falls back to muted-foreground. */}
      <ScrollAreaPrimitive.ScrollAreaThumb className="relative rounded-full bg-[var(--scrollbar-thumb,var(--muted-foreground))] transition-colors duration-100 hover:bg-muted-foreground" />
    </ScrollAreaPrimitive.ScrollAreaScrollbar>
  );
}

/**
 * A plain element that fades its edges while there is more to scroll to, and with `wheel` lets a vertical mouse wheel
 * scroll it sideways: the browser's own scrolling, without ScrollArea's bars. The page gives it its overflow and
 * layout classes. It suits a row that hides its scrollbar, such as a header's actions on a phone, and a server
 * component's row can take it through `render` (PageHeaderActions with `scroll`).
 */
function ScrollFade({
  axis = "x",
  wheel = false,
  ref,
  ...props
}: React.ComponentProps<"div"> & {
  /** The edges to fade: sideways, up and down, or both. */
  axis?: ScrollAxis;
  /** A vertical wheel scrolls the row sideways. */
  wheel?: boolean;
}) {
  const element = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => element.current as HTMLDivElement, []);
  useScrollFade(element, axis);
  useWheelSideways(element, wheel);
  return <div ref={element} data-slot="scroll-fade" {...props} />;
}

export { ScrollArea, ScrollBar, ScrollFade };
