"use client";

import * as React from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DateRange } from "@/components/ui/calendar-date";
import { NativeSelect } from "@/components/ui/native-select";
import { IconButton } from "@/components/ui/icon-button";
import * as CalendarPrimitive from "@ui-sdk/react/calendar";

/**
 * The names of the two lists that jump to a month and to a year, such as "Month" and "Year". Given both, the caption
 * becomes those lists; given neither, it stays the month's name.
 */
type CalendarJumpProps = { monthLabel: string; yearLabel: string } | { monthLabel?: undefined; yearLabel?: undefined };

type CalendarSingleProps = {
  /** One day, the default. */
  mode?: "single";
  /** The chosen day, as "2026-11-10". */
  value?: string | null;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
};

type CalendarRangeProps = {
  /** A span of days: the first choice is its start, the second its end, a third starts over. */
  mode: "range";
  /** The chosen days, as { from: "2026-11-10", to: "2026-11-18" }; `to` is null while only one end is chosen. */
  value?: DateRange | null;
  defaultValue?: DateRange;
  /** Called on every choice: with `to: null` after the first day, and with both ends, in order, after the second. */
  onValueChange?: (value: DateRange) => void;
};

type CalendarProps = Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> & {
  /** A BCP 47 tag, such as "en-GB" or "zh-CN": month and weekday names, digits and the spoken dates follow it. */
  locale: string;
  /** The month on show, as "2026-11". */
  month?: string;
  defaultMonth?: string;
  onMonthChange?: (month: string) => void;
  /** The day to mark as today. Pass it when rendering on a server; without it the browser's clock decides after mount. */
  today?: string;
  /** The first and last day that can be chosen. */
  min?: string;
  max?: string;
  /** Days that cannot be chosen, such as weekends or days already booked. */
  isDateDisabled?: (date: string) => boolean;
  /** 0 for Sunday to 6 for Saturday. Monday unless given, as in ISO 8601. */
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /** The accessible names of the two month buttons, such as "Previous month" and "Next month". */
  previousLabel: string;
  nextLabel: string;
} & CalendarJumpProps &
  (CalendarSingleProps | CalendarRangeProps);

type SdkValue = React.ComponentProps<typeof CalendarPrimitive.Calendar>["value"];

// A day, or a closed range as UI SDK holds it. A range open at one end is UI SDK's own anchor, not a value.
function toSdk(value: string | DateRange | null | undefined): SdkValue {
  if (value === undefined) return undefined;
  if (value === null || typeof value === "string") return value;
  return value.to === null ? null : [value.from, value.to];
}

/**
 * One month as a grid of days, for choosing a day or, with `mode="range"`, a span of days, built on UI SDK's
 * Calendar: the grid, the names and the spoken dates come from Intl with the `locale` the page passes, so nothing is
 * bundled per language, and the keyboard is the grid pattern below.
 * Days are text ("2026-11-10"), not Date objects, so a day is the same day on the server and in every time zone, and
 * goes into a form as it is (see calendar-date.ts).
 * Keyboard: the grid is one tab stop. Arrow keys move by a day or a week, Home and End go to the ends of the week,
 * Page Up and Page Down change the month and with Shift the year, and Enter or Space chooses. Moving past an edge
 * turns the page. Nothing steps past `min` and `max`: the keyboard stops on the first or last day, and the month
 * button that would leave is marked aria-disabled, so it keeps the focus. Each day is a grid cell named by its full
 * date; today carries aria-current="date" and the chosen day aria-selected; the month name is a live region, so
 * changing month with the buttons is announced.
 * The chosen day is the highlighter, today is bold with a dot under it. Every month shows six weeks, so the height
 * never changes from one month to the next.
 * A range takes and returns { from, to }. The first day chosen is one end, and onValueChange hears it with `to: null`;
 * until the second is chosen the days from it to the one under the pointer, or under the keyboard focus, show as the
 * range to come. The second choice closes the range, in order whichever end came first, and the same day twice is a
 * range of one day. The grid is then aria-multiselectable and every day of the range is aria-selected; the two ends
 * are the highlighter and the days between them its pale band. `min`, `max` and `isDateDisabled` say which days can
 * be an end: a range may still run across a day that cannot be chosen, so check the days inside it where that
 * matters, as for bookings.
 * With `monthLabel` and `yearLabel` the caption is two lists that jump to any month and year, for a date far from
 * today; the names are the page's.
 * A server cannot know the reader's today: pass `today` (or a value, or a month) when rendering there, and the same
 * markup hydrates.
 */
function Calendar({
  locale,
  mode = "single",
  value,
  defaultValue,
  onValueChange,
  today,
  isDateDisabled,
  weekStartsOn = 1,
  previousLabel,
  nextLabel,
  monthLabel,
  yearLabel,
  className,
  ...props
}: CalendarProps) {
  const jump: CalendarJumpProps = monthLabel !== undefined && yearLabel !== undefined ? { monthLabel, yearLabel } : {};
  // The two modes' callbacks differ only in what they are handed, and `mode` says which this one is.
  const report = onValueChange as ((value: string | DateRange) => void) | undefined;
  return (
    <CalendarPrimitive.Calendar
      mode={mode}
      locale={locale}
      value={toSdk(value)}
      defaultValue={toSdk(defaultValue)}
      onValueChange={(next) => {
        if (typeof next === "string") report?.(next);
        else if (Array.isArray(next) && next.length === 2) report?.({ from: next[0], to: next[1] });
      }}
      // The first end of a range is a choice too: the page hears it with `to: null`.
      onAnchorChange={(anchor) => {
        if (anchor !== null) report?.({ from: anchor, to: null });
      }}
      // Without `today` UI SDK reads the browser's clock once it runs, so the server's markup has no today to disagree.
      today={today}
      unavailable={isDateDisabled}
      // A range may run across a day that cannot be an end, as a stay runs over a booked night.
      allowUnavailable
      weekStartsOn={weekStartsOn}
      weekdayFormat="short"
      fixedWeeks
      showOutsideDays
      className={cn("inline-grid w-fit gap-2", className)}
      {...props}
    >
      <CalendarMonth previousLabel={previousLabel} nextLabel={nextLabel} {...jump} />
    </CalendarPrimitive.Calendar>
  );
}

/**
 * The month buttons, the caption and the grid of days: the inside of a Calendar, and of the popup of a DatePicker,
 * DateRangePicker or DateTimePicker, which use UI SDK's calendar state the same way.
 */
function CalendarMonth({
  previousLabel,
  nextLabel,
  monthLabel,
  yearLabel,
}: { previousLabel: string; nextLabel: string } & CalendarJumpProps) {
  const jump = monthLabel !== undefined && yearLabel !== undefined;
  return (
    <>
      <div className="flex items-center justify-between gap-1">
        {/* The name goes on the part too: UI SDK names its month buttons in English unless told otherwise. */}
        <CalendarPrimitive.CalendarPrevious
          aria-label={previousLabel}
          render={<IconButton variant="ghost" size="icon-sm" label={previousLabel} />}
        >
          <ChevronLeftIcon className="rtl:rotate-180" />
        </CalendarPrimitive.CalendarPrevious>
        {/* With the lists on show the month's name is still here, for the grid's name and for the announcement. */}
        <CalendarPrimitive.CalendarHeading className={jump ? "sr-only" : "text-base font-medium"} />
        {jump && (
          // The lists take the width the grid leaves them (w-0 and grow), so a long month name never widens the calendar.
          <div className="flex min-w-0 flex-1 gap-1">
            <CalendarPrimitive.CalendarMonthSelect
              aria-label={monthLabel}
              render={<NativeSelect size="sm" className="w-0 flex-1 font-medium" />}
            />
            <CalendarPrimitive.CalendarYearSelect
              aria-label={yearLabel}
              render={<NativeSelect size="sm" className="w-auto shrink-0 font-medium" />}
            />
          </div>
        )}
        <CalendarPrimitive.CalendarNext
          aria-label={nextLabel}
          render={<IconButton variant="ghost" size="icon-sm" label={nextLabel} />}
        >
          <ChevronRightIcon className="rtl:rotate-180" />
        </CalendarPrimitive.CalendarNext>
      </div>
      <CalendarPrimitive.CalendarGrid className="border-separate border-spacing-0">
        <CalendarPrimitive.CalendarWeekdays>
          {(index) => (
            <CalendarPrimitive.CalendarWeekday
              index={index}
              className="size-9 p-0 text-xs font-normal text-muted-foreground"
            />
          )}
        </CalendarPrimitive.CalendarWeekdays>
        <CalendarPrimitive.CalendarWeeks>
          {(cell) => (
            <CalendarPrimitive.CalendarDay
              value={cell.date}
              // The chosen day, or a range's ends, is the highlighter and the days between its pale band; today is bold
              // with a dot under it. A day that cannot be chosen is struck through but stays reachable by the keyboard.
              className="relative size-9 cursor-default rounded-control p-0 text-center text-base text-foreground transition-colors duration-100 after:absolute after:bottom-1 after:left-1/2 after:size-1 after:-translate-x-1/2 after:rounded-full after:bg-current after:opacity-0 hover:bg-control focus-visible:z-1 focus-visible:outline-offset-0 data-disabled:cursor-not-allowed data-disabled:text-muted-foreground/60 not-data-outside:data-disabled:line-through data-disabled:hover:bg-transparent data-outside:text-muted-foreground/40 data-outside:hover:bg-transparent data-range-middle:rounded-none data-range-middle:bg-highlight-muted data-preview:bg-highlight-muted data-range-start:rounded-e-none data-range-end:rounded-s-none data-range-start:data-range-end:rounded-control data-selected:not-data-range-middle:bg-highlight data-selected:not-data-range-middle:font-semibold data-selected:not-data-range-middle:text-highlight-foreground data-today:font-semibold data-today:after:opacity-100"
            />
          )}
        </CalendarPrimitive.CalendarWeeks>
      </CalendarPrimitive.CalendarGrid>
    </>
  );
}

export { Calendar, CalendarMonth, type CalendarJumpProps };
