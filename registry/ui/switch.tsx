"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import * as SwitchPrimitive from "@ui-sdk/react/switch";

/**
 * A switch, such as a notification channel: controlled with checked and onCheckedChange, or uncontrolled with
 * defaultChecked. It carries `peer`, so a Label placed after it dims while it is disabled.
 * With a name it takes part in a form like a native checkbox: while it is on and not disabled it submits name=value
 * (value defaults to "on"), and a form reset returns an uncontrolled switch to defaultChecked. Space and Enter both
 * flip it, like any button; neither submits the form around it.
 */
function Switch({ className, onKeyDown, ...props }: React.ComponentProps<typeof SwitchPrimitive.Switch>) {
  return (
    <SwitchPrimitive.Switch
      // UI SDK copies the native checkbox, where Enter submits the form: on a settings form that saves at once, a person
      // who pressed Enter to flip a switch saved the old value instead. A handler of ours that prevents the default skips
      // the part's own, and the click flips the switch the way Enter on a button always has.
      onKeyDown={(event: React.KeyboardEvent<HTMLButtonElement>) => {
        onKeyDown?.(event);
        if (event.key !== "Enter" || event.defaultPrevented) return;
        event.preventDefault();
        if (!event.repeat) event.currentTarget.click();
      }}
      className={cn(
        "peer relative inline-flex h-6 w-10 shrink-0 cursor-pointer items-center rounded-full border border-input bg-muted p-0.5 transition-colors duration-100 after:absolute after:-inset-x-1 after:-inset-y-2 hover:border-muted-foreground data-disabled:cursor-not-allowed data-disabled:opacity-50 data-checked:border-foreground data-checked:bg-foreground",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.SwitchThumb className="pointer-events-none block size-4.5 translate-x-0 rounded-full bg-muted-foreground shadow-control transition-transform duration-100 data-checked:translate-x-4 data-checked:bg-background rtl:data-checked:-translate-x-4" />
    </SwitchPrimitive.Switch>
  );
}

export { Switch };
