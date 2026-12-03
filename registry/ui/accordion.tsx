"use client";

import * as React from "react";
import { PlusIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import * as AccordionPrimitive from "@ui-sdk/react/accordion";

/**
 * Sections of one screen that open in place, as a group: one open at a time by default (`collapsible` lets it close
 * again), several with `multiple`. The value is always the list of open items' values. Tab moves between the headers,
 * Enter and Space open and close them, and each header is a real heading with a button in it.
 * It is the grouped counterpart of Disclosure, and draws the same row: hairlines between the items and a plus that
 * turns into a close mark. Disclosure is a native <details> that works without JavaScript and suits a list of
 * questions on a page; reach for Accordion when the group needs one-open-at-a-time or state the page controls.
 * `hiddenUntilFound` keeps closed panels findable by the browser's find in page. Rows are 44px, sized for a product
 * screen rather than a marketing page.
 */
function Accordion({ className, ...props }: React.ComponentProps<typeof AccordionPrimitive.Accordion>) {
  return <AccordionPrimitive.Accordion className={cn("border-t border-border", className)} {...props} />;
}

function AccordionItem({ className, ...props }: React.ComponentProps<typeof AccordionPrimitive.AccordionItem>) {
  return <AccordionPrimitive.AccordionItem className={cn("border-b border-border", className)} {...props} />;
}

/**
 * The header row. It is an h3 unless `heading` names another level to fit the page's outline.
 * `indicator` replaces the plus; style it with `group-data-open/trigger:` to follow the open state.
 */
function AccordionTrigger({
  className,
  children,
  heading = "h3",
  indicator,
  ...props
}: Omit<React.ComponentProps<typeof AccordionPrimitive.AccordionTrigger>, "children"> & {
  children?: React.ReactNode;
  heading?: "h2" | "h3" | "h4" | "h5" | "h6";
  indicator?: React.ReactNode;
}) {
  const Heading = heading;
  return (
    <AccordionPrimitive.AccordionHeader render={<Heading className="flex font-sans tracking-normal" />}>
      <AccordionPrimitive.AccordionTrigger
        className={cn(
          "group/trigger flex min-h-11 flex-1 items-center gap-3 py-2 text-left text-base font-medium text-foreground select-none data-disabled:pointer-events-none data-disabled:opacity-50",
          className,
        )}
        {...props}
      >
        <span className="min-w-0 flex-1">{children}</span>
        {indicator ?? (
          <span className="grid size-7 shrink-0 place-items-center rounded-control text-muted-foreground transition-[background-color,color] duration-100 group-hover/trigger:bg-control group-hover/trigger:text-foreground group-data-open/trigger:bg-control group-data-open/trigger:text-foreground">
            <PlusIcon
              className="size-4 transition-transform duration-100 group-data-open/trigger:rotate-45"
              aria-hidden="true"
            />
          </span>
        )}
      </AccordionPrimitive.AccordionTrigger>
    </AccordionPrimitive.AccordionHeader>
  );
}

/**
 * The panel is a region named by its header. It opens to its measured height (--accordion-panel-height); the padding
 * sits inside, so the motion does not jump.
 */
function AccordionContent({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof AccordionPrimitive.AccordionPanel>, "children"> & { children?: React.ReactNode }) {
  return (
    <AccordionPrimitive.AccordionPanel
      className="h-(--accordion-panel-height) overflow-hidden transition-[height] duration-200 ease-out data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none"
      {...props}
    >
      <div className={cn("pt-1 pb-4 text-base text-muted-foreground", className)}>{children}</div>
    </AccordionPrimitive.AccordionPanel>
  );
}

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent };
