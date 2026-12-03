"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import * as ProgressPrimitive from "@ui-sdk/react/progress";

/**
 * A thin bar in the signal color (ink in light, yellow in dark), so it stays visible on any surface.
 * value runs from 0 to max (100 unless given). Without one the bar is indeterminate: a third-width sweep runs until a
 * value arrives.
 * Name it with aria-label or aria-labelledby, and pass getValueLabel (or `format`) for a reading other than a percentage.
 * `tone` is for a meter of something that runs out, such as a mailbox's storage: `warning` in amber as it nears the
 * limit, `destructive` in red at it. The page decides where those lines are; the color adds to the numbers beside the
 * bar, which say how full it is. `muted` greys the bar for work that has stopped or finished, such as a search the
 * person ended, so a bar that no longer moves does not read as one still running.
 */
function Progress({
  className,
  value,
  max = 100,
  tone = "default",
  ...props
}: React.ComponentProps<typeof ProgressPrimitive.Progress> & {
  tone?: "default" | "warning" | "destructive" | "muted";
}) {
  const indeterminate = value === undefined || value === null;
  return (
    <ProgressPrimitive.Progress
      value={value ?? null}
      max={max}
      data-tone={tone}
      className={cn("relative h-1.5 w-full overflow-hidden rounded-full bg-muted", className)}
      {...props}
    >
      <ProgressPrimitive.ProgressTrack className="h-full w-full">
        <ProgressPrimitive.ProgressIndicator
          className={cn(
            "h-full rounded-full",
            tone === "warning"
              ? "bg-warning"
              : tone === "destructive"
                ? "bg-destructive"
                : tone === "muted"
                  ? "bg-muted-foreground"
                  : "bg-signal",
            // A value sets the bar's width inline, from the track's start; without one it sweeps.
            indeterminate ? "w-1/3 animate-progress-sweep" : "transition-[width] duration-300 ease-out",
          )}
        />
      </ProgressPrimitive.ProgressTrack>
    </ProgressPrimitive.Progress>
  );
}

export { Progress };
