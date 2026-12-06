"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import type { ClosedDateRange } from "@/components/ui/calendar-date";
import { DatePickerField, DatePickerOpen, DatePickerPopup } from "@/components/ui/date-picker";
import {
  sharedRootProps,
  useFormOwner,
  useResetKey,
  type DatePickerSharedProps,
} from "@/components/ui/date-picker-shared";
import { InputGroup } from "@/components/ui/input-group";
import { useFormReset } from "@/components/ui/use-form-reset";
import * as DatePickerPrimitive from "@ui-sdk/react/date-picker";

/** A range that may be open at one end, or at both while nothing is chosen: { from: "2026-11-10", to: null }. */
type OpenDateRange = { from: string | null; to: string | null };

/**
 * What the field holds and hands back. Closed, the default: both ends or nothing, and onValueChange gets both, or
 * null once the field is emptied. `allowPartial` lets one end stand alone, such as "since 10 November": each end is
 * then a date of its own with its own calendar button, named by `fromCalendarLabel` and `toCalendarLabel`, and
 * onValueChange gets the range with the missing end null.
 */
type DateRangePickerModeProps =
  | {
      allowPartial?: false;
      value?: ClosedDateRange | null;
      defaultValue?: ClosedDateRange | null;
      onValueChange?: (value: ClosedDateRange | null) => void;
      fromCalendarLabel?: undefined;
      toCalendarLabel?: undefined;
    }
  | {
      allowPartial: true;
      value?: OpenDateRange | null;
      defaultValue?: OpenDateRange | null;
      onValueChange?: (value: OpenDateRange) => void;
      /** The names of the two calendar buttons, such as "Choose the start" and "Choose the end". */
      fromCalendarLabel: string;
      toCalendarLabel: string;
    };

type DateRangePickerProps = DatePickerSharedProps &
  DateRangePickerModeProps & {
    /** The accessible names of the two inputs, such as "Start date" and "End date". */
    fromLabel: string;
    toLabel: string;
    /** Shown in the empty inputs. */
    fromPlaceholder?: string;
    toPlaceholder?: string;
    /** The names of the two form fields, such as "from" and "to". */
    fromName?: string;
    toName?: string;
    id?: string;
  };

const closed = (range: OpenDateRange | null | undefined) =>
  range === undefined ? undefined : range?.from && range.to ? ([range.from, range.to] as [string, string]) : null;

/**
 * A field for a span of days built on UI SDK's DatePicker in range mode: two inputs in one box, the start and the end,
 * each taking a date typed the way the `locale` writes dates, and a calendar button that opens a range Calendar.
 * The first day chosen in the calendar is one end and the second closes the range, in order whichever came first; the
 * popup closes once both are chosen. A typed end before the start is invalid.
 * The value is { from, to } with both days as text ("2026-11-10"). With `fromName` and `toName` it submits with a form
 * as two fields in that form. A form reset puts an uncontrolled field back on its default.
 * The words are the page's: `fromLabel` and `toLabel` name the two inputs, `calendarLabel` the calendar button and its
 * popup, with the two month button names and, for the lists that jump to a month and a year, `monthLabel` and
 * `yearLabel`. `clearable` with `clearLabel` adds a button under the calendar that empties the range.
 * For a range that may be open at one end, such as "messages since 10 November", pass `allowPartial` with
 * `fromCalendarLabel` and `toCalendarLabel`: each end is then its own date with its own calendar button, so named,
 * the start held to before the end and the end to after the start, and either may be left empty.
 */
function DateRangePicker(props: DateRangePickerProps) {
  return props.allowPartial ? <PartialDateRangePicker {...props} /> : <ClosedDateRangePicker {...props} />;
}

function ClosedDateRangePicker(props: DateRangePickerProps & { allowPartial?: false }) {
  const {
    value,
    defaultValue,
    onValueChange,
    fromLabel,
    toLabel,
    fromPlaceholder,
    toPlaceholder,
    fromName,
    toName,
    id,
  } = props;
  const root = React.useRef<HTMLDivElement>(null);
  const resetKey = useResetKey(root, props.form, fromName === undefined && toName === undefined && value === undefined);
  return (
    <DatePickerPrimitive.DatePicker
      key={resetKey}
      ref={root}
      mode="range"
      {...sharedRootProps(props)}
      // A range may run across a day that cannot be an end, as a stay runs over a booked night.
      allowUnavailable
      value={closed(value)}
      defaultValue={closed(defaultValue) ?? null}
      onValueChange={(next, { reason }) =>
        reason !== "reset" &&
        onValueChange?.(Array.isArray(next) && next.length === 2 ? { from: next[0], to: next[1] } : null)
      }
      startName={fromName}
      endName={toName}
    >
      <InputGroup size={props.size} className={cn("w-72", props.className)}>
        <DatePickerField id={id} aria-label={fromLabel} placeholder={fromPlaceholder} form={props.form} />
        <span aria-hidden="true" className="text-muted-foreground">
          –
        </span>
        <DatePickerField end aria-label={toLabel} placeholder={toPlaceholder} form={props.form} />
        <DatePickerOpen label={props.calendarLabel} />
      </InputGroup>
      <DatePickerPopup {...props} />
    </DatePickerPrimitive.DatePicker>
  );
}

/** Two ends that each stand alone, in one box: the start held to before the end, and the end to after the start. */
function PartialDateRangePicker(props: DateRangePickerProps & { allowPartial: true }) {
  const { value: valueProp, defaultValue, onValueChange, fromLabel, toLabel, fromName, toName, id } = props;
  const [inner, setInner] = React.useState<OpenDateRange>(defaultValue ?? { from: null, to: null });
  const value = valueProp === undefined ? inner : (valueProp ?? { from: null, to: null });
  const change = (next: OpenDateRange) => {
    if (valueProp === undefined) setInner(next);
    onValueChange?.(next);
  };
  // The two ends are held here, so the form reset is followed here too, named or not, as a native field would be.
  const group = React.useRef<HTMLDivElement>(null);
  useFormReset(useFormOwner(group, props.form), () => {
    if (valueProp === undefined) setInner(defaultValue ?? { from: null, to: null });
  });
  const end = (side: "from" | "to") => {
    const other = side === "from" ? value.to : value.from;
    const root = sharedRootProps(props);
    return (
      <DatePickerPrimitive.DatePicker
        {...root}
        min={side === "to" ? (value.from ?? props.min) : props.min}
        max={side === "from" ? (value.to ?? props.max) : props.max}
        // Each end opens on its own day, or on the other end's month while it has none.
        defaultMonth={(value[side] ?? other)?.slice(0, 7)}
        value={value[side]}
        onValueChange={(next, { reason }) =>
          reason !== "reset" && change({ ...value, [side]: typeof next === "string" ? next : null })
        }
        name={side === "from" ? fromName : toName}
      >
        <DatePickerField
          id={side === "from" ? id : undefined}
          aria-label={side === "from" ? fromLabel : toLabel}
          placeholder={side === "from" ? props.fromPlaceholder : props.toPlaceholder}
          form={props.form}
        />
        <DatePickerOpen label={side === "from" ? props.fromCalendarLabel : props.toCalendarLabel} />
        <DatePickerPopup {...props} />
      </DatePickerPrimitive.DatePicker>
    );
  };
  return (
    <InputGroup ref={group} size={props.size} className={cn("w-80", props.className)}>
      {end("from")}
      <span aria-hidden="true" className="text-muted-foreground">
        –
      </span>
      {end("to")}
    </InputGroup>
  );
}

export { DateRangePicker, type OpenDateRange };
