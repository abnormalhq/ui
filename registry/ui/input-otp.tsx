"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { useFormReset } from "@/components/ui/use-form-reset";
import * as OTPInputPrimitive from "@ui-sdk/react/otp-input";

const ACCEPT = {
  numeric: { pattern: "digits", inputMode: "numeric" },
  alphanumeric: { pattern: "alphanumeric", inputMode: "text" },
} as const;

/**
 * A one-time code, such as the six digits of two-factor sign-in: a row of boxes that is one real text field.
 * One field, not six, is what makes it work everywhere: a screen reader meets a single input with one name and
 * reads the code back as a whole, the browser and the phone offer the code from a message (autocomplete is
 * one-time-code), a password manager fills it, and a paste lands in one place. The boxes are a picture of that
 * field's value and are hidden from assistive technology.
 * UI SDK's OTPInput owns the field: a paste fills the code, and spaces, dashes and anything else that is not part of
 * a code are dropped, so "123 456" and "123-456" both fit. Typing appends, Backspace removes, and a press on a box
 * or the arrow keys move to another character, as in any text field; undo and redo work.
 * Name it as any input: a Label with htmlFor, aria-label or aria-labelledby. It takes aria-invalid and
 * aria-describedby, submits under its `name`, and `onComplete` fires when the last box is filled.
 * A form reset puts an uncontrolled field back on its defaultValue, without calling onValueChange, unless the page
 * cancels the reset; a controlled one keeps its value prop, in the boxes and in what the form submits.
 */
function InputOTP({
  length = 6,
  accept = "numeric",
  groupSize,
  onValueChange,
  onComplete,
  className,
  ref,
  ...props
}: Omit<
  React.ComponentProps<typeof OTPInputPrimitive.OTPInput>,
  "onValueChange" | "onValueCommit" | "maxLength" | "pattern" | "inputMode" | "children" | "ref"
> & {
  /** The code's input, as with a plain text field. */
  ref?: React.Ref<HTMLInputElement>;
  /** How many characters the code has. */
  length?: number;
  /** Digits only, or digits and letters. */
  accept?: keyof typeof ACCEPT;
  /** Boxes per group, with a gap between groups: 3 draws a six-digit code as 3 + 3. */
  groupSize?: number;
  onValueChange?: (value: string) => void;
  /** Called once the code has all its characters, with the code. */
  onComplete?: (value: string) => void;
}) {
  const { pattern, inputMode } = ACCEPT[accept];
  const root = React.useRef<HTMLDivElement>(null);
  // UI SDK's ref is the box around the slots; a page that focuses or reads the field wants the input inside it.
  React.useImperativeHandle(ref, () => root.current?.querySelector("input") as HTMLInputElement, []);
  // The browser puts the input back on the value it mounted with at a form reset, and UI SDK leaves a controlled field
  // alone then, so the boxes would show the value prop while the form submitted the old code. Once a reset went
  // through, the input gets the value prop back.
  const input = React.useMemo(
    () => ({
      get current() {
        return root.current?.querySelector("input") ?? null;
      },
    }),
    [],
  );
  useFormReset(input, () => {
    const element = root.current?.querySelector("input");
    if (props.value !== undefined && element) element.value = String(props.value ?? "");
  });
  return (
    <OTPInputPrimitive.OTPInput
      ref={root}
      maxLength={length}
      pattern={pattern}
      inputMode={inputMode}
      // A form reset is not a change the person made, so the page hears only typing, a paste and the like.
      onValueChange={onValueChange && ((value, { reason }) => reason !== "reset" && onValueChange(value))}
      onValueCommit={onComplete && ((value) => onComplete(value))}
      className={cn("group/otp relative inline-flex w-fit items-center gap-2 data-disabled:opacity-50", className)}
      {...props}
    >
      <OTPInputPrimitive.OTPInputGroup aria-hidden="true" className="flex items-center gap-2">
        {Array.from({ length }, (_, index) => (
          <OTPInputPrimitive.OTPInputSlot
            key={index}
            index={index}
            className={cn(
              "relative grid h-10 w-9 place-items-center rounded-control border border-input bg-popover font-mono text-lg font-medium text-foreground transition-[border-color] duration-100 group-has-[[aria-invalid=true]]/otp:border-destructive data-active:border-input-hover data-active:outline-2 data-active:-outline-offset-1 data-active:outline-ring",
              groupSize && index > 0 && index % groupSize === 0 && "ml-2",
            )}
          >
            {({ char, hasFakeCaret }) => (
              <>
                {char}
                {hasFakeCaret && <span className="absolute h-4 w-px animate-pulse bg-foreground" />}
              </>
            )}
          </OTPInputPrimitive.OTPInputSlot>
        ))}
      </OTPInputPrimitive.OTPInputGroup>
    </OTPInputPrimitive.OTPInput>
  );
}

export { InputOTP };
