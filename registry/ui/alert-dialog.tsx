"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import * as AlertDialogPrimitive from "@ui-sdk/react/alert-dialog";

import { Button } from "@/components/ui/button";

/**
 * Confirmation dialog: the same surface tile as Dialog, with title and description left-aligned and buttons on the
 * right. It is always modal and a click outside never closes it; Escape does unless `dismissible={false}`. It renders
 * in place, so it sets its own alignment, weight and wrapping: opened from a right-aligned table cell it still reads
 * from the start.
 */
function AlertDialog({ ...props }: React.ComponentProps<typeof AlertDialogPrimitive.AlertDialog>) {
  return <AlertDialogPrimitive.AlertDialog {...props} />;
}

function AlertDialogTrigger({ ...props }: React.ComponentProps<typeof AlertDialogPrimitive.AlertDialogTrigger>) {
  return <AlertDialogPrimitive.AlertDialogTrigger {...props} />;
}

function AlertDialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.AlertDialogBackdrop>) {
  return (
    <AlertDialogPrimitive.AlertDialogBackdrop
      className={cn("fixed inset-0 bg-overlay data-open:animate-fade-in data-closed:animate-fade-out", className)}
      {...props}
    />
  );
}

function AlertDialogContent({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.AlertDialogContent>) {
  return (
    <>
      <AlertDialogOverlay />
      <AlertDialogPrimitive.AlertDialogContent
        className={cn(
          "fixed top-1/2 left-1/2 grid max-h-[calc(100dvh-2rem)] w-full overflow-y-auto max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-5 rounded-dialog border border-border bg-popover p-5 text-start text-base font-normal whitespace-normal shadow-popover text-popover-foreground outline-none data-open:animate-arrive data-closed:animate-leave sm:max-w-sm",
          className,
        )}
        {...props}
      />
    </>
  );
}

function AlertDialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="alert-dialog-header" className={cn("flex flex-col gap-2", className)} {...props} />;
}

function AlertDialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-footer"
      className={cn(
        "-mx-5 -mb-5 flex flex-col-reverse gap-2 rounded-b-dialog border-t border-border bg-muted/40 px-5 py-4 sm:flex-row sm:justify-end",
        className,
      )}
      {...props}
    />
  );
}

function AlertDialogTitle({ className, ...props }: React.ComponentProps<typeof AlertDialogPrimitive.AlertDialogTitle>) {
  return <AlertDialogPrimitive.AlertDialogTitle className={cn("text-xl font-semibold", className)} {...props} />;
}

function AlertDialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.AlertDialogDescription>) {
  return (
    <AlertDialogPrimitive.AlertDialogDescription
      className={cn(
        "text-base text-pretty text-muted-foreground *:[a]:underline *:[a]:decoration-border *:[a]:underline-offset-4 *:[a]:hover:decoration-current",
        className,
      )}
      {...props}
    />
  );
}

/**
 * The confirm button, a Close part with `value="confirm"`: pressing it closes the dialog unless its onClick calls
 * `event.preventDefault()`, for a dialog that closes only when the work it started is done. `loading` shows that work:
 * the button is disabled and busy. An `action` that returns a Promise keeps the dialog open until it settles, too.
 * The className goes to the Button, where it is merged with the variant's classes, so it can change their colors.
 */
function AlertDialogAction({
  className,
  variant = "default",
  size = "default",
  loading,
  disabled,
  value = "confirm",
  ...props
}: Omit<React.ComponentProps<typeof AlertDialogPrimitive.AlertDialogClose>, "className"> & {
  className?: string;
} & Pick<React.ComponentProps<typeof Button>, "variant" | "size" | "loading">) {
  return (
    <AlertDialogPrimitive.AlertDialogClose
      value={value}
      render={
        <Button variant={variant} size={size} loading={loading} className={className} disabled={disabled || loading} />
      }
      {...props}
    />
  );
}

function AlertDialogCancel({
  className,
  variant = "outline",
  size = "default",
  ...props
}: Omit<React.ComponentProps<typeof AlertDialogPrimitive.AlertDialogClose>, "className"> & {
  className?: string;
} & Pick<React.ComponentProps<typeof Button>, "variant" | "size">) {
  return (
    <AlertDialogPrimitive.AlertDialogClose
      value="cancel"
      render={<Button variant={variant} size={size} className={className} />}
      {...props}
    />
  );
}

export {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  AlertDialogTitle,
  AlertDialogTrigger,
};
