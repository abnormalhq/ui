"use client";

import * as React from "react";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";

/**
 * A dialog that cannot be closed while it is saving: while `pending`, the close button in the corner goes away,
 * and Escape, a click on the overlay and onOpenChange(false) are ignored, so a form is never dismissed halfway
 * through a submit with nobody there to see the result. Every form dialog should be one.
 * After it closes, focus returns to the element focused before it opened, usually the button that opened it, or to
 * `returnFocusTo` when that is given. useOpenCount, next to this file, keys the form so every open starts clean.
 */
function GuardedDialog({
  open,
  onOpenChange,
  pending,
  returnFocusTo,
  trigger,
  closeLabel,
  children,
  finalFocus,
  ...props
}: Omit<React.ComponentProps<typeof DialogContent>, "showCloseButton" | "closeLabel"> & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pending: boolean;
  /** Where focus goes once the dialog closes, when not back to the element focused before it opened. */
  returnFocusTo?: React.RefObject<HTMLElement | null>;
  /** The button that opens the dialog, given to a DialogTrigger as its `render`; without one, the page opens it. */
  trigger?: React.ReactElement;
  /** Accessible name of the close button; pass the translated word. */
  closeLabel: string;
}) {
  return (
    <Dialog
      open={open}
      dismissible={!pending}
      onOpenChange={(next, details) => {
        if (!next && pending) {
          details.cancel();
          return;
        }
        onOpenChange(next);
      }}
    >
      {trigger ? <DialogTrigger render={trigger} /> : null}
      <DialogContent
        {...props}
        closeLabel={closeLabel}
        showCloseButton={!pending}
        finalFocus={finalFocus ?? (returnFocusTo ? () => returnFocusTo.current : undefined)}
      >
        {children}
      </DialogContent>
    </Dialog>
  );
}

export { GuardedDialog };
