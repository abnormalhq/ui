"use client";

import * as React from "react";
import { TriangleAlertIcon } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface BaseProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The action and what it acts on, as a question: "Delete mailbox ada@example.com?", not just "Delete". */
  title: React.ReactNode;
  /** What happens next, and whether it can be undone. */
  description: React.ReactNode;
  /** Text of the confirm button: the same verb as the title, never "OK"; pass the translated word. */
  confirmLabel: React.ReactNode;
  /** Text of the cancel button; pass the translated word. */
  cancelLabel: React.ReactNode;
  onConfirm: () => void;
  /**
   * For what cannot be undone, such as delete, revoke and disable: a warning mark beside the title and a solid red
   * confirm button, so it reads apart from an everyday confirmation at a glance.
   */
  destructive?: boolean;
  /** The confirm button cannot be clicked yet, such as while an extra option in the dialog is not chosen. */
  confirmDisabled?: boolean;
  /** A controlled dialog has no trigger, so focus would fall back to the nearest element still on the page: it returns to this element instead. */
  returnFocusTo?: React.RefObject<HTMLElement | null>;
  /**
   * Given, the dialog closes only when the caller closes it: confirming does not close it, and while true neither
   * button, Escape nor a click outside can, so a confirmation never vanishes halfway through the work it started.
   */
  pending?: boolean;
  className?: string;
  /** Extra content between the description and the buttons, such as choosing a new role before demoting. */
  children?: React.ReactNode;
}

/**
 * For the few actions that are the hardest to take back (a workspace, a domain, mail deleted for good): the confirm
 * button waits until `confirmText`, usually the name of what goes, is typed. The field takes the focus, and it always
 * has a label naming the text to type, so the two come together or not at all.
 */
type TypedConfirmation =
  | { confirmText?: undefined; confirmTextLabel?: undefined }
  | {
      confirmText: string;
      /** The label of that field, naming the text to type; pass the translated words. */
      confirmTextLabel: React.ReactNode;
    };

type ConfirmDialogProps = BaseProps & TypedConfirmation;

/** Omit over each member of a union, so the typed confirmation's two props stay tied together. */
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

/**
 * A second look before an action: title, description, cancel and confirm. Controlled, so a row menu or a form can
 * open it; after it closes, focus returns to the button that opened it. Cancel has the focus when it opens, so a
 * stray Enter never confirms; with `confirmText`, the field to type it in has it instead.
 */
function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel,
  onConfirm,
  destructive = false,
  confirmDisabled = false,
  confirmText,
  confirmTextLabel,
  returnFocusTo,
  pending,
  className,
  children,
}: ConfirmDialogProps) {
  const busy = pending === true;
  const typedId = React.useId();
  const typedRef = React.useRef<HTMLInputElement>(null);
  const actionRef = React.useRef<HTMLButtonElement>(null);
  const [typed, setTyped] = React.useState("");
  // Each opening starts with an empty field: a name typed for one row must not confirm the next.
  const [openedFor, setOpenedFor] = React.useState(open);
  if (open !== openedFor) {
    setOpenedFor(open);
    if (open) setTyped("");
  }
  const typedMatches = confirmText === undefined || typed.trim() === confirmText;
  const blocked = confirmDisabled || !typedMatches;

  function confirm() {
    if (blocked || busy) return;
    onConfirm();
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next && busy) return;
        onOpenChange(next);
      }}
    >
      <AlertDialogContent
        className={className}
        // With a word to type, focus starts in its field; otherwise on Cancel, the least destructive action.
        initialFocus={confirmText === undefined ? undefined : () => typedRef.current}
        // A function that finds no element falls back to the trigger, as it would with none.
        finalFocus={returnFocusTo ? () => returnFocusTo.current : undefined}
      >
        <AlertDialogHeader>
          {/* Above the title rather than beside it, so the title, the description and any field below share one edge. */}
          {destructive && (
            <span
              aria-hidden
              data-slot="confirm-dialog-mark"
              className="mb-1 flex size-8 items-center justify-center rounded-full bg-destructive/10 text-destructive"
            >
              <TriangleAlertIcon className="size-4" />
            </span>
          )}
          <AlertDialogTitle className="wrap-anywhere">{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {children}
        {confirmText !== undefined && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={typedId} className="font-normal text-muted-foreground">
              {confirmTextLabel}
            </Label>
            <Input
              ref={typedRef}
              id={typedId}
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              onKeyDown={(event) => {
                // Enter that confirms an input method's composition is not a submit. Safari can deliver it after
                // compositionend, with isComposing already false, so the keyCode 229 of a composition key counts too:
                // nothing newer tells that Enter apart.
                // oxlint-disable-next-line typescript/no-deprecated
                if (event.key !== "Enter" || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
                event.preventDefault();
                // Through the button, so Enter closes the dialog (or leaves it to the caller) exactly as a click does.
                actionRef.current?.click();
              }}
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              className="font-mono"
              disabled={busy}
            />
          </div>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>{cancelLabel}</AlertDialogCancel>
          <AlertDialogAction
            ref={actionRef}
            variant={destructive ? "destructive" : "default"}
            loading={busy}
            disabled={blocked}
            // The red of a row's delete button is a soft tint; the last step before it happens is the solid color.
            className={cn(
              destructive &&
                "bg-destructive text-background hover:bg-destructive/88 active:bg-destructive/78 aria-expanded:bg-destructive/88",
            )}
            onClick={(event) => {
              // Closing is the caller's: block the automatic close, and the caller closes it when done.
              if (pending !== undefined) event.preventDefault();
              confirm();
            }}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** A button that asks first: it owns the dialog's open state, and focus comes back to it when the dialog closes. */
function ConfirmButton({
  children,
  disabled,
  variant = "outline",
  size = "sm",
  buttonLabel,
  ...confirm
}: DistributiveOmit<ConfirmDialogProps, "open" | "onOpenChange" | "returnFocusTo" | "children" | "pending"> & {
  children: React.ReactNode;
  disabled?: boolean;
  variant?: React.ComponentProps<typeof Button>["variant"];
  size?: React.ComponentProps<typeof Button>["size"];
  /** The button's accessible name when its content is only an icon. */
  buttonLabel?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const buttonRef = React.useRef<HTMLButtonElement>(null);
  return (
    <>
      <Button
        ref={buttonRef}
        type="button"
        variant={variant}
        size={size}
        disabled={disabled}
        aria-label={buttonLabel}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        {children}
      </Button>
      <ConfirmDialog {...confirm} open={open} onOpenChange={setOpen} returnFocusTo={buttonRef} />
    </>
  );
}

export { ConfirmDialog, ConfirmButton, type ConfirmDialogProps };
