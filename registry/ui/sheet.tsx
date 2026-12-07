"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import * as SheetPrimitive from "@ui-sdk/react/dialog";
import { XIcon } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";

/**
 * Right-hand drawer: click a row in a list to open its details (redeem code, log). It is a dialog: focus is trapped inside, Esc closes it, and screen readers treat it as a dialog;
 * visually it is a full-height panel attached to the right edge, with a fixed header, scrolling content and actions at the bottom.
 */
function Sheet(props: React.ComponentProps<typeof SheetPrimitive.Dialog>) {
  return <SheetPrimitive.Dialog {...props} />;
}

function SheetTrigger(props: React.ComponentProps<typeof SheetPrimitive.DialogTrigger>) {
  return <SheetPrimitive.DialogTrigger {...props} />;
}

function SheetContent({
  className,
  children,
  // By default the first button gets focus (usually "Copy" in details), and that focus ring looks jarring when opening
  // by clicking a row; focus the panel itself instead, and Tab then moves into the buttons.
  initialFocus = "content",
  side = "right",
  closeLabel,
  ...props
}: Omit<React.ComponentProps<typeof SheetPrimitive.DialogContent>, "children"> & {
  children?: React.ReactNode;
  /**
   * Attached to the right by default (details); `left` is the navigation drawer on narrow screens (WebMail's folder
   * column); `bottom` is a drawer rising from the bottom edge, for actions and short forms on phones.
   */
  side?: "left" | "right" | "bottom";
  /** Accessible name of the close button, which always shows; pass the translated word. There is no default, so no English name ships by accident. */
  closeLabel: string;
}) {
  return (
    <>
      <SheetPrimitive.DialogBackdrop className="fixed inset-0 bg-overlay data-open:animate-fade-in data-closed:animate-fade-out" />
      <SheetPrimitive.DialogContent
        data-side={side}
        initialFocus={initialFocus}
        className={cn(
          "fixed flex flex-col bg-popover text-start font-normal whitespace-normal text-popover-foreground shadow-popover outline-none",
          side === "right" &&
            "inset-y-0 right-0 w-full max-w-[480px] border-l border-border data-open:animate-slide-in-right data-closed:animate-slide-out-right",
          side === "left" &&
            "inset-y-0 left-0 w-full max-w-[480px] border-r border-border data-open:animate-slide-in-left data-closed:animate-slide-out-left",
          side === "bottom" &&
            "inset-x-0 bottom-0 max-h-[85dvh] rounded-t-dialog border-t border-border pb-[env(safe-area-inset-bottom)] data-open:animate-slide-in-bottom data-closed:animate-slide-out-bottom",
          className,
        )}
        {...props}
      >
        {children}
        <SheetPrimitive.DialogClose
          render={
            <IconButton variant="ghost" size="icon-sm" className="absolute top-3.5 right-3.5" label={closeLabel}>
              <XIcon />
            </IconButton>
          }
        />
      </SheetPrimitive.DialogContent>
    </>
  );
}

function SheetClose(props: React.ComponentProps<typeof SheetPrimitive.DialogClose>) {
  return <SheetPrimitive.DialogClose {...props} />;
}

/**
 * The bare panel for a sheet that places and styles itself (the console's notification panel next to its sidebar): no overlay, no
 * close button, no position. In the top layer like SheetContent; give it a SheetTitle, and a SheetClose where the
 * layout wants one. It is marked `data-name="sheet-panel"`, since the dialog content keeps its own data-slot.
 */
function SheetPanel(props: React.ComponentProps<typeof SheetPrimitive.DialogContent>) {
  return <SheetPrimitive.DialogContent data-name="sheet-panel" {...props} />;
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn("flex shrink-0 flex-col gap-1.5 border-b border-border px-5 py-4 pr-14", className)}
      {...props}
    />
  );
}

function SheetBody({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="sheet-body" className={cn("min-h-0 flex-1 overflow-y-auto px-5 py-4", className)} {...props} />
  );
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn(
        "flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-border px-5 py-3",
        className,
      )}
      {...props}
    />
  );
}

function SheetTitle({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.DialogTitle>) {
  return <SheetPrimitive.DialogTitle className={cn("text-lg font-semibold", className)} {...props} />;
}

function SheetDescription({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.DialogDescription>) {
  return <SheetPrimitive.DialogDescription className={cn("text-sm text-muted-foreground", className)} {...props} />;
}

/** The "name — value" two-column list in details. */
function SheetFields({ className, ...props }: React.ComponentProps<"dl">) {
  return (
    <dl
      data-slot="sheet-fields"
      className={cn("grid grid-cols-[7.5rem_minmax(0,1fr)] gap-x-4 gap-y-3 text-sm", className)}
      {...props}
    />
  );
}

function SheetField({ label, children }: { label: React.ReactNode; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </>
  );
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetPanel,
  SheetHeader,
  SheetBody,
  SheetFooter,
  SheetTitle,
  SheetDescription,
  SheetFields,
  SheetField,
};
