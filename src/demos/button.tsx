import { ArrowRightIcon, PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";

export const defaultCopy = {
  save: "Save",
  buy: "Buy a mailbox",
  cancel: "Cancel",
  duplicate: "Duplicate",
  skip: "Skip",
  delete: "Delete",
  learnMore: "Learn more",
  extraSmall: "Extra small",
  small: "Small",
  continue: "Continue",
  add: "Add",
  disabled: "Disabled",
  saving: "Saving",
  adding: "Adding",
  rest: "Rest",
  hover: "Hover",
  focus: "Keyboard focus",
  pressed: "Pressed",
  loading: "Loading",
};

/*
 * Each state of the primary and the outline button side by side, so the reader sees hover, focus and press without
 * having to produce them. The row draws each look with the classes the state would apply, so it is inert: these are
 * pictures of buttons, and a keyboard or a screen reader skips them. Loading keeps the full color, since the button is
 * at work rather than unavailable; disabled is the only dimmed one.
 */
const states = [
  { key: "rest", primary: "", outline: "" },
  { key: "hover", primary: "bg-primary/88", outline: "bg-accent" },
  {
    key: "focus",
    primary: "outline-2 outline-offset-2 outline-ring",
    outline: "outline-2 outline-offset-2 outline-ring",
  },
  { key: "pressed", primary: "bg-primary/78", outline: "bg-accent shadow-none" },
  { key: "disabled", primary: "", outline: "" },
  { key: "loading", primary: "", outline: "" },
] as const;

export default function ButtonDemo({ copy: overrides = {} }: { copy?: Partial<typeof defaultCopy> } = {}) {
  const copy = { ...defaultCopy, ...overrides };
  return (
    <div className="grid justify-items-center gap-5">
      <div className="flex flex-wrap justify-center gap-2">
        <Button>{copy.save}</Button>
        <Button variant="highlight">{copy.buy}</Button>
        <Button variant="outline">{copy.cancel}</Button>
        <Button variant="secondary">{copy.duplicate}</Button>
        <Button variant="ghost">{copy.skip}</Button>
        <Button variant="destructive">{copy.delete}</Button>
        <Button variant="link">{copy.learnMore}</Button>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button size="xs">{copy.extraSmall}</Button>
        <Button size="sm">{copy.small}</Button>
        <Button size="lg">
          {copy.continue}
          <ArrowRightIcon />
        </Button>
        <IconButton size="icon" variant="outline" label={copy.add}>
          <PlusIcon />
        </IconButton>
        <Button disabled>{copy.disabled}</Button>
        <Button loading>{copy.saving}</Button>
        <IconButton size="icon" variant="outline" loading label={copy.adding}>
          <PlusIcon />
        </IconButton>
      </div>
      <div
        inert
        className="grid w-full max-w-2xl grid-cols-3 gap-x-3 gap-y-4 border-t border-border pt-5 sm:grid-cols-6"
      >
        {states.map((state) => (
          <div key={state.key} className="grid justify-items-center gap-2">
            <Button
              tabIndex={-1}
              className={state.primary}
              disabled={state.key === "disabled"}
              loading={state.key === "loading"}
            >
              {copy.save}
            </Button>
            <Button
              tabIndex={-1}
              variant="outline"
              className={state.outline}
              disabled={state.key === "disabled"}
              loading={state.key === "loading"}
            >
              {copy.cancel}
            </Button>
            <span className="text-xs text-muted-foreground">{copy[state.key]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
