"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import * as RadioPrimitive from "@ui-sdk/react/radio";

/**
 * One choice among a few, each next to a Label: a 16px ring that fills with an ink dot when chosen, as quiet as
 * Checkbox. Arrow keys move the choice between items, and the group submits with a form under its name.
 */
function RadioGroup<T extends string = string>({
  className,
  ...props
}: React.ComponentProps<typeof RadioPrimitive.RadioGroup<T>>) {
  return <RadioPrimitive.RadioGroup<T> className={cn("grid gap-3", className)} {...props} />;
}

function RadioGroupItem({ className, ...props }: React.ComponentProps<typeof RadioPrimitive.Radio>) {
  return (
    <RadioPrimitive.Radio
      className={cn(
        "peer relative flex size-4 shrink-0 items-center justify-center rounded-full border border-muted-foreground/70 bg-popover transition-[border-color] duration-100 after:absolute after:-inset-x-3 after:-inset-y-2 hover:border-foreground data-disabled:cursor-not-allowed data-disabled:opacity-50 aria-invalid:border-destructive data-checked:border-foreground",
        className,
      )}
      {...props}
    >
      <RadioPrimitive.RadioIndicator className="grid place-content-center">
        <span className="block size-2 rounded-full bg-foreground" />
      </RadioPrimitive.RadioIndicator>
    </RadioPrimitive.Radio>
  );
}

export { RadioGroup, RadioGroupItem };
