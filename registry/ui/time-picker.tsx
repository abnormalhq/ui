"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { useFormReset } from "@/components/ui/use-form-reset";
import { TimeInput } from "@ui-sdk/react/time-input";

const TIME_PICKER_SIZES = {
  sm: "h-7 px-2 text-sm",
  default: "h-8 px-2.5 text-base",
  lg: "h-10 px-3 text-base",
};

// Seconds since midnight of a time written as "09:30" or "09:30:45", or null for anything else (an empty bound).
function secondsOf(time: string | undefined) {
  const match = /^(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/.exec(time ?? "");
  return match ? Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3] ?? 0) : null;
}

// Whether `min` and `max` are both times and `min` is later: a window across midnight, which UI SDK cannot check.
function acrossMidnight(min: string | undefined, max: string | undefined) {
  const low = secondsOf(min);
  const high = secondsOf(max);
  return low !== null && high !== null && low > high;
}

/**
 * A time of day built on UI SDK's TimeInput: one box of segments, the hour, the minute and, on a 12-hour clock, AM
 * or PM, each typed or stepped with the arrow keys, on the clock and with the separators of the `locale`. The value
 * is text ("09:30", or "09:30:45" with a `step` under a minute), as an <input type="time"> holds it, so with a `name`
 * it submits as a native time field does; a time outside `min` and `max` is marked invalid. Emptying a segment
 * empties the value, and onValueChange gets "".
 * Two checks of <input type="time"> are not made, since UI SDK's TimeInput has neither: `step` only says whether
 * seconds show, so a time off the step is not marked invalid, and `min` and `max` are one span within a day, so a
 * `min` later than `max` (a window across midnight) is not checked at all rather than refusing every time. A page
 * that needs either checks the value itself.
 * A form reset puts an uncontrolled field back on its default; a controlled one follows its value prop.
 * Name it with a Label (`id` and htmlFor), aria-label or aria-labelledby. `className` goes to the box.
 */
function TimePicker({
  value,
  defaultValue,
  onValueChange,
  step,
  min,
  max,
  size = "default",
  className,
  ...props
}: Omit<
  React.ComponentProps<typeof TimeInput>,
  "value" | "defaultValue" | "onValueChange" | "granularity" | "children"
> & {
  /** The time, as "09:30", or empty. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Under 60 shows seconds, as an <input type="time"> with that step does. */
  step?: number;
  size?: keyof typeof TIME_PICKER_SIZES;
}) {
  // UI SDK puts the field back on its default at a form reset only through its hidden input, which only a field with
  // a name has. One without a name follows its form too, as a native field does: the form its form attribute names,
  // or the one around it. The field then starts again from its default under a new key.
  const root = React.useRef<HTMLDivElement>(null);
  const [resetKey, setResetKey] = React.useState(0);
  const nameless = props.name === undefined && value === undefined;
  const field = React.useMemo(
    () => ({
      get current() {
        const element = nameless ? root.current : null;
        if (!element) return null;
        const owner =
          props.form === undefined ? element.closest("form") : element.ownerDocument.getElementById(props.form);
        return { form: owner instanceof HTMLFormElement ? owner : null };
      },
    }),
    [nameless, props.form],
  );
  useFormReset(field, () => setResetKey((count) => count + 1));
  return (
    <TimeInput
      key={resetKey}
      ref={root}
      value={value === undefined ? undefined : value || null}
      defaultValue={defaultValue || null}
      // A form reset is not a change the person made: a native field says nothing of it either.
      onValueChange={(next, { reason }) => reason !== "reset" && onValueChange?.(next ?? "")}
      granularity={step !== undefined && step < 60 ? "second" : "minute"}
      {...(acrossMidnight(min, max) ? {} : { min, max })}
      data-size={size}
      className={cn(
        "inline-flex w-fit min-w-0 items-center rounded-control border border-input bg-popover text-foreground tabular-nums transition-[border-color] duration-100 hover:border-input-hover has-focus-visible:border-input-hover data-disabled:cursor-not-allowed data-disabled:opacity-50 data-invalid:border-destructive aria-invalid:border-destructive [&_[data-slot=time-input-segment]]:rounded-chip [&_[data-slot=time-input-segment]]:bg-transparent [&_[data-slot=time-input-segment]]:outline-none [&_input[data-slot=time-input-segment]]:w-[2.4ch] [&_input[data-slot=time-input-segment]]:text-center [&_[data-slot=time-input-segment]]:placeholder:text-current",
        "[&_[data-slot=time-input-segment][data-empty]:not(:focus)]:text-muted-foreground [&_[data-slot=time-input-segment]:focus]:bg-primary [&_[data-slot=time-input-segment]:focus]:text-primary-foreground",
        TIME_PICKER_SIZES[size],
        className,
      )}
      {...props}
    />
  );
}

export { TimePicker };
