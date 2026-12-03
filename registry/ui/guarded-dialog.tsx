"use client";

import * as React from "react";
import type { DialogOpenChangeDetails } from "@ui-sdk/react/dialog";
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
  dialogProps,
  ...props
}: Omit<React.ComponentProps<typeof DialogContent>, "showCloseButton" | "closeLabel"> & {
  open: boolean;
  /** Gets the dialog's change details too, to cancel a close it does not want, as Dialog's onOpenChange does. */
  onOpenChange: (open: boolean, details: DialogOpenChangeDetails) => void;
  pending: boolean;
  /** Where focus goes once the dialog closes, when not back to the element focused before it opened. */
  returnFocusTo?: React.RefObject<HTMLElement | null>;
  /** The button that opens the dialog, given to a DialogTrigger as its `render`; without one, the page opens it. */
  trigger?: React.ReactElement;
  /** Accessible name of the close button; pass the translated word. */
  closeLabel: string;
  /** Props for the dialog's root, such as `persistentElements`, the page's elements that stay usable while it is open. */
  dialogProps?: Omit<React.ComponentProps<typeof Dialog>, "open" | "onOpenChange" | "dismissible" | "children">;
}) {
  return (
    <Dialog
      {...dialogProps}
      open={open}
      dismissible={!pending}
      onOpenChange={(next, details) => {
        if (!next && pending) {
          details.cancel();
          return;
        }
        onOpenChange(next, details);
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
