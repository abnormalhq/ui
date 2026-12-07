"use client";

import * as React from "react";
import { CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { CalendarMonth, type CalendarJumpProps } from "@/components/ui/calendar";
import {
  sharedRootProps,
  useResetKey,
  type DatePickerClearProps,
  type DatePickerSharedProps,
} from "@/components/ui/date-picker-shared";
import { InputGroup, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import * as DatePickerPrimitive from "@ui-sdk/react/date-picker";

/** The input of a date, inside the field's box. `end` is the second input of a range. */
function DatePickerField({ className, ...props }: React.ComponentProps<typeof DatePickerPrimitive.DatePickerInput>) {
  return (
    <DatePickerPrimitive.DatePickerInput
      render={<InputGroupInput className={cn("min-w-0 flex-1 tabular-nums", className)} />}
      {...props}
    />
  );
}

/** The button with the calendar icon that opens the popup, named by `calendarLabel`. */
function DatePickerOpen({ label }: { label: string }) {
  return (
    <DatePickerPrimitive.DatePickerTrigger
      aria-label={label}
      render={<InputGroupButton className="px-1.5 [&_svg]:size-4" />}
    >
      <CalendarIcon aria-hidden="true" />
    </DatePickerPrimitive.DatePickerTrigger>
  );
}

/** The popup: the calendar, and the clear button of a field that may be left empty. */
function DatePickerPopup({
  calendarLabel,
  previousLabel,
  nextLabel,
  monthLabel,
  yearLabel,
  clearable,
  clearLabel,
  align = "start",
}: Pick<
  DatePickerSharedProps,
  "calendarLabel" | "previousLabel" | "nextLabel" | "monthLabel" | "yearLabel" | "clearable" | "clearLabel" | "align"
>) {
  const jump: CalendarJumpProps = monthLabel !== undefined && yearLabel !== undefined ? { monthLabel, yearLabel } : {};
  return (
    <DatePickerPrimitive.DatePickerContent
      aria-label={calendarLabel}
      align={align}
      className="grid w-auto origin-(--transform-origin) gap-2 rounded-mark border border-border bg-popover p-3 text-start font-normal text-popover-foreground shadow-popover outline-none data-open:animate-arrive data-closed:animate-leave"
    >
      <CalendarMonth previousLabel={previousLabel} nextLabel={nextLabel} {...jump} />
      {clearable && (
        <div data-slot="date-picker-footer" className="mt-1 flex justify-end border-t border-border pt-3">
          <DatePickerPrimitive.DatePickerClear render={<Button type="button" variant="ghost" size="sm" />}>
            {clearLabel}
          </DatePickerPrimitive.DatePickerClear>
        </div>
      )}
    </DatePickerPrimitive.DatePickerContent>
  );
}

/**
 * A date field built on UI SDK's DatePicker: a text input that takes a date typed the way the `locale` writes dates
 * ("10/11/2026" in en-US, "10.11.2026" in de-DE, an ISO date, or a month by name), with a calendar button beside it
 * that opens a Calendar in a popup. A typed date is read on Enter or when the field is left, and then written back in
 * the locale's form; text that is no date stays, marked invalid, and keeps the form from submitting.
 * The value is text ("2026-11-10"), as for Calendar and for <input type="date">, and with a `name` it submits with a
 * form in that form. A form reset puts an uncontrolled field back on its default; a controlled one follows its value.
 * The input takes the field's name as any input does: `id` with a Label, aria-label or aria-labelledby.
 * `placeholder` shows in the empty input, and `calendarLabel` names the calendar button and its popup ("Choose a
 * date"). `monthLabel` and `yearLabel` turn the calendar's caption into two lists that jump to a month and a year.
 * For a date that may be left empty (an expiry, the start of an import) pass `clearable` and `clearLabel`: a button
 * under the calendar empties the field, which then submits an empty value and calls onValueChange with "". Emptying
 * the input does the same.
 */
function DatePicker({
  value,
  defaultValue,
  onValueChange,
  name,
  placeholder,
  id,
  inputClassName,
  ref,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  ...props
}: DatePickerSharedProps & {
  /** The chosen day, as "2026-11-10"; "" or null for none. */
  value?: string | null;
  defaultValue?: string;
  /** Called with the day, or "" once the field is emptied. */
  onValueChange?: (value: string) => void;
  name?: string;
  placeholder?: string;
  id?: string;
  inputClassName?: string;
  ref?: React.Ref<HTMLInputElement>;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
}) {
  const root = React.useRef<HTMLDivElement>(null);
  const resetKey = useResetKey(root, props.form, name === undefined && value === undefined);
  return (
    <DatePickerPrimitive.DatePicker
      key={resetKey}
      ref={root}
      {...sharedRootProps(props)}
      // An empty value is no day, as an empty <input type="date"> is.
      value={value === undefined ? undefined : value || null}
      defaultValue={defaultValue || null}
      // A form reset is not a change the person made: a native field says nothing of it either.
      onValueChange={(next, { reason }) => reason !== "reset" && onValueChange?.(typeof next === "string" ? next : "")}
      name={name}
    >
      <InputGroup size={props.size} className={cn("w-56", props.className)}>
        <DatePickerField
          id={id}
          ref={ref}
          // UI SDK gives the form id to its hidden inputs only; the visible one carries the checks (required, a typed
          // text that is no date), and the browser checks only the fields of the form being submitted.
          form={props.form}
          placeholder={placeholder}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={ariaDescribedBy}
          aria-invalid={ariaInvalid}
          className={inputClassName}
        />
        <DatePickerOpen label={props.calendarLabel} />
      </InputGroup>
      <DatePickerPopup {...props} />
    </DatePickerPrimitive.DatePicker>
  );
}

export {
  DatePicker,
  DatePickerField,
  DatePickerOpen,
  DatePickerPopup,
  type DatePickerClearProps,
  type DatePickerSharedProps,
};
