"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import * as SelectPrimitive from "@ui-sdk/react/select";
import { ChevronDownIcon, CheckIcon } from "lucide-react";

/**
 * A select control as tall as the input, with the list in a separate popover in the top layer. Typing on the closed
 * trigger picks an option, as on a native select; `name` submits the value with a form, and `required` blocks the
 * submit until one is chosen. The trigger shows the chosen option's words: give an option whose content is more than
 * plain words a `label`.
 */
function Select<T = string>({ ...props }: React.ComponentProps<typeof SelectPrimitive.Select<T>>) {
  return <SelectPrimitive.Select<T> {...props} />;
}

function SelectGroup({ className, ...props }: React.ComponentProps<typeof SelectPrimitive.SelectGroup>) {
  return <SelectPrimitive.SelectGroup className={cn("scroll-my-1", className)} {...props} />;
}

function SelectValue({ className, ...props }: React.ComponentProps<typeof SelectPrimitive.SelectValue>) {
  return <SelectPrimitive.SelectValue className={cn("line-clamp-1 flex items-center gap-1.5", className)} {...props} />;
}

function SelectTrigger({
  className,
  size = "default",
  children,
  ...props
}: Omit<React.ComponentProps<typeof SelectPrimitive.SelectTrigger>, "children"> & {
  children?: React.ReactNode;
  size?: "sm" | "default";
}) {
  return (
    <SelectPrimitive.SelectTrigger
      data-size={size}
      className={cn(
        "group/select flex w-fit items-center justify-between gap-1.5 rounded-control border border-input bg-popover text-foreground whitespace-nowrap shadow-control transition-[border-color,background-color,box-shadow] duration-150 ease-settle select-none enabled:hover:bg-accent enabled:active:shadow-none disabled:cursor-not-allowed disabled:opacity-50 aria-expanded:border-input-hover aria-expanded:shadow-none aria-invalid:border-destructive data-placeholder:text-muted-foreground data-[size=default]:h-8 data-[size=default]:pr-3 data-[size=default]:pl-3 data-[size=default]:text-base data-[size=sm]:h-7 data-[size=sm]:pr-1.5 data-[size=sm]:pl-2 data-[size=sm]:text-sm [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5",
        className,
      )}
      {...props}
    >
      {children}
      <ChevronDownIcon
        aria-hidden="true"
        className="pointer-events-none size-3.5 text-muted-foreground transition-[rotate,color] duration-150 ease-settle group-aria-expanded/select:rotate-180 group-aria-expanded/select:text-foreground"
      />
    </SelectPrimitive.SelectTrigger>
  );
}

function SelectContent({
  className,
  align = "start",
  sideOffset = 4,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.SelectContent>) {
  return (
    <SelectPrimitive.SelectContent
      className={cn(
        "relative max-h-(--available-height) min-w-(--anchor-width) origin-(--transform-origin) overflow-x-hidden overflow-y-auto overscroll-contain rounded-mark border border-border bg-popover p-1 text-start font-normal whitespace-normal text-popover-foreground shadow-popover data-open:animate-arrive data-closed:animate-leave",
        className,
      )}
      align={align}
      sideOffset={sideOffset}
      {...props}
    />
  );
}

/** The heading of a SelectGroup. The control's own name comes from a Label or a Field around it. */
function SelectLabel({ className, ...props }: React.ComponentProps<typeof SelectPrimitive.SelectGroupLabel>) {
  return (
    <SelectPrimitive.SelectGroupLabel
      className={cn("px-2 pt-1.5 pb-1 text-2xs font-medium text-muted-foreground", className)}
      {...props}
    />
  );
}

/**
 * One option. `mark` sits after its name in the list but not on the trigger, which shows the name alone: a
 * DefaultMark on the option a setting starts with.
 */
function SelectItem({
  className,
  children,
  label,
  mark,
  "aria-describedby": describedBy,
  ...props
}: Omit<React.ComponentProps<typeof SelectPrimitive.SelectItem>, "children"> & {
  children?: React.ReactNode;
  /** Shown after the name in the list only, such as a DefaultMark. */
  mark?: React.ReactNode;
}) {
  // The option's name is its text alone, so the mark is announced as its description instead.
  const markId = React.useId();
  const textId = React.useId();
  const hasMark = mark !== undefined && mark !== null && mark !== false;
  const text = plainText(children);
  const textClass = "flex min-w-0 items-center gap-2";
  return (
    <SelectPrimitive.SelectItem
      // The trigger and typeahead read the item's whole text, mark included, unless a label says otherwise.
      label={label ?? (hasMark && text !== null ? text : undefined)}
      aria-labelledby={hasMark ? textId : undefined}
      aria-describedby={hasMark ? [describedBy, markId].filter(Boolean).join(" ") : describedBy}
      className={cn(
        "relative flex w-full cursor-default items-center gap-2 min-h-7 rounded-chip py-1 pr-8 pl-2 text-sm outline-hidden select-none active:bg-selected data-highlighted:bg-accent data-highlighted:text-accent-foreground data-highlighted:active:bg-selected data-disabled:pointer-events-none data-disabled:opacity-50 pointer-coarse:min-h-11 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5",
        className,
      )}
      {...props}
    >
      <SelectPrimitive.SelectItemIndicator className="pointer-events-none absolute right-2 flex size-3.5 items-center justify-center">
        <CheckIcon className="pointer-events-none" />
      </SelectPrimitive.SelectItemIndicator>
      {text !== null || children === undefined || children === null ? (
        // With no children, ItemText shows the label, or else the value.
        <SelectPrimitive.SelectItemText id={textId} className={textClass}>
          {text ?? undefined}
        </SelectPrimitive.SelectItemText>
      ) : (
        // UI SDK's ItemText draws its item's words alone (the label, or else the value) in place of any other content, so
        // an option with a badge or an icon in it showed its value, such as a folder's id.
        <span id={textId} data-slot="select-item-text" className={textClass}>
          {children}
        </span>
      )}
      {hasMark ? <span id={markId}>{mark}</span> : null}
    </SelectPrimitive.SelectItem>
  );
}

/** Children that are only words, such as `{count} days`, joined; null for anything else. */
function plainText(children: React.ReactNode): string | null {
  if (typeof children === "string" || typeof children === "number") return String(children);
  if (!Array.isArray(children)) return null;
  let text = "";
  for (const child of children as React.ReactNode[]) {
    if (child === null || child === undefined || typeof child === "boolean") continue;
    const part = plainText(child);
    if (part === null) return null;
    text += part;
  }
  return text;
}

function SelectSeparator({ className, ...props }: React.ComponentProps<typeof SelectPrimitive.SelectSeparator>) {
  return (
    <SelectPrimitive.SelectSeparator
      className={cn("pointer-events-none -mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  );
}

export { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue };
