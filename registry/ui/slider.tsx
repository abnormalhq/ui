"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Slider as SliderPrimitive } from "radix-ui";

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
 * Arrow keys move a thumb by `step`, Page Up and Page Down by ten steps, Home and End to the ends.
 * Each thumb is the slider to a screen reader, so the name goes there: aria-label or aria-labelledby on a single
 * slider is passed to its thumb, and a range takes `thumbLabels`, one per thumb ("From", "To"). Give a range its
 * labels: without them the primitive falls back to English names of its own. The types ask for them wherever they
 * can count the thumbs, which is for a literal `value` or `defaultValue` and not for a `number[]` held in state.
 * `getValueText` turns a number into what should be read, such as "20 GB".
 * With a name it submits with a form, one field per thumb.
 */
function Slider<const Values extends number[] = number[]>({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  thumbLabels,
  getValueText,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  "aria-describedby": ariaDescribedby,
  ...props
}: Omit<React.ComponentProps<typeof SliderPrimitive.Root>, "value" | "defaultValue"> & {
  value?: Values;
  defaultValue?: Values;
  /** What a screen reader says for a value, instead of the bare number. */
  getValueText?: (value: number) => string;
} & ThumbLabels<Values>) {
  const values: number[] = value ?? defaultValue ?? [min];
  // Uncontrolled, the thumbs still need their current values for aria-valuetext, and the primitive is always given the
  // value so that a cancelled touch can put it back (see onPointerCancel).
  const [current, setCurrent] = React.useState(values);
  const shown: number[] = value ?? current;
  const { onValueChange, onPointerDown, onPointerUp, onPointerCancel } = props;
  // A finger that lands on the track moves the nearest thumb there at once. When the browser then takes the gesture for
  // a scroll of the page (touch-pan-y), it cancels the pointer: the value the touch began from comes back.
  const beforeTouch = React.useRef<number[] | null>(null);

  return (
    <SliderPrimitive.Root
      data-slot="slider"
      value={shown}
      min={min}
      max={max}
      // Touch keeps only the slider's own axis for dragging: a finger that lands on a horizontal slider still scrolls the
      // page up and down (touch-none blocked that).
      className={cn(
        "relative flex w-full items-center select-none data-disabled:opacity-50 data-[orientation=horizontal]:h-6 data-[orientation=horizontal]:touch-pan-y data-[orientation=vertical]:touch-pan-x data-[orientation=vertical]:h-full data-[orientation=vertical]:min-h-32 data-[orientation=vertical]:w-6 data-[orientation=vertical]:flex-col",
        className,
      )}
      {...props}
      onValueChange={(next) => {
        setCurrent(next);
        onValueChange?.(next);
      }}
      onPointerDown={(event) => {
        beforeTouch.current = event.pointerType === "touch" ? shown : null;
        onPointerDown?.(event);
      }}
      onPointerUp={(event) => {
        beforeTouch.current = null;
        onPointerUp?.(event);
      }}
      onPointerCancel={(event) => {
        const before = beforeTouch.current;
        beforeTouch.current = null;
        if (before && before.some((number, index) => number !== shown[index])) {
          setCurrent(before);
          onValueChange?.(before);
        }
        onPointerCancel?.(event);
      }}
    >
      <SliderPrimitive.Track
        data-slot="slider-track"
        className="relative grow overflow-hidden rounded-full bg-muted data-[orientation=horizontal]:h-1.5 data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-1.5"
      >
        <SliderPrimitive.Range
          data-slot="slider-range"
          className="absolute bg-signal data-[orientation=horizontal]:h-full data-[orientation=vertical]:w-full"
        />
      </SliderPrimitive.Track>
      {values.map((_, index) => (
        <SliderPrimitive.Thumb
          data-slot="slider-thumb"
          key={index}
          aria-label={thumbLabels?.[index] ?? ariaLabel}
          aria-labelledby={thumbLabels?.[index] === undefined ? ariaLabelledby : undefined}
          aria-describedby={ariaDescribedby}
          aria-valuetext={getValueText && shown[index] !== undefined ? getValueText(shown[index]) : undefined}
          className="relative block size-4 shrink-0 rounded-full border-[1.5px] border-foreground bg-background transition-[box-shadow,transform] duration-100 after:absolute after:-inset-1 hover:shadow-[0_0_0_4px_var(--control)] data-disabled:pointer-events-none"
        />
      ))}
    </SliderPrimitive.Root>
  );
}

export { Slider };
