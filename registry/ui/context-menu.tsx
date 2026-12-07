"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import * as MenuPrimitive from "@ui-sdk/react/menu";
import { ChevronRightIcon } from "lucide-react";

/**
 * Context menu: same look as DropdownMenu (a separate paper-like popover, 28px rows with a 4px radius), opened at the
 * pointer by a right-click or a long press on the trigger area, and by Shift+F10 on it from the keyboard. The area is a
 * div unless `render` gives the page's own element, such as a list row.
 */
function ContextMenu({ ...props }: React.ComponentProps<typeof MenuPrimitive.Menu>) {
  return <MenuPrimitive.Menu {...props} />;
}

function ContextMenuTrigger({ ...props }: React.ComponentProps<typeof MenuPrimitive.MenuContextTrigger>) {
  return <MenuPrimitive.MenuContextTrigger {...props} />;
}

const contentClassName =
  "max-h-(--available-height) min-w-44 origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-mark border border-border bg-popover p-1 text-start font-normal whitespace-normal text-popover-foreground shadow-popover data-open:animate-arrive data-closed:animate-leave data-closed:overflow-hidden";

function ContextMenuContent({ className, ...props }: React.ComponentProps<typeof MenuPrimitive.MenuContent>) {
  return <MenuPrimitive.MenuContent className={cn(contentClassName, className)} {...props} />;
}

const itemClassName =
  "relative flex cursor-default items-center gap-2 min-h-7 rounded-chip px-2 py-1 text-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5";

function ContextMenuItem({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<typeof MenuPrimitive.MenuItem> & {
  variant?: "default" | "destructive";
}) {
  return (
    <MenuPrimitive.MenuItem
      data-variant={variant}
      destructive={variant === "destructive" || undefined}
      className={cn(
        itemClassName,
        "data-[variant=destructive]:text-destructive data-[variant=destructive]:data-highlighted:bg-destructive/10 data-[variant=destructive]:data-highlighted:text-destructive",
        className,
      )}
      {...props}
    />
  );
}

/** A group's name: it goes inside a Group or RadioGroup, which it names for a screen reader. */
function ContextMenuLabel({ className, ...props }: React.ComponentProps<typeof MenuPrimitive.MenuGroupLabel>) {
  return (
    <MenuPrimitive.MenuGroupLabel
      className={cn("px-2 pt-1.5 pb-1 text-2xs font-medium text-muted-foreground", className)}
      {...props}
    />
  );
}

function ContextMenuGroup({ ...props }: React.ComponentProps<typeof MenuPrimitive.MenuGroup>) {
  return <MenuPrimitive.MenuGroup {...props} />;
}

function ContextMenuSeparator({ className, ...props }: React.ComponentProps<typeof MenuPrimitive.MenuSeparator>) {
  return <MenuPrimitive.MenuSeparator className={cn("-mx-1 my-1 h-px bg-border", className)} {...props} />;
}

function ContextMenuSub({ ...props }: React.ComponentProps<typeof MenuPrimitive.MenuSub>) {
  return <MenuPrimitive.MenuSub {...props} />;
}

function ContextMenuSubTrigger({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof MenuPrimitive.MenuSubTrigger>, "children"> & { children?: React.ReactNode }) {
  return (
    <MenuPrimitive.MenuSubTrigger
      className={cn(itemClassName, "data-open:bg-accent data-open:text-accent-foreground", className)}
      {...props}
    >
      {children}
      <ChevronRightIcon className="ml-auto rtl:-scale-x-100" />
    </MenuPrimitive.MenuSubTrigger>
  );
}

function ContextMenuSubContent({ className, ...props }: React.ComponentProps<typeof MenuPrimitive.MenuSubContent>) {
  return <MenuPrimitive.MenuSubContent className={cn(contentClassName, "min-w-40", className)} {...props} />;
}

export {
  ContextMenu,
  ContextMenuTrigger,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubTrigger,
  ContextMenuSubContent,
};
