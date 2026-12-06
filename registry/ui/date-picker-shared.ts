import * as React from "react";
import type { CalendarJumpProps } from "@/components/ui/calendar";
import type { InputGroup } from "@/components/ui/input-group";
import { useFormReset } from "@/components/ui/use-form-reset";

/*
 * What DatePicker, DateRangePicker and DateTimePicker share and need outside a component: their common props, the
 * props they hand to UI SDK's root, and the form reset of a field without a name. It lives in a file without
 * "use client", since a client file exports components only.
 */

/**
 * A field that may be left empty: `clearable` adds a button under the calendar, named by `clearLabel`, that empties
 * it. Both or neither.
 */
type DatePickerClearProps = { clearable: true; clearLabel: string } | { clearable?: false; clearLabel?: undefined };

/** What a DatePicker and a DateRangePicker share: the calendar's words and limits, and the popup around it. */
type DatePickerSharedProps = {
  /** A BCP 47 tag, such as "en-GB" or "zh-CN": the typed order of a date, and the calendar's names, follow it. */
  locale: string;
  /** The accessible name of the button that opens the calendar, and of the popup that holds it ("Choose a date"). */
  calendarLabel: string;
  /** The accessible names of the two month buttons. */
  previousLabel: string;
  nextLabel: string;
  /** The day to mark as today. Pass it when rendering on a server; without it the browser's clock decides. */
  today?: string;
  /** The first and last day that can be chosen or typed. */
  min?: string;
  max?: string;
  /** Days that cannot be chosen, such as weekends or days already booked. */
  isDateDisabled?: (date: string) => boolean;
  /** 0 for Sunday to 6 for Saturday. Monday unless given, as in ISO 8601. */
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /** The form the field submits with, by id, when it is not inside it. */
  form?: string;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  size?: React.ComponentProps<typeof InputGroup>["size"];
  /** Where the popup lines up with the field. */
  align?: "start" | "center" | "end";
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Classes for the box around the inputs and the button. */
  className?: string;
} & CalendarJumpProps &
  DatePickerClearProps;

// The form a picker belongs to, as a ref useFormReset can follow: the one its `form` attribute names, or the one
// around it. UI SDK renders a hidden input, which a form finds by itself, only for a field with a name.
function useFormOwner(root: React.RefObject<HTMLElement | null>, form: string | undefined, enabled = true) {
  return React.useMemo(
    () => ({
      get current() {
        const element = enabled ? root.current : null;
        if (!element) return null;
        const owner = form === undefined ? element.closest("form") : element.ownerDocument.getElementById(form);
        return { form: owner instanceof HTMLFormElement ? owner : null };
      },
    }),
    [root, form, enabled],
  );
}

// UI SDK puts a picker back on its default at a form reset through its hidden input, so only when it has a name. A
// field without one follows its form too, as a native field does: the key this returns changes once a reset of the
// form went through, so the picker under it starts again from its default. `enabled` is false for a field UI SDK
// already resets, or one whose owner holds the value.
function useResetKey(root: React.RefObject<HTMLElement | null>, form: string | undefined, enabled: boolean) {
  const [key, setKey] = React.useState(0);
  useFormReset(useFormOwner(root, form, enabled), () => setKey((count) => count + 1));
  return key;
}

// The props DatePicker and DateRangePicker hand to UI SDK's root alike.
function sharedRootProps({
  locale,
  today,
  min,
  max,
  isDateDisabled,
  weekStartsOn = 1,
  form,
  required,
  disabled,
  readOnly,
  open,
  onOpenChange,
}: DatePickerSharedProps) {
  return {
    locale,
    today,
    min,
    max,
    unavailable: isDateDisabled,
    weekStartsOn,
    weekdayFormat: "short" as const,
    fixedWeeks: true,
    showOutsideDays: true,
    form,
    required,
    disabled,
    readOnly,
    open,
    onOpenChange: onOpenChange && ((next: boolean) => onOpenChange(next)),
  };
}

export { sharedRootProps, useFormOwner, useResetKey, type DatePickerClearProps, type DatePickerSharedProps };
