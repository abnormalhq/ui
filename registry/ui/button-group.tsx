import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Buttons joined into one control, such as a split button: the main action and, beside it, a menu of its other forms
 * ("Launch" and a chevron that opens "Launch several…"). The buttons touch, share the border where they meet (one
 * hairline between them, not two) and only the group's outer corners are round, so they read as one thing and not as
 * two buttons that happen to stand close. Give every button the same variant and size. A hovered button is drawn over
 * its neighbor and a focused one over both, so its whole border and focus ring show. A disabled IconButton's tooltip
 * wrapper is a child too: its button is joined the same way. `label` names the group for a screen reader when its
 * buttons do not say together what it is for.
 */
function ButtonGroup({ className, label, ...props }: React.ComponentProps<"div"> & { label?: string }) {
  return (
    <div
      role="group"
      aria-label={label}
      data-slot="button-group"
      className={cn(
        "isolate inline-flex w-fit items-stretch",
        // A focused button sits one step above a hovered one, so a pointer resting on its neighbor never covers the ring.
        "*:hover:z-raised *:focus-visible:z-[calc(var(--z-index-raised)+1)] [&>*:has(:focus-visible)]:z-[calc(var(--z-index-raised)+1)]",
        "[&>*:not(:first-child)]:-ms-px [&>*:not(:first-child)]:rounded-s-none [&>*:not(:last-child)]:rounded-e-none",
        // A disabled IconButton's tooltip listens on a span around it. The button inside may carry another slot name (a
        // menu trigger's), so the span's child is joined whatever it is called.
        "[&>[data-slot=tooltip-disabled-trigger]:not(:first-child)>*]:rounded-s-none [&>[data-slot=tooltip-disabled-trigger]:not(:last-child)>*]:rounded-e-none",
        className,
      )}
      {...props}
    />
  );
}

export { ButtonGroup };
