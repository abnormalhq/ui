"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import * as PopoverPrimitive from "@ui-sdk/react/popover";

/**
 * Popover panel (interactive content such as filter conditions): the same paper, radius and shadow as the dropdown
 * menu. It opens in the browser's top layer beside its trigger, or beside `anchor` on the content when the panel
 * belongs to a wider field than the button that opens it.
 */
function Popover({ ...props }: React.ComponentProps<typeof PopoverPrimitive.Popover>) {
  return <PopoverPrimitive.Popover {...props} />;
}

function PopoverTrigger({ ...props }: React.ComponentProps<typeof PopoverPrimitive.PopoverTrigger>) {
  return <PopoverPrimitive.PopoverTrigger {...props} />;
}

function PopoverClose({ ...props }: React.ComponentProps<typeof PopoverPrimitive.PopoverClose>) {
  return <PopoverPrimitive.PopoverClose {...props} />;
}

function PopoverContent({
  className,
  align = "start",
  sideOffset = 6,
  collisionPadding = 12,
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.PopoverContent>) {
  return (
    <PopoverPrimitive.PopoverContent
      align={align}
      sideOffset={sideOffset}
      collisionPadding={collisionPadding}
      className={cn(
        "max-h-(--available-height) w-(--anchor-width) origin-(--transform-origin) overflow-y-auto rounded-mark border border-border bg-popover p-3 text-start font-normal whitespace-normal text-popover-foreground shadow-popover outline-none data-open:animate-arrive data-closed:animate-leave",
        className,
      )}
      {...props}
    />
  );
}

export { Popover, PopoverClose, PopoverContent, PopoverTrigger };
