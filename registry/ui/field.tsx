"use client";

import * as React from "react";
import { renderElement } from "@ui-sdk/react/primitive";
import { cn } from "@/lib/utils";
import { DefaultMark } from "@/components/ui/default-mark";
import { FieldMessage } from "@/components/ui/field-message";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

type FieldContextValue = { controlId: string; hintId: string; error?: React.ReactNode; disabled: boolean };

const FieldContext = React.createContext<FieldContextValue | null>(null);

function useField(component: string) {
  const field = React.useContext(FieldContext);
  if (!field) throw new Error(`${component} must be inside a Field`);
  return field;
}

/**
 * One form field with its words wired to it: a FieldLabel, the control in a FieldControl, and a FieldHint under it.
 * The label points at the control, and the control at the hint (aria-describedby), with ids Field makes, or from `id`,
 * which becomes the control's own.
 * `error` is the field's error, in the page's words. While there is one the control is aria-invalid and the hint
 * shows the error in its place, in the error tone and announced at once; the description comes back when it clears.
 * So the error and the description are one line with one id, which aria-describedby always finds.
 * `orientation="row"` is the setting row: the label and the hint on the left, the control on the right, in a bordered
 * box, for a switch or a short select in a settings card. SwitchField is that row with a Switch in it.
 */
function Field({
  id,
  error,
  disabled = false,
  orientation = "vertical",
  className,
  ...props
}: React.ComponentProps<"div"> & {
  /** The control's id; one is made when it is left out. */
  id?: string;
  /** The error to show, which makes the field invalid; leave it out, or pass undefined, for a valid field. */
  error?: React.ReactNode;
  disabled?: boolean;
  orientation?: "vertical" | "row";
}) {
  const made = React.useId();
  const controlId = id ?? made;
  const invalid = error !== undefined && error !== null && error !== false && error !== "";
  const value = React.useMemo(
    () => ({ controlId, hintId: `${controlId}-hint`, error: invalid ? error : undefined, disabled }),
    [controlId, invalid, error, disabled],
  );
  return (
    <FieldContext.Provider value={value}>
      <div
        data-slot="field"
        data-orientation={orientation}
        data-invalid={invalid || undefined}
        // "true", which is what Label dims for.
        data-disabled={disabled ? "true" : undefined}
        className={cn(
          // The grid gap spaces the hint, and an empty hint takes no row.
          "group grid min-w-0 [&>[data-slot=field-message]]:mt-0 [&>[data-slot=field-message]:empty]:hidden",
          orientation === "vertical"
            ? "gap-2"
            : "grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 rounded-control border border-border p-3 [&>[data-field-control]]:col-start-2 [&>[data-field-control]]:row-span-2 [&>[data-field-control]]:row-start-1",
          className,
        )}
        {...props}
      />
    </FieldContext.Provider>
  );
}

/** The field's name, tied to the control. It dims with a disabled Field. */
function FieldLabel({ className, ...props }: Omit<React.ComponentProps<typeof Label>, "htmlFor">) {
  const field = useField("FieldLabel");
  return (
    <Label
      htmlFor={field.controlId}
      className={cn("group-data-[orientation=row]:leading-normal", className)}
      {...props}
    />
  );
}

/**
 * Hands the field's one control, given as `render` (an Input, a Select's trigger, a Switch), the id, the
 * aria-describedby and the aria-invalid: `<FieldControl render={<Input name="name" />} />`. It renders no element of
 * its own. A describedby passed to FieldControl is kept beside the hint's.
 */
function FieldControl({
  "aria-describedby": describedBy,
  render,
  ...props
}: React.HTMLAttributes<HTMLElement> & {
  /** The control. Its own props win over the field's, so leave the id and aria-describedby to the field. */
  render: React.ReactElement;
}) {
  const field = useField("FieldControl");
  const control = useUnwrapped(render);
  // The control's own describedby stays and the hint joins it; the element's props win, so the joined list goes on it.
  const own = (control.props as { "aria-describedby"?: string })["aria-describedby"];
  const describedByAll = [describedBy, own, field.hintId].filter(Boolean).join(" ") || undefined;
  return renderElement(
    "input",
    {
      "data-field-control": "",
      id: field.controlId,
      "aria-describedby": describedByAll,
      "aria-invalid": field.error !== undefined || undefined,
      ...(field.disabled ? { disabled: true } : {}),
      ...props,
    },
    own === undefined ? control : React.cloneElement(control, { "aria-describedby": describedByAll } as object),
  );
}

// The element itself when it comes as a lazy reference, as a server component's child of a client component does:
// that reference has no props to read until it is unwrapped. The same as LabelTooltip's, kept here so a field needs
// no tooltip.
function useUnwrapped(element: React.ReactElement): React.ReactElement {
  let current = element;
  // A payload can resolve to another lazy reference, so this goes on until it reaches the element.
  for (;;) {
    const lazy = current as unknown as { $$typeof?: symbol; _payload?: PromiseLike<React.ReactElement> };
    if (lazy?.$$typeof !== Symbol.for("react.lazy") || typeof lazy._payload?.then !== "function") return current;
    current = React.use(lazy._payload as Promise<React.ReactElement>);
  }
}

/**
 * The line under the control: its children are the description, and the Field's error replaces them while there is
 * one. It keeps its place in the DOM while empty, so the control's aria-describedby has something to find.
 * `defaultMark` is the field's default in the page's words ("Default: 30 days"), set as a DefaultMark at the end of the
 * line, so the control describes it too.
 */
function FieldHint({
  className,
  children,
  defaultMark,
  ...props
}: Omit<React.ComponentProps<typeof FieldMessage>, "tone" | "id"> & {
  /** The default, in the page's words, shown as a DefaultMark after the description. */
  defaultMark?: React.ReactNode;
}) {
  const field = useField("FieldHint");
  const error = field.error;
  const marked =
    defaultMark === undefined || defaultMark === null || defaultMark === false ? (
      children
    ) : (
      // One inline run, so the mark follows the last word and wraps with it instead of standing in a column of its own.
      <span>
        {children}
        {children === undefined || children === null || children === false || children === "" ? null : " "}
        <DefaultMark>{defaultMark}</DefaultMark>
      </span>
    );
  return (
    <FieldMessage
      // A new element when an error arrives: an alert is read out as it is inserted, even when its words were the hint's.
      key={error === undefined ? "hint" : "error"}
      id={field.hintId}
      tone={error === undefined ? "default" : "error"}
      role={error === undefined ? undefined : "alert"}
      aria-live={error === undefined ? "polite" : "assertive"}
      className={className}
      {...props}
    >
      {error ?? marked}
    </FieldMessage>
  );
}

/**
 * A setting row with a Switch: the name and a line about it on the left, the switch on the right, and the whole row
 * a Field, so the name labels the switch and the line describes it. Every Switch prop reaches the switch; `label`,
 * `description` and `defaultMark` ("Default: on") are the page's words, and `className` styles the row.
 */
function SwitchField({
  label,
  description,
  defaultMark,
  error,
  id,
  className,
  disabled,
  ...props
}: Omit<React.ComponentProps<typeof Switch>, "aria-label" | "aria-labelledby" | "className"> & {
  /** Classes for the row. */
  className?: string;
  label: React.ReactNode;
  description?: React.ReactNode;
  /** Whether the switch starts on or off, in the page's words, shown as a DefaultMark after the description. */
  defaultMark?: React.ReactNode;
  error?: React.ReactNode;
}) {
  return (
    <Field id={id} error={error} disabled={disabled} orientation="row" className={className}>
      <FieldLabel>{label}</FieldLabel>
      <FieldHint defaultMark={defaultMark}>{description}</FieldHint>
      <FieldControl render={<Switch {...props} />} />
    </Field>
  );
}

export { Field, FieldLabel, FieldControl, FieldHint, SwitchField };
