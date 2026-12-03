"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import * as SliderPrimitive from "@ui-sdk/react/slider";

/**
 * The names of the thumbs, in order. A slider whose `value` or `defaultValue` is known to hold two numbers or more (a
 * literal such as `[10, 40]`, or a tuple type) must name each thumb; with one number, or with a plain `number[]` whose
 * length the types cannot see, the names stay optional.
 */
type ThumbLabels<Values extends number[]> = Values extends [number, number, ...number[]]
  ? { thumbLabels: { [Index in keyof Values]: string } }
  : { thumbLabels?: string[] };

/**
 * A value picked along a track: a quota, a volume, a price limit. The filled part is the signal color (ink in light,
 * yellow in dark), the thumb a paper disc with an ink edge, with a 24px touch area around its 16px.
 * `value` and `defaultValue` are arrays, one number per thumb: one for a single value, two for a range.
 * Arrow keys move a thumb by `step`, Page Up and Page Down by `largeStep`, Home and End to the ends.
 * Each thumb is the slider to a screen reader, so the name goes there: aria-label or aria-labelledby on a single
 * slider is passed to its thumb, and a range takes `thumbLabels`, one per thumb ("From", "To"), while its own
 * aria-label names the group. The types ask for them wherever they can count the thumbs, which is for a literal
 * `value` or `defaultValue` and not for a `number[]` held in state.
 * `getValueText` turns a number into what should be read, such as "20 GB". `onValueCommit` runs once a drag or a key
 * that changed the value ends, for saving. With a name it submits with a form.
 * Touch keeps only the slider's own axis for dragging: a finger that lands on a horizontal slider still scrolls the
 * page up and down.
 */
function Slider<const Values extends number[] = number[]>({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  thumbLabels,
  getValueText,
  onValueChange,
  onValueCommit,
  "aria-labelledby": ariaLabelledby,
  "aria-describedby": ariaDescribedby,
  "aria-label": ariaLabel,
  ...props
}: Omit<
  React.ComponentProps<typeof SliderPrimitive.Slider>,
  "value" | "defaultValue" | "onValueChange" | "onValueCommit" | "format"
> & {
  value?: Values;
  defaultValue?: Values;
  onValueChange?: (value: number[]) => void;
  onValueCommit?: (value: number[]) => void;
  /** What a screen reader says for a value, instead of the bare number. */
  getValueText?: (value: number) => string;
} & ThumbLabels<Values>) {
  const thumbs: number[] = value ?? defaultValue ?? [min];
  const range = thumbs.length > 1;
  const asArray = (next: number | readonly number[]) => (typeof next === "number" ? [next] : [...next]);
  return (
    <SliderPrimitive.Slider
      value={value}
      defaultValue={defaultValue ?? (value === undefined ? [min] : undefined)}
      min={min}
      max={max}
      format={getValueText}
      onValueChange={onValueChange && ((next) => onValueChange(asArray(next)))}
      onValueCommit={onValueCommit && ((next) => onValueCommit(asArray(next)))}
      aria-label={range ? ariaLabel : undefined}
      className={cn(
        "relative flex w-full items-center select-none data-disabled:opacity-50 data-[orientation=horizontal]:h-6 data-[orientation=horizontal]:touch-pan-y data-[orientation=vertical]:touch-pan-x data-[orientation=vertical]:h-full data-[orientation=vertical]:min-h-32 data-[orientation=vertical]:w-6 data-[orientation=vertical]:flex-col",
        className,
      )}
      {...props}
    >
      <SliderPrimitive.SliderControl className="flex size-full items-center data-[orientation=vertical]:flex-col">
        <SliderPrimitive.SliderTrack className="relative grow rounded-full bg-muted data-[orientation=horizontal]:h-1.5 data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-1.5">
          <SliderPrimitive.SliderIndicator className="absolute rounded-full bg-signal data-[orientation=horizontal]:h-full data-[orientation=vertical]:w-full" />
          {thumbs.map((_, index) => (
            <SliderPrimitive.SliderThumb
              key={index}
              index={index}
              aria-label={thumbLabels?.[index] ?? (range ? undefined : ariaLabel)}
              aria-labelledby={thumbLabels?.[index] === undefined ? ariaLabelledby : undefined}
              aria-describedby={ariaDescribedby}
              className="block size-4 shrink-0 rounded-full border-[1.5px] border-foreground bg-background transition-[box-shadow] duration-100 after:absolute after:-inset-1 hover:shadow-[0_0_0_4px_var(--control)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring data-disabled:pointer-events-none"
            />
          ))}
        </SliderPrimitive.SliderTrack>
      </SliderPrimitive.SliderControl>
    </SliderPrimitive.Slider>
  );
}

export { Slider };
