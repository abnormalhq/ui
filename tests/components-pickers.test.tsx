// The browser environment has to come first: see support/dom.ts.
import { click, mountPerTest } from "./support/render.tsx";
import assert from "node:assert/strict";
import { test, vi } from "vitest";
import * as React from "react";
import { act } from "react";
import { Calendar } from "@/components/ui/calendar";
import { addDays, addMonths, clampDate, monthGrid, orderRange, parseISODate } from "@/components/ui/calendar-date";
import { Combobox } from "@/components/ui/combobox";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { DatePicker } from "@/components/ui/date-picker";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { DateTimePicker } from "@/components/ui/date-time-picker";
import { InputOTP } from "@/components/ui/input-otp";
import { Slider } from "@/components/ui/slider";
import { TimePicker } from "@/components/ui/time-picker";

const { mount, mounted } = mountPerTest();

/** A key the way a keyboard sends it to the focused element; returns whether the component took it. */
const press = async (element: Element, key: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
  await act(async () => void element.dispatchEvent(event));
  return event.defaultPrevented;
};

/** Typing, the way React hears it: the value set through the element's own setter, then an input event. */
const type = async (input: HTMLInputElement, value: string) => {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
};

/** Choosing in a list, the way React hears it: the value set, then a change event. */
const choose = async (select: HTMLSelectElement, value: string) => {
  await act(async () => {
    select.value = value;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });
};

/** The pointer arriving on an element. */
const hover = (element: Element) =>
  act(async () => {
    for (const type of ["pointerover", "pointerenter", "pointermove"])
      element.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: "mouse" }));
    element.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
  });

/** Lets the timers of a closed popover run: UI SDK hands the focus back to the trigger in one, after the close. */
const settle = () => act(async () => void (await new Promise((resolve) => setTimeout(resolve))));

/** A form reset, and the two timers UI SDK reads it in: one to see the reset went through, one to write the text. */
const reset = async (form: HTMLFormElement) => {
  await act(async () => form.reset());
  await settle();
  await settle();
};

const one = <T extends Element = HTMLElement>(selector: string, root: ParentNode = document) => {
  const element = root.querySelector<T>(selector);
  assert.ok(element, selector);
  return element;
};
const texts = (selector: string) => [...document.querySelectorAll(selector)].map(({ textContent }) => textContent);

test("an InputOTP is one labelled field that keeps only the characters of a code", async () => {
  const onValueChange = vi.fn();
  const onComplete = vi.fn();
  const { container } = await mount(
    <form>
      <InputOTP
        name="code"
        length={6}
        aria-label="Verification code"
        onValueChange={onValueChange}
        onComplete={onComplete}
      />
    </form>,
  );
  const inputs = container.querySelectorAll("input");
  assert.equal(inputs.length, 1, "one field, whatever the number of boxes");
  const input = inputs[0]!;
  assert.equal(input.getAttribute("aria-label"), "Verification code");
  assert.equal(input.getAttribute("autocomplete"), "one-time-code");
  assert.equal(input.getAttribute("inputmode"), "numeric");
  // The pattern holds the length too, so the browser's own validation turns a short code away.
  assert.equal(input.getAttribute("pattern"), "[0-9]{6}");
  // The boxes are a picture of the value.
  const slots = () => [...container.querySelectorAll('[data-slot="otp-input-slot"]')];
  assert.equal(slots().length, 6);
  assert.equal(slots()[0]!.parentElement!.getAttribute("aria-hidden"), "true");

  // A letter typed into a code of digits is turned away, and the digits around it stay.
  await type(input, "12");
  await type(input, "12a");
  assert.equal(input.value, "12");
  await type(input, "123");
  assert.equal(input.value, "123");
  assert.deepEqual(
    slots().map(({ textContent }) => textContent),
    ["1", "2", "3", "", "", ""],
  );
  assert.equal(new FormData(container.querySelector("form")!).get("code"), "123");
  assert.equal(onComplete.mock.calls.length, 0);

  // The last character completes the code once, and more than fits is turned away.
  await type(input, "123456");
  await type(input, "1234567");
  assert.equal(input.value, "123456");
  assert.deepEqual(
    onComplete.mock.calls.map((args) => args),
    [["123456"]],
  );
  assert.deepEqual(onValueChange.mock.calls.at(-1)?.slice(0, 1), ["123456"]);
});

test("a paste into an InputOTP fills the code and drops the separators", async () => {
  const onComplete = vi.fn();
  const { container, rerender } = await mount(
    <InputOTP defaultValue="111111" aria-label="Code" onComplete={onComplete} />,
  );
  let input = one<HTMLInputElement>("input", container);
  const paste = async (text: string) => {
    const event = new Event("paste", { bubbles: true, cancelable: true });
    Object.defineProperty(event, "clipboardData", { value: { getData: () => text } });
    await act(async () => void input.dispatchEvent(event));
    return event.defaultPrevented;
  };
  assert.equal(await paste("987-654"), true);
  assert.equal(input.value, "987654");
  assert.equal(onComplete.mock.calls.length, 1);
  // A shorter paste lands where the caret is, as in any text field: here an empty one.
  await rerender(<InputOTP key="empty" aria-label="Code" />);
  input = one<HTMLInputElement>("input", container);
  await paste(" 12 34 ");
  assert.equal(input.value, "1234");
  // Nothing usable in the clipboard leaves the code alone.
  await paste("code:");
  assert.equal(input.value, "1234");
});

test("an InputOTP lights the box that takes the next character, and can take letters", async () => {
  const { container, rerender } = await mount(<InputOTP defaultValue="12" aria-label="Code" />);
  const input = one<HTMLInputElement>("input", container);
  const active = () =>
    [...container.querySelectorAll('[data-slot="otp-input-slot"]')].findIndex((slot) =>
      slot.hasAttribute("data-active"),
    );
  assert.equal(active(), -1);
  await act(async () => input.focus());
  assert.equal(active(), 2);
  await act(async () => input.blur());
  assert.equal(active(), -1);

  await rerender(<InputOTP key="letters" accept="alphanumeric" length={4} aria-label="Code" aria-invalid />);
  const letters = one<HTMLInputElement>("input", container);
  await type(letters, "a1-B2");
  assert.equal(letters.value, "a1B2");
  assert.equal(letters.getAttribute("aria-invalid"), "true");
});

test("a controlled InputOTP shows what its owner holds", async () => {
  const onValueChange = vi.fn();
  const { container } = await mount(<InputOTP value="12" onValueChange={onValueChange} aria-label="Code" />);
  const input = one<HTMLInputElement>("input", container);
  await type(input, "123");
  assert.deepEqual(
    onValueChange.mock.calls.map(([value]) => [value]),
    [["123"]],
  );
  assert.equal(input.value, "12");
});

test("a Slider's thumb is the slider: named, valued, and moved by the keyboard", async () => {
  const onValueChange = vi.fn();
  const { container } = await mount(
    <Slider
      defaultValue={[20]}
      min={5}
      max={50}
      step={5}
      aria-label="Mailbox quota"
      getValueText={(value) => `${value} GB`}
      onValueChange={onValueChange}
    />,
  );
  const thumb = one('[role="slider"]', container);
  assert.equal(thumb.getAttribute("aria-label"), "Mailbox quota");
  // The name is on the thumb only: the root has no role to carry one.
  assert.equal(one('[data-slot="slider"]', container).getAttribute("aria-label"), null);
  // The thumb is a native range input, so its bounds and value are the input's own.
  assert.deepEqual(
    ["min", "value", "max", "aria-valuetext", "aria-orientation"].map((name) =>
      name.startsWith("aria-") ? thumb.getAttribute(name) : (thumb as HTMLInputElement)[name as "min"],
    ),
    ["5", "20", "50", "20 GB", "horizontal"],
  );
  assert.equal(thumb.tabIndex, 0);

  await act(async () => thumb.focus());
  const now = () => (thumb as HTMLInputElement).value;
  await press(thumb, "ArrowRight");
  assert.equal(now(), "25");
  assert.equal(thumb.getAttribute("aria-valuetext"), "25 GB");
  await press(thumb, "ArrowLeft");
  await press(thumb, "ArrowDown");
  assert.equal(now(), "15");
  await press(thumb, "PageUp");
  assert.equal(now(), "50", "ten steps, held at the maximum");
  await press(thumb, "Home");
  assert.equal(now(), "5");
  await press(thumb, "End");
  assert.equal(now(), "50");
  assert.deepEqual(onValueChange.mock.calls.at(-1)?.slice(0, 1), [[50]]);
});

test("a press on a Slider's track moves the thumb there", async () => {
  const onValueChange = vi.fn();
  const { container } = await mount(
    <Slider defaultValue={[20]} max={50} aria-label="Mailbox quota" onValueChange={onValueChange} />,
  );
  const control = one('[data-slot="slider-control"]', container);
  const thumb = one<HTMLInputElement>('[role="slider"]', container);
  for (const element of [control, one('[data-slot="slider-track"]', container)]) {
    element.getBoundingClientRect = () => new DOMRect(0, 0, 100, 24);
  }
  const pointer = (type: string) =>
    act(async () => {
      control.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          button: 0,
          clientX: 90,
          clientY: 12,
          pointerId: 1,
          pointerType: "mouse",
        }),
      );
    });
  await pointer("pointerdown");
  await pointer("pointerup");
  assert.equal(thumb.value, "45");
  assert.deepEqual(onValueChange.mock.calls.at(-1)?.slice(0, 1), [[45]]);
});

test("a range Slider names each thumb with the labels it is given", async () => {
  const { container } = await mount(
    <Slider defaultValue={[10, 40]} thumbLabels={["最小", "最大"]} aria-labelledby="ignored" disabled />,
  );
  const thumbs = [...container.querySelectorAll('[role="slider"]')];
  assert.deepEqual(
    thumbs.map((thumb) => thumb.getAttribute("aria-label")),
    ["最小", "最大"],
  );
  assert.deepEqual(
    thumbs.map((thumb) => thumb.getAttribute("aria-labelledby")),
    [null, null],
  );
  assert.deepEqual(
    thumbs.map((thumb) => (thumb as HTMLInputElement).value),
    ["10", "40"],
  );
  // A disabled slider is not a tab stop: its inputs are disabled.
  assert.deepEqual(
    thumbs.map((thumb) => (thumb as HTMLInputElement).disabled),
    [true, true],
  );
});

test("a form reset leaves a controlled InputOTP's input on the code its owner holds", async () => {
  function Owned() {
    const [code, setCode] = React.useState("");
    return (
      <form>
        <InputOTP name="code" value={code} onValueChange={setCode} aria-label="Code" />
      </form>
    );
  }
  const { container } = await mount(<Owned />);
  const form = one<HTMLFormElement>("form", container);
  await type(one<HTMLInputElement>("input", container), "123456");
  assert.equal(new FormData(form).get("code"), "123456");
  await reset(form);
  assert.equal(new FormData(form).get("code"), "123456");
  assert.equal(one<HTMLInputElement>("input", container).value, "123456");
});

const palette = (props: Partial<React.ComponentProps<typeof Command>> = {}, onSelect = vi.fn()) => (
  <Command {...props}>
    <CommandInput label="Search commands" placeholder="Type a command" />
    <CommandList>
      <CommandGroup heading="Mail">
        <CommandItem value="Compose" keywords={["new", "write"]} onSelect={onSelect}>
          Compose
        </CommandItem>
        <CommandItem value="Archive" onSelect={onSelect}>
          Archive
        </CommandItem>
      </CommandGroup>
      <CommandSeparator />
      <CommandGroup heading="Workspace">
        <CommandItem value="Billing" disabled onSelect={onSelect}>
          Billing
        </CommandItem>
        <CommandItem value="Settings" onSelect={onSelect}>
          Settings
        </CommandItem>
      </CommandGroup>
    </CommandList>
    <CommandEmpty>No command matches</CommandEmpty>
  </Command>
);

test("a Command is a combobox field that controls a listbox and points at the highlighted option", async () => {
  await mount(palette());
  const input = one<HTMLInputElement>('[role="combobox"]');
  const list = one('[role="listbox"]');
  assert.equal(input.getAttribute("aria-label"), "Search commands");
  assert.equal(input.getAttribute("aria-controls"), list.id);
  assert.equal(input.getAttribute("aria-expanded"), "true");
  assert.equal(input.getAttribute("aria-autocomplete"), "list");
  const options = [...list.querySelectorAll('[role="option"]')];
  assert.deepEqual(
    options.map(({ textContent }) => textContent),
    ["Compose", "Archive", "Billing", "Settings"],
  );
  // The listbox owns options and named groups, nothing else.
  const groups = [...list.querySelectorAll('[role="group"]')];
  assert.deepEqual(
    groups.map((group) => document.getElementById(group.getAttribute("aria-labelledby")!)?.textContent),
    ["Mail", "Workspace"],
  );
  assert.equal(one('[data-slot="command-separator"]').getAttribute("aria-hidden"), "true");
  assert.equal(options[2]!.getAttribute("aria-disabled"), "true");

  const active = () => document.getElementById(input.getAttribute("aria-activedescendant") ?? "")?.textContent;
  const selected = () => texts('[role="option"][aria-selected="true"]');
  assert.equal(active(), "Compose");
  assert.deepEqual(selected(), ["Compose"]);
});

test("a Command moves the highlight with the arrows, past disabled options and around the ends", async () => {
  const onSelect = vi.fn();
  await mount(palette({}, onSelect));
  const input = one<HTMLInputElement>('[role="combobox"]');
  const active = () => document.getElementById(input.getAttribute("aria-activedescendant") ?? "")?.textContent;

  assert.equal(await press(input, "ArrowDown"), true);
  assert.equal(active(), "Archive");
  await press(input, "ArrowDown");
  assert.equal(active(), "Settings", "Billing is disabled");
  await press(input, "ArrowDown");
  assert.equal(active(), "Compose", "wraps to the first");
  await press(input, "ArrowUp");
  assert.equal(active(), "Settings", "and back to the last");
  // Home and End belong to the text in the field.
  assert.equal(await press(input, "Home"), false);
  assert.equal(active(), "Settings");

  assert.equal(await press(input, "Enter"), true);
  assert.deepEqual(
    onSelect.mock.calls.map((args) => args),
    [["Settings"]],
  );
  // Enter that confirms an input method's composition is not a choice.
  await press(input, "Enter", { isComposing: true });
  assert.equal(onSelect.mock.calls.length, 1);
  // Safari can deliver it after compositionend, with isComposing false but the keyCode of a composition key.
  await press(input, "Enter", { keyCode: 229 });
  assert.equal(onSelect.mock.calls.length, 1);

  // A click chooses too; a disabled option does not.
  await click(one('[role="option"][aria-disabled="true"]'));
  assert.equal(onSelect.mock.calls.length, 1);
  await click([...document.querySelectorAll('[role="option"]')][1]!);
  assert.deepEqual(onSelect.mock.calls.at(-1), ["Archive"]);
});

test("typing in a Command filters by value and keywords, and says so when nothing matches", async () => {
  const onSearchChange = vi.fn();
  const onSelect = vi.fn();
  await mount(palette({ onSearchChange }, onSelect));
  const input = one<HTMLInputElement>('[role="combobox"]');
  // An option the search leaves out stays in the list, hidden.
  const options = () => texts('[role="option"]:not([hidden])');
  const active = () => document.getElementById(input.getAttribute("aria-activedescendant") ?? "")?.textContent;
  const status = one('[role="status"]');
  assert.equal(status.textContent, "");

  await press(input, "ArrowDown");
  await type(input, "s");
  assert.deepEqual(options(), ["Compose", "Settings"]);
  assert.equal(active(), "Compose", "a new search starts from the first match");
  assert.equal(document.querySelector('[data-slot="command-separator"]') === null, true);

  await type(input, "WRITE");
  assert.deepEqual(options(), ["Compose"], "a keyword, whatever the case");
  await type(input, "set  ings");
  assert.deepEqual(options(), ["Settings"], "every word, in any order");
  assert.deepEqual(onSearchChange.mock.calls.at(-1)?.slice(0, 1), ["set  ings"]);

  await type(input, "zzz");
  assert.deepEqual(options(), []);
  assert.equal(input.getAttribute("aria-activedescendant"), null);
  // The message arrives in a status region that was already there, outside the listbox.
  assert.equal(status.textContent, "No command matches");
  assert.equal(status.closest('[role="listbox"]') === null, true);
  await press(input, "Enter");
  assert.equal(onSelect.mock.calls.length, 0, "Enter with nothing to choose chooses nothing");

  await type(input, "");
  assert.equal(options().length, 4);
  assert.equal(status.textContent, "");
});

test("a Command with no options shows CommandEmpty from its first render, and as its items come and go", async () => {
  const list = (items: string[]) => (
    <Command>
      <CommandInput label="Search mailboxes" />
      <CommandList aria-label="Mailboxes">
        {items.map((item) => (
          <CommandItem key={item} value={item}>
            {item}
          </CommandItem>
        ))}
      </CommandList>
      <CommandEmpty>No mailboxes yet</CommandEmpty>
    </Command>
  );
  const empty = () => one('[data-slot="command-empty"]').textContent;
  const { rerender } = await mount(list([]));
  assert.equal(empty(), "No mailboxes yet");
  await rerender(list(["ada@example.com"]));
  assert.equal(empty(), "");
  await rerender(list([]));
  assert.equal(empty(), "No mailboxes yet");
});

test("a Command given a ref hands it the root, and still highlights its options and shows CommandEmpty", async () => {
  const ref = { current: null as HTMLDivElement | null };
  const list = (items: string[]) => (
    <Command ref={ref}>
      <CommandInput label="Search mailboxes" />
      <CommandList aria-label="Mailboxes">
        {items.map((item) => (
          <CommandItem key={item} value={item}>
            {item}
          </CommandItem>
        ))}
      </CommandList>
      <CommandEmpty>No mailboxes yet</CommandEmpty>
    </Command>
  );
  const { rerender } = await mount(list(["ada@example.com", "bob@example.com"]));
  assert.equal(ref.current?.dataset.slot, "command");
  const input = one<HTMLInputElement>('input[role="combobox"]');
  const active = () => document.getElementById(input.getAttribute("aria-activedescendant") ?? "")?.textContent;
  assert.equal(active(), "ada@example.com");
  await press(input, "ArrowDown");
  assert.equal(active(), "bob@example.com");
  await rerender(list([]));
  assert.equal(one('[data-slot="command-empty"]').textContent, "No mailboxes yet");
});

test("a Command that does not filter shows what the page renders, and takes another rule", async () => {
  const { rerender } = await mount(palette({ shouldFilter: false, search: "zzz", onSearchChange: () => {} }));
  assert.equal(texts('[role="option"]').length, 4);
  assert.equal(one<HTMLInputElement>('[role="combobox"]').value, "zzz");

  await rerender(
    palette({ search: "arch", onSearchChange: () => {}, filter: ({ value }, search) => value.startsWith(search) }),
  );
  assert.deepEqual(texts('[role="option"]:not([hidden])'), []);
  await rerender(
    palette({ search: "Arch", onSearchChange: () => {}, filter: ({ value }, search) => value.startsWith(search) }),
  );
  assert.deepEqual(texts('[role="option"]:not([hidden])'), ["Archive"]);
});

test("two Command options of one value each run their own onSelect", async () => {
  const first = vi.fn();
  const second = vi.fn();
  await mount(
    <Command>
      <CommandInput label="Search people" />
      <CommandList>
        <CommandItem value="Alex Chen" onSelect={first}>
          Alex Chen · alex@one.example
        </CommandItem>
        <CommandItem value="Alex Chen" onSelect={second}>
          Alex Chen · alex@two.example
        </CommandItem>
      </CommandList>
    </Command>,
  );
  const [firstOption, two] = [...document.querySelectorAll<HTMLElement>('[role="option"]')];
  assert.ok(firstOption && two);
  assert.notEqual(firstOption.id, two.id);
  await click(two);
  assert.equal(second.mock.calls.length, 1);
  assert.equal(first.mock.calls.length, 0);
  await click(firstOption);
  assert.equal(first.mock.calls.length, 1);
  assert.equal(second.mock.calls.length, 1);
});

const regions = [
  { value: "eu-central", label: "Frankfurt", keywords: ["Germany"] },
  { value: "us-west", label: "Oregon", keywords: ["America"] },
  { value: "us-east", label: "Virginia", keywords: ["America"] },
  { value: "sa-east", label: "São Paulo", disabled: true },
];
const comboboxProps = {
  options: regions,
  placeholder: "Choose a region",
  searchLabel: "Search regions",
  emptyMessage: "No region matches",
};
const trigger = () => one<HTMLButtonElement>('[data-slot="combobox-trigger"]');

test("a Combobox is a button that opens a search field over a listbox, and submits its value", async () => {
  const onValueChange = vi.fn();
  const { container } = await mount(
    <form>
      <Combobox {...comboboxProps} name="region" defaultValue="us-west" onValueChange={onValueChange} id="region" />
    </form>,
  );
  const form = one<HTMLFormElement>("form", container);
  assert.equal(trigger().id, "region");
  // A combobox whose popup is a dialog: its value, the chosen option, is read after its name.
  assert.equal(trigger().getAttribute("role"), "combobox");
  assert.equal(trigger().getAttribute("aria-haspopup"), "dialog");
  assert.equal(trigger().getAttribute("aria-expanded"), "false");
  assert.equal(trigger().textContent, "Oregon");
  assert.equal(new FormData(form).get("region"), "us-west");
  assert.equal(document.querySelector('[role="listbox"]') === null, true);

  await click(trigger());
  assert.equal(trigger().getAttribute("aria-expanded"), "true");
  const dialog = one('[role="dialog"]');
  assert.equal(dialog.getAttribute("aria-label"), "Search regions");
  assert.equal(trigger().getAttribute("aria-controls"), dialog.id);
  const input = one<HTMLInputElement>('input[role="combobox"]', dialog);
  assert.equal(input.getAttribute("aria-label"), "Search regions");
  assert.equal(input.getAttribute("aria-controls"), one('[role="listbox"]', dialog).id);
  // The chosen option is the selected one, and the highlight starts on it.
  assert.deepEqual(texts('[role="option"][aria-selected="true"]'), ["Oregon"]);
  assert.equal(document.getElementById(input.getAttribute("aria-activedescendant")!)?.textContent, "Oregon");

  await type(input, "america");
  assert.deepEqual(texts('[role="option"]:not([hidden])'), ["Oregon", "Virginia"]);
  await press(input, "ArrowDown");
  await press(input, "Enter");
  assert.deepEqual(
    onValueChange.mock.calls.map(([value]) => [value]),
    [["us-east"]],
  );
  assert.equal(document.querySelector('[role="dialog"]') === null, true, "choosing closes the popover");
  assert.equal(trigger().textContent, "Virginia");
  assert.equal(new FormData(form).get("region"), "us-east");
});

test("a Combobox shows its placeholder and empty message, and clears only when clearable", async () => {
  const onValueChange = vi.fn();
  const combobox = (clearable: boolean) => (
    <Combobox {...comboboxProps} clearable={clearable} onValueChange={onValueChange} aria-label="Region" />
  );
  const { rerender } = await mount(combobox(false));
  assert.equal(trigger().textContent, "Choose a region");
  assert.ok(trigger().hasAttribute("data-placeholder"));

  await click(trigger());
  await type(one<HTMLInputElement>('input[role="combobox"]'), "zzz");
  assert.equal(one('[role="status"]').textContent, "No region matches");
  await type(one<HTMLInputElement>('input[role="combobox"]'), "");
  assert.equal(one('[role="option"][aria-disabled="true"]').textContent, "São Paulo");
  await click(one('[role="option"]'));
  assert.equal(trigger().textContent, "Frankfurt");

  // Choosing the chosen option again keeps it and reports nothing.
  await click(trigger());
  await click(one('[role="option"]'));
  assert.equal(trigger().textContent, "Frankfurt");
  assert.deepEqual(
    onValueChange.mock.calls.map(([value]) => [value]),
    [["eu-central"]],
  );

  await rerender(combobox(true));
  await click(trigger());
  await click(one('[role="option"]'));
  assert.equal(trigger().textContent, "Choose a region");
  assert.deepEqual(onValueChange.mock.calls.at(-1)?.slice(0, 1), [null]);
});

const calendarProps = { locale: "en-GB", previousLabel: "Previous month", nextLabel: "Next month" };
const day = (date: string) => one<HTMLElement>(`[data-slot="calendar-day"][data-value="${date}"]`);
const caption = () => one('[data-slot="calendar-heading"]').textContent;
const focusedDay = () => (document.activeElement as HTMLElement | null)?.dataset.value;

test("a Calendar is a grid named by its month, with one tab stop and every day named in full", async () => {
  const { container } = await mount(<Calendar {...calendarProps} today="2026-11-10" defaultValue="2026-11-18" />);
  const grid = one('[role="grid"]', container);
  assert.equal(grid.getAttribute("aria-label"), "November 2026");
  assert.equal(one('[data-slot="calendar-heading"]').getAttribute("aria-live"), "polite");
  assert.deepEqual(
    [...grid.querySelectorAll("th")].map((th) => [th.getAttribute("scope"), th.getAttribute("aria-label")]),
    ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((name) => ["col", name]),
  );
  // Six weeks whatever the month, so the height never changes.
  assert.equal(grid.querySelectorAll("tbody tr").length, 6);
  assert.equal(grid.querySelectorAll('[role="gridcell"]').length, 42);
  const days = [...grid.querySelectorAll<HTMLElement>('[data-slot="calendar-day"]:not([data-outside])')];
  assert.equal(days.length, 30);

  // The full date, as the locale writes it (the comma depends on the ICU release).
  assert.match(day("2026-11-18").getAttribute("aria-label")!, /^Wednesday,? 18 November 2026$/);
  assert.equal(day("2026-11-18").getAttribute("aria-selected"), "true");
  assert.equal(grid.querySelectorAll('[aria-selected="true"]').length, 1);
  assert.equal(day("2026-11-10").getAttribute("aria-current"), "date");
  assert.equal(grid.querySelectorAll("[aria-current]").length, 1);
  assert.deepEqual(
    days.filter(({ tabIndex }) => tabIndex === 0).map(({ dataset }) => dataset.value),
    ["2026-11-18"],
  );
  assert.ok(one('button[aria-label="Previous month"]', container));
  assert.ok(one('button[aria-label="Next month"]', container));
});

test("a Calendar moves by day, week, month and year from the keyboard, turning the page at the edges", async () => {
  const onMonthChange = vi.fn();
  await mount(
    <Calendar {...calendarProps} today="2026-11-10" defaultValue="2026-11-18" onMonthChange={onMonthChange} />,
  );
  const go = async (key: string, init?: KeyboardEventInit) => {
    assert.equal(await press(document.activeElement!, key, init), true, key);
    return focusedDay();
  };
  await act(async () => day("2026-11-18").focus());

  assert.equal(await go("ArrowRight"), "2026-11-19");
  assert.equal(await go("ArrowLeft"), "2026-11-18");
  assert.equal(await go("ArrowDown"), "2026-11-25");
  assert.equal(await go("ArrowUp"), "2026-11-18");
  // The week runs Monday to Sunday unless told otherwise.
  assert.equal(await go("Home"), "2026-11-16");
  assert.equal(await go("End"), "2026-11-22");
  assert.equal(day("2026-11-22").tabIndex, 0, "the tab stop follows");
  assert.equal(day("2026-11-18").tabIndex, -1);

  assert.equal(await go("PageDown"), "2026-12-22");
  assert.equal(caption(), "December 2026");
  assert.equal(await go("PageUp", { shiftKey: true }), "2025-12-22");
  assert.equal(await go("PageDown", { shiftKey: true }), "2026-12-22");
  assert.equal(await go("PageUp"), "2026-11-22");
  // Past the last row is the next month.
  await act(async () => day("2026-11-30").focus());
  assert.equal(await go("ArrowDown"), "2026-12-07");
  assert.equal(caption(), "December 2026");
  assert.deepEqual(onMonthChange.mock.calls.at(-1)?.slice(0, 1), ["2026-12"]);
  // Other keys are left to the page.
  assert.equal(await press(document.activeElement!, "a"), false);
});

test("a Calendar leaves the focus alone after a key that moved nowhere", async () => {
  const calendar = () => (
    <>
      <Calendar {...calendarProps} today="2026-11-10" defaultValue="2026-11-18" min="2026-11-16" />
      <input aria-label="Elsewhere" />
    </>
  );
  const { rerender } = await mount(calendar());
  await act(async () => day("2026-11-16").focus());
  // Home on the first day of the week, twice: the second changes nothing, and so does a step back past `min`.
  await press(document.activeElement!, "Home");
  await press(document.activeElement!, "Home");
  await press(document.activeElement!, "ArrowLeft");
  assert.equal(focusedDay(), "2026-11-16");

  const elsewhere = one<HTMLInputElement>('input[aria-label="Elsewhere"]');
  await act(async () => elsewhere.focus());
  await rerender(calendar());
  assert.equal(document.activeElement, elsewhere, "a later render does not pull the focus back into the grid");
});

test("a Calendar chooses on click, and keeps days outside its range unavailable but reachable", async () => {
  const onValueChange = vi.fn();
  await mount(
    <Calendar
      {...calendarProps}
      today="2026-11-10"
      min="2026-11-03"
      max="2026-12-15"
      isDateDisabled={(date) => date === "2026-11-12"}
      onValueChange={onValueChange}
    />,
  );
  await click(day("2026-11-11"));
  assert.deepEqual(
    onValueChange.mock.calls.map(([value]) => [value]),
    [["2026-11-11"]],
  );
  assert.equal(day("2026-11-11").closest("td")!.getAttribute("aria-selected"), "true");

  for (const date of ["2026-11-02", "2026-11-12"]) {
    assert.equal(day(date).getAttribute("aria-disabled"), "true", date);
    await click(day(date));
  }
  // A day `isDateDisabled` names stays focusable, so the arrows are never trapped and it is announced; the keyboard
  // never reaches a day past min or max.
  assert.equal(day("2026-11-12").hasAttribute("tabindex"), true);
  assert.equal(onValueChange.mock.calls.length, 1);

  // The keyboard stops at the first and last day, and the month buttons at their months.
  await act(async () => day("2026-11-04").focus());
  await press(document.activeElement!, "ArrowUp");
  assert.equal(focusedDay(), "2026-11-03");
  assert.equal(one('button[aria-label="Previous month"]').getAttribute("aria-disabled") === "true", true);
  await click(one('button[aria-label="Next month"]'));
  assert.equal(caption(), "December 2026");
  assert.equal(one('button[aria-label="Next month"]').getAttribute("aria-disabled") === "true", true);
  assert.equal(day("2026-12-16").getAttribute("aria-disabled"), "true");
});

test("a Calendar speaks the locale it is given and starts the week where it is told", async () => {
  const { rerender } = await mount(
    <Calendar locale="de-DE" previousLabel="Vorheriger Monat" nextLabel="Nächster Monat" defaultMonth="2026-03" />,
  );
  assert.equal(caption(), "März 2026");
  assert.equal(one("th").getAttribute("aria-label"), "Montag");
  assert.equal(day("2026-03-01").getAttribute("aria-label"), "Sonntag, 1. März 2026");
  assert.ok(one('button[aria-label="Nächster Monat"]'));

  await rerender(<Calendar key="us" {...calendarProps} locale="en-US" weekStartsOn={0} month="2026-03" />);
  assert.equal(one("th").getAttribute("aria-label"), "Sunday");
  // March 2026 starts on a Sunday: with Sunday first, the 1st leads the grid.
  assert.equal(one("tbody td").textContent, "1");
  await rerender(<Calendar key="ar" {...calendarProps} locale="ar-EG" month="2026-03" />);
  assert.equal(day("2026-03-15").textContent, "١٥");
});

test("a Calendar marks the browser's today when the page passes none", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 10, 10, 9) });
  await mount(<Calendar {...calendarProps} />);
  vi.useRealTimers();
  assert.equal(caption(), "November 2026");
  assert.equal(day("2026-11-10").getAttribute("aria-current"), "date");
  assert.equal(day("2026-11-10").tabIndex, 0);
});

const datePickerProps = {
  ...calendarProps,
  calendarLabel: "Choose a renewal date",
  today: "2026-11-10",
};
const dateTrigger = () => one<HTMLButtonElement>('[data-slot="date-picker-trigger"]');
/**
 * A date typed into a DatePicker field and the field left, the way a person does it: UI SDK reads the text when the
 * focus goes, so a half-typed date never reaches the page.
 */
const enter = async (input: HTMLInputElement, text: string) => {
  await act(async () => input.focus());
  await type(input, text);
  await act(async () => input.blur());
};
/** The typed field of a DatePicker, which shows the date the way the locale writes it. */
const dateInput = () => one<HTMLInputElement>('[data-slot="date-picker-input"]');

test("the calendar dates are plain text and never drift across a time zone or a short month", () => {
  assert.equal(parseISODate("2026-02-30"), undefined);
  assert.equal(parseISODate("10/11/2026"), undefined);
  assert.equal(parseISODate(null), undefined);
  assert.equal(parseISODate("2026-11-10")?.toISOString(), "2026-11-10T00:00:00.000Z");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2024-03-01", -1), "2024-02-29");
  // A daylight-saving change does not make a day 23 hours long here.
  assert.equal(addDays("2026-03-28", 2), "2026-03-30");
  assert.equal(addMonths("2026-01-31", 1), "2026-02-28");
  assert.equal(addMonths("2024-02-29", 12), "2025-02-28");
  assert.equal(addMonths("2026-11-18", -11), "2025-12-18");
  assert.equal(clampDate("2026-11-01", "2026-11-03", "2026-11-20"), "2026-11-03");
  assert.equal(clampDate("2026-11-30", "2026-11-03", "2026-11-20"), "2026-11-20");
  assert.equal(clampDate("2026-11-10"), "2026-11-10");
  assert.deepEqual(orderRange("2026-11-18", "2026-11-12"), { from: "2026-11-12", to: "2026-11-18" });
  assert.deepEqual(orderRange("2026-11-12", "2026-11-12"), { from: "2026-11-12", to: "2026-11-12" });
  const grid = monthGrid("2026-11", 1);
  assert.equal(grid.length, 42);
  assert.deepEqual([grid[0], grid[6], grid[41]], ["2026-10-26", "2026-11-01", "2026-12-06"]);
  assert.equal(monthGrid("2026-11", 0)[0], "2026-11-01");
});

test("month arithmetic keeps a year below 100 instead of moving it to the 1900s", () => {
  assert.equal(addMonths("0099-05-10", 1), "0099-06-10");
  assert.equal(addMonths("0099-12-31", 2), "0100-02-28");
  assert.equal(addMonths("0001-03-31", -1), "0001-02-28");
});

test("a read-only InputOTP ignores a paste, as it ignores typing", async () => {
  const onValueChange = vi.fn();
  const onComplete = vi.fn();
  const { container } = await mount(
    <InputOTP defaultValue="111111" readOnly aria-label="Code" onValueChange={onValueChange} onComplete={onComplete} />,
  );
  const input = one<HTMLInputElement>("input", container);
  const event = new Event("paste", { bubbles: true, cancelable: true });
  Object.defineProperty(event, "clipboardData", { value: { getData: () => "987654" } });
  await act(async () => void input.dispatchEvent(event));
  assert.equal(input.value, "111111");
  assert.equal(onValueChange.mock.calls.length, 0);
  assert.equal(onComplete.mock.calls.length, 0);
});

test("a Calendar names its Gregorian grid in Gregorian words, whatever calendar the locale prefers", async () => {
  await mount(<Calendar {...calendarProps} locale="fa-IR" month="2026-11" today="2026-11-10" />);
  const gregorian = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("fa-IR", { timeZone: "UTC", calendar: "gregory", ...options }).format(
      new Date("2026-11-01T00:00:00Z"),
    );
  const persian = new Intl.DateTimeFormat("fa-IR", { timeZone: "UTC", month: "long", year: "numeric" }).format(
    new Date("2026-11-01T00:00:00Z"),
  );
  assert.equal(caption(), gregorian({ month: "long", year: "numeric" }));
  assert.notEqual(caption(), persian);
  assert.equal(day("2026-11-01").getAttribute("aria-label"), gregorian({ dateStyle: "full" }));
});

test("a form reset puts an uncontrolled Combobox and DatePicker back on their defaults", async () => {
  const { container } = await mount(
    <form>
      <Combobox {...comboboxProps} name="region" defaultValue="us-west" />
      <DatePicker {...datePickerProps} name="renewal" defaultValue="2026-11-18" />
    </form>,
  );
  const form = one<HTMLFormElement>("form", container);
  await click(trigger());
  const input = one<HTMLInputElement>('[role="dialog"] input[role="combobox"]');
  await type(input, "america");
  await press(input, "ArrowDown");
  await press(input, "Enter");
  assert.equal(new FormData(form).get("region"), "us-east");
  // Or the focus the closed combobox hands back lands after the calendar has taken it.
  await settle();

  await enter(dateInput(), "19/11/2026");
  assert.equal(new FormData(form).get("renewal"), "2026-11-19");

  await reset(form);
  assert.equal(new FormData(form).get("region"), "us-west");
  assert.equal(trigger().textContent, "Oregon");
  assert.equal(new FormData(form).get("renewal"), "2026-11-18");
  assert.equal(dateInput().value, "18/11/2026");
});

test("a cancelled form reset leaves a Combobox and a DatePicker alone, as a browser leaves a native field", async () => {
  const fields = (cancel: boolean) => (
    <form
      onReset={(event) => {
        if (cancel) event.preventDefault();
      }}
    >
      <Combobox {...comboboxProps} name="region" defaultValue="us-west" />
      <DatePicker {...datePickerProps} name="renewal" defaultValue="2026-11-18" />
      <button type="reset">Reset</button>
    </form>
  );
  const { container, rerender } = await mount(fields(true));
  const form = one<HTMLFormElement>("form", container);
  // Only the registry's fields: happy-dom resets native ones before it dispatches the event, cancelled or not.
  const submitted = () => ["region", "renewal"].map((name) => new FormData(form).get(name));

  await click(trigger());
  const input = one<HTMLInputElement>('[role="dialog"] input[role="combobox"]');
  await type(input, "america");
  await press(input, "ArrowDown");
  await press(input, "Enter");
  await settle();
  await enter(dateInput(), "19/11/2026");
  await settle();
  assert.deepEqual(submitted(), ["us-east", "2026-11-19"]);

  // The page says no in React's onReset, which runs after the form's own listeners: nothing may have moved by then.
  await reset(form);
  await settle();
  assert.deepEqual(submitted(), ["us-east", "2026-11-19"]);
  assert.equal(trigger().textContent, "Virginia");
  // The date's own text is left out: happy-dom puts a native input back even when the reset is cancelled, which a
  // browser does not (checked in Chromium).
  // The same from a reset button.
  await click(one('button[type="reset"]', container));
  await settle();
  assert.deepEqual(submitted(), ["us-east", "2026-11-19"]);

  // A reset that goes through takes both back.
  await rerender(fields(false));
  await click(one('button[type="reset"]', container));
  await settle();
  await settle();
  assert.deepEqual(submitted(), ["us-west", "2026-11-18"]);
  assert.equal(trigger().textContent, "Oregon");
  assert.equal(dateInput().value, "18/11/2026");
});

const selectedDays = () =>
  [...document.querySelectorAll<HTMLElement>('[data-slot="calendar-day"][aria-selected="true"]')].map(
    ({ dataset }) => dataset.value,
  );
const previewDays = () =>
  [...document.querySelectorAll<HTMLElement>('[data-slot="calendar-day"][data-preview]')].map(
    ({ dataset }) => dataset.value,
  );
/** Where a day sits in a range, from UI SDK's attributes: a range of one day is a single day, with no band. */
const place = (cell: HTMLElement) => {
  const start = cell.hasAttribute("data-range-start");
  const end = cell.hasAttribute("data-range-end");
  if (start && end) return undefined;
  return start ? "start" : end ? "end" : cell.hasAttribute("data-range-middle") ? "middle" : undefined;
};
const lastRange = (spy: { mock: { calls: unknown[][] } }) => spy.mock.calls.at(-1)?.[0];

test("a range Calendar takes its two ends in either order, and marks every day between them selected", async () => {
  const onValueChange = vi.fn();
  await mount(<Calendar {...calendarProps} mode="range" today="2026-11-10" onValueChange={onValueChange} />);
  const grid = one('[role="grid"]');
  assert.equal(grid.getAttribute("aria-multiselectable"), "true");
  assert.deepEqual(selectedDays(), []);

  await click(day("2026-11-18"));
  assert.deepEqual(lastRange(onValueChange), { from: "2026-11-18", to: null });
  assert.deepEqual(selectedDays(), ["2026-11-18"]);
  // The second end may come before the first: the range is handed back in order.
  await click(day("2026-11-16"));
  assert.deepEqual(lastRange(onValueChange), { from: "2026-11-16", to: "2026-11-18" });
  assert.deepEqual(selectedDays(), ["2026-11-16", "2026-11-17", "2026-11-18"]);
  // The ends are the highlighter, the day between them the band.
  assert.deepEqual(
    ["2026-11-16", "2026-11-17", "2026-11-18"].map((date) => place(day(date))),
    ["start", "middle", "end"],
  );
  assert.equal(place(day("2026-11-15")), undefined);

  // A third choice starts over, and the same day twice is a range of one day.
  await click(day("2026-11-24"));
  assert.deepEqual(lastRange(onValueChange), { from: "2026-11-24", to: null });
  assert.deepEqual(selectedDays(), ["2026-11-24"]);
  await click(day("2026-11-24"));
  assert.deepEqual(lastRange(onValueChange), { from: "2026-11-24", to: "2026-11-24" });
  assert.deepEqual(selectedDays(), ["2026-11-24"]);
  assert.equal(place(day("2026-11-24")), undefined);
  assert.equal(onValueChange.mock.calls.length, 4);
});

test("a range Calendar previews the range under the pointer and under the keyboard focus", async () => {
  const onValueChange = vi.fn();
  await mount(
    <Calendar
      {...calendarProps}
      mode="range"
      today="2026-11-10"
      isDateDisabled={(date) => date === "2026-11-21"}
      onValueChange={onValueChange}
    />,
  );
  // Nothing to preview before the first end is chosen.
  await hover(day("2026-11-12"));
  assert.deepEqual(previewDays(), []);

  await click(day("2026-11-18"));
  await hover(day("2026-11-20"));
  // The preview runs from the chosen end to the day under the pointer.
  assert.deepEqual(previewDays(), ["2026-11-18", "2026-11-19", "2026-11-20"]);
  assert.deepEqual(
    ["2026-11-18", "2026-11-19", "2026-11-20"].map((date) => place(day(date))),
    ["start", "middle", "end"],
  );
  // A preview is not a choice: nothing was reported past the first end.
  assert.equal(onValueChange.mock.calls.length, 1);
  // Backwards too.
  await hover(day("2026-11-16"));
  assert.deepEqual(previewDays(), ["2026-11-16", "2026-11-17", "2026-11-18"]);
  assert.equal(place(day("2026-11-18")), "end");
  // The preview stays on the last day the pointer was over when it leaves the grid, until the focus or the pointer
  // moves it again.

  // From the keyboard the preview follows the focus, across the turn of a page, and the choice closes the range.
  await act(async () => day("2026-11-18").focus());
  await press(document.activeElement!, "ArrowRight");
  assert.deepEqual(previewDays(), ["2026-11-18", "2026-11-19"]);
  await press(document.activeElement!, "ArrowDown");
  assert.equal(focusedDay(), "2026-11-26");
  assert.equal(previewDays().length, 9);
  await press(document.activeElement!, "PageDown");
  assert.equal(focusedDay(), "2026-12-26");
  assert.equal(caption(), "December 2026");
  // The band runs on through the day of November that fills December's first row.
  assert.deepEqual([previewDays()[0], previewDays().at(-1)], ["2026-11-30", "2026-12-26"]);
  await click(document.activeElement!);
  assert.deepEqual(lastRange(onValueChange), { from: "2026-11-18", to: "2026-12-26" });
  assert.deepEqual(previewDays(), []);
  assert.equal(selectedDays().length, 26, "the days of the range in December");
  // The band runs on through the days of the neighbouring months that fill the first and last rows.
  const fillers = () => [...document.querySelectorAll<HTMLElement>("[data-outside][data-selected]")];
  assert.equal(fillers().length, 1, "November 30 in December's first row");
  await click(one('button[aria-label="Previous month"]'));
  assert.equal(fillers().length, 6, "December 1 to 6 in November's last row");
});

test("a range Calendar keeps to min, max and the days that cannot be chosen, for both ends", async () => {
  const onValueChange = vi.fn();
  await mount(
    <Calendar
      {...calendarProps}
      mode="range"
      today="2026-11-10"
      min="2026-11-03"
      max="2026-11-27"
      isDateDisabled={(date) => date === "2026-11-12"}
      onValueChange={onValueChange}
    />,
  );
  for (const date of ["2026-11-02", "2026-11-12", "2026-11-28"]) await click(day(date));
  assert.equal(onValueChange.mock.calls.length, 0);
  await click(day("2026-11-10"));
  for (const date of ["2026-11-12", "2026-11-28"]) await click(day(date));
  assert.deepEqual(lastRange(onValueChange), { from: "2026-11-10", to: null });
  // The keyboard stops at the last day, and a range may run across a day that cannot be an end.
  await act(async () => day("2026-11-24").focus());
  await press(document.activeElement!, "ArrowDown");
  assert.equal(focusedDay(), "2026-11-27");
  await click(document.activeElement!);
  assert.deepEqual(lastRange(onValueChange), { from: "2026-11-10", to: "2026-11-27" });
  assert.equal(day("2026-11-12").getAttribute("aria-disabled"), "true");
  assert.equal(day("2026-11-12").closest("td")!.getAttribute("aria-selected"), "true");
});

test("a controlled range Calendar shows what its owner holds, and opens on the month of its start", async () => {
  const onValueChange = vi.fn();
  const { rerender } = await mount(
    <Calendar
      {...calendarProps}
      mode="range"
      value={{ from: "2026-03-30", to: "2026-04-02" }}
      onValueChange={onValueChange}
    />,
  );
  assert.equal(caption(), "March 2026");
  assert.deepEqual(selectedDays(), ["2026-03-30", "2026-03-31"]);
  assert.equal(day("2026-03-30").tabIndex, 0);
  await click(day("2026-03-10"));
  assert.deepEqual(lastRange(onValueChange), { from: "2026-03-10", to: null });
  // The new first end shows while the second is chosen; the owner's range comes back with its next value.
  assert.deepEqual(selectedDays(), ["2026-03-10"]);
  await rerender(<Calendar key="cleared" {...calendarProps} mode="range" value={null} month="2026-03" />);
  assert.deepEqual(selectedDays(), []);
});

const jumpProps = { ...calendarProps, monthLabel: "Month", yearLabel: "Year" };
const monthList = () => one<HTMLSelectElement>('select[aria-label="Month"]');
const yearList = () => one<HTMLSelectElement>('select[aria-label="Year"]');

test("a Calendar with month and year names jumps to any month from two lists, at the same height", async () => {
  const onMonthChange = vi.fn();
  const { container, rerender } = await mount(
    <Calendar {...jumpProps} today="2026-11-10" defaultValue="2026-11-18" onMonthChange={onMonthChange} />,
  );
  assert.deepEqual(
    [...monthList().options].map(({ textContent }) => textContent),
    "January February March April May June July August September October November December".split(" "),
  );
  assert.equal(monthList().value, "11");
  assert.equal(yearList().value, "2026");
  // Ten years either side of the one on show while nothing bounds them.
  assert.deepEqual(
    [yearList().options[0]!.textContent, yearList().options.length, yearList().options[20]!.textContent],
    ["2016", 21, "2036"],
  );
  // The month's name is still there for the grid and for the announcement, out of sight.
  const name = one('[data-slot="calendar-heading"]', container);
  assert.equal(name.textContent, "November 2026");
  assert.equal(name.getAttribute("aria-live"), "polite");
  assert.match(name.className, /\bsr-only\b/);
  assert.equal(one('[role="grid"]').getAttribute("aria-label"), "November 2026");

  await choose(monthList(), "2");
  assert.equal(caption(), "February 2026");
  assert.deepEqual(onMonthChange.mock.calls.at(-1)?.slice(0, 1), ["2026-02"]);
  await choose(yearList(), "2031");
  assert.equal(caption(), "February 2031");
  assert.equal(yearList().options[0]!.textContent, "2021", "the list moves with the year on show");
  // February 2031 fits four weeks exactly, and still takes six rows.
  assert.equal(day("2031-02-01").closest("tr")!.querySelector("td")!.textContent, "27");
  assert.equal(document.querySelectorAll("tbody tr").length, 6);
  assert.equal(document.querySelectorAll('[role="gridcell"]').length, 42);
  // The month buttons keep the lists in step.
  await click(one('button[aria-label="Next month"]'));
  assert.equal(monthList().value, "3");

  // Without the names the caption is the month's name, and there are no lists.
  await rerender(<Calendar key="plain" {...calendarProps} defaultMonth="2026-11" />);
  assert.equal(container.querySelector("select") === null, true);
  assert.doesNotMatch(one('[data-slot="calendar-heading"]', container).className, /sr-only/);
});

test("the lists of a Calendar keep to min and max, and speak the locale", async () => {
  const { rerender } = await mount(
    <Calendar {...jumpProps} today="2026-11-10" defaultMonth="2026-11" min="2025-03-15" max="2027-02-10" />,
  );
  assert.deepEqual(
    [...yearList().options].map(({ value }) => value),
    ["2025", "2026", "2027"],
  );
  assert.equal([...monthList().options].filter(({ disabled }) => disabled).length, 0);
  // A year whose same month is out of reach stops at the nearest month inside.
  await choose(yearList(), "2027");
  assert.equal(caption(), "February 2027");
  assert.deepEqual(
    [...monthList().options].filter(({ disabled }) => !disabled).map(({ value }) => value),
    ["1", "2"],
  );
  await choose(yearList(), "2025");
  assert.equal(caption(), "March 2025");
  assert.deepEqual(
    [...monthList().options].filter(({ disabled }) => disabled).map(({ value }) => value),
    ["1", "2"],
  );

  await rerender(
    <Calendar
      key="de"
      locale="de-DE"
      previousLabel="Vorheriger Monat"
      nextLabel="Nächster Monat"
      monthLabel="Monat"
      yearLabel="Jahr"
      mode="range"
      month="2026-03"
    />,
  );
  assert.equal(one<HTMLSelectElement>('select[aria-label="Monat"]').selectedOptions[0]!.textContent, "März");
  assert.ok(one('select[aria-label="Jahr"]'));
});

const rangePickerProps = {
  ...calendarProps,
  calendarLabel: "Choose a period",
  fromLabel: "From",
  toLabel: "To",
  today: "2026-11-10",
};
const field = (label: string) => one<HTMLInputElement>(`input[aria-label="${label}"]`);
const period = (form: HTMLFormElement) => [new FormData(form).get("from"), new FormData(form).get("to")];

test("a DatePicker takes a typed date, submits it as ISO text and hands it to the page", async () => {
  const onValueChange = vi.fn();
  const { container } = await mount(
    <form>
      <DatePicker {...datePickerProps} name="renewal" aria-label="Renewal" onValueChange={onValueChange} />
    </form>,
  );
  const form = one<HTMLFormElement>("form", container);
  assert.equal(dateInput().value, "");
  assert.equal(new FormData(form).get("renewal"), "");

  await enter(dateInput(), "19/11/2026");
  assert.equal(new FormData(form).get("renewal"), "2026-11-19");
  assert.deepEqual(onValueChange.mock.calls.at(-1), ["2026-11-19"]);

  await enter(dateInput(), "");
  assert.equal(new FormData(form).get("renewal"), "");
  assert.deepEqual(onValueChange.mock.calls.at(-1), [""]);
});

test("a DatePicker's calendar button opens the month of its date, and a day chosen there fills the field", async () => {
  const onValueChange = vi.fn();
  await mount(
    <DatePicker {...datePickerProps} defaultValue="2026-11-18" aria-label="Renewal" onValueChange={onValueChange} />,
  );
  assert.equal(dateTrigger().getAttribute("aria-label"), "Choose a renewal date");
  await click(dateTrigger());
  assert.equal(dateTrigger().getAttribute("aria-expanded"), "true");
  assert.equal(caption(), "November 2026");
  assert.deepEqual(selectedDays(), ["2026-11-18"]);

  await click(day("2026-11-24"));
  await settle();
  assert.equal(dateInput().value, "24/11/2026");
  assert.deepEqual(onValueChange.mock.calls.at(-1), ["2026-11-24"]);
  assert.equal(dateTrigger().getAttribute("aria-expanded"), "false");
});

test("a clearable DatePicker empties from the button under its calendar", async () => {
  const onValueChange = vi.fn();
  await mount(
    <DatePicker
      {...datePickerProps}
      defaultValue="2026-11-18"
      clearable
      clearLabel="No date"
      aria-label="Renewal"
      onValueChange={onValueChange}
    />,
  );
  await click(dateTrigger());
  await click(
    [...one('[data-slot="date-picker-content"]').querySelectorAll("button")].find(
      (button) => button.textContent === "No date",
    )!,
  );
  await settle();
  assert.equal(dateInput().value, "");
  assert.deepEqual(onValueChange.mock.calls.at(-1), [""]);
});

test("a DateRangePicker names its two fields, submits both ends and hands back both or nothing", async () => {
  const onValueChange = vi.fn();
  const { container } = await mount(
    <form>
      <DateRangePicker
        {...rangePickerProps}
        fromName="from"
        toName="to"
        defaultValue={{ from: "2026-11-02", to: "2026-11-10" }}
        onValueChange={onValueChange}
      />
    </form>,
  );
  const form = one<HTMLFormElement>("form", container);
  assert.deepEqual([field("From").value, field("To").value], ["02/11/2026", "10/11/2026"]);
  assert.deepEqual(period(form), ["2026-11-02", "2026-11-10"]);

  await enter(field("To"), "20/11/2026");
  assert.deepEqual(period(form), ["2026-11-02", "2026-11-20"]);
  assert.deepEqual(onValueChange.mock.calls.at(-1), [{ from: "2026-11-02", to: "2026-11-20" }]);

  await reset(form);
  assert.deepEqual(period(form), ["2026-11-02", "2026-11-10"]);
});

test("a DateRangePicker's calendar takes the two ends in two presses, in either order", async () => {
  const onValueChange = vi.fn();
  await mount(<DateRangePicker {...rangePickerProps} onValueChange={onValueChange} />);
  await click(dateTrigger());
  await click(day("2026-11-12"));
  await click(day("2026-11-05"));
  await settle();
  assert.deepEqual([field("From").value, field("To").value], ["05/11/2026", "12/11/2026"]);
  assert.deepEqual(onValueChange.mock.calls.at(-1), [{ from: "2026-11-05", to: "2026-11-12" }]);
});

test("a DateRangePicker that allows it keeps one end on its own", async () => {
  const onValueChange = vi.fn();
  const { container } = await mount(
    <form>
      <DateRangePicker
        {...rangePickerProps}
        allowPartial
        fromCalendarLabel="Choose the start"
        toCalendarLabel="Choose the end"
        fromName="from"
        toName="to"
        defaultValue={{ from: null, to: null }}
        onValueChange={onValueChange}
      />
    </form>,
  );
  const form = one<HTMLFormElement>("form", container);
  await enter(field("From"), "10/11/2026");
  assert.deepEqual(period(form), ["2026-11-10", ""]);
  assert.deepEqual(onValueChange.mock.calls.at(-1), [{ from: "2026-11-10", to: null }]);
  // Each end has its own calendar button, named by the page.
  assert.deepEqual(
    [...document.querySelectorAll('[data-slot="date-picker-trigger"]')].map((button) =>
      button.getAttribute("aria-label"),
    ),
    ["Choose the start", "Choose the end"],
  );
});

test("a TimePicker is a box of hour and minute segments that submits the time as text", async () => {
  const onValueChange = vi.fn();
  const { container } = await mount(
    <form>
      <TimePicker locale="en-GB" name="at" defaultValue="22:00" aria-label="Quiet from" onValueChange={onValueChange} />
    </form>,
  );
  const form = one<HTMLFormElement>("form", container);
  const segments = () =>
    [...document.querySelectorAll<HTMLInputElement>('input[data-slot="time-input-segment"]')].map((input) => [
      input.dataset.type,
      input.value,
    ]);
  assert.equal(one('[role="group"]').getAttribute("aria-label"), "Quiet from");
  assert.deepEqual(segments(), [
    ["hour", "22"],
    ["minute", "00"],
  ]);
  assert.equal(new FormData(form).get("at"), "22:00");

  const hour = one<HTMLInputElement>('input[data-type="hour"]');
  await press(hour, "ArrowUp");
  assert.equal(new FormData(form).get("at"), "23:00");
  assert.deepEqual(onValueChange.mock.calls.at(-1), ["23:00"]);

  await reset(form);
  assert.equal(new FormData(form).get("at"), "22:00");
});

test("a TimePicker with a step under a minute adds a seconds segment", async () => {
  await mount(<TimePicker locale="en-GB" step={1} defaultValue="09:30:45" aria-label="At" />);
  assert.deepEqual(
    [...document.querySelectorAll<HTMLInputElement>('input[data-slot="time-input-segment"]')].map(
      (input) => input.value,
    ),
    ["09", "30", "45"],
  );
});

test("a TimePicker given a window across midnight refuses no time, rather than every time", async () => {
  await mount(<TimePicker locale="en-GB" min="22:00" max="06:00" defaultValue="23:00" aria-label="Quiet from" />);
  assert.equal(one('[role="group"]').hasAttribute("data-invalid"), false);
});

test("a TimePicker keeps a bound when the other is empty, or both are one time written two ways", async () => {
  const open = await mount(<TimePicker locale="en-GB" min="18:00" max="" defaultValue="17:00" aria-label="From" />);
  const equal = await mount(
    <TimePicker locale="en-GB" min="09:00:00" max="09:00" defaultValue="10:00" aria-label="At" />,
  );
  assert.equal(one('[role="group"]', open.container).hasAttribute("data-invalid"), true, "17:00 is before the minimum");
  assert.equal(one('[role="group"]', equal.container).hasAttribute("data-invalid"), true, "only 09:00 is allowed");
});

test("a read-only DateTimePicker keeps its submitted time on arrow keys and paste", async () => {
  const onValueChange = vi.fn();
  const value = "2026-11-10T09:30";
  const { container } = await mount(
    <form>
      <DateTimePicker
        {...datePickerProps}
        name="start"
        readOnly
        defaultValue={value}
        timeLabel="Time"
        aria-label="Start"
        onValueChange={onValueChange}
      />
    </form>,
  );
  const form = one<HTMLFormElement>("form", container);
  await press(one<HTMLInputElement>('input[data-type="hour"]'), "ArrowUp");
  await press(one<HTMLInputElement>('input[data-type="minute"]'), "ArrowDown");
  const paste = new Event("paste", { bubbles: true, cancelable: true });
  Object.defineProperty(paste, "clipboardData", { value: { getData: () => "12:55" } });
  await act(async () => void one<HTMLInputElement>('input[data-type="hour"]').dispatchEvent(paste));
  assert.equal(new FormData(form).get("start"), value);
  assert.equal(onValueChange.mock.calls.length, 0);
});

test.each(["date", "hour"])(
  "making a DateTimePicker read-only drops an uncommitted %s and keeps focus",
  async (part) => {
    const onValueChange = vi.fn();
    const value = "2026-11-10T09:30";
    const view = (readOnly: boolean, disabled = false) => (
      <form>
        <DateTimePicker
          {...datePickerProps}
          name="start"
          readOnly={readOnly}
          disabled={disabled}
          defaultValue={value}
          timeLabel="Time"
          aria-label="Start"
          onValueChange={onValueChange}
        />
      </form>
    );
    const { container, rerender } = await mount(view(false));
    const form = one<HTMLFormElement>("form", container);
    const input = () => (part === "date" ? dateInput() : one<HTMLInputElement>('input[data-type="hour"]', container));
    const edit = async () => {
      await act(async () => input().focus());
      if (part === "date") await type(input(), "16/11/2026");
      else {
        const event = new InputEvent("beforeinput", {
          data: "1",
          inputType: "insertText",
          bubbles: true,
          cancelable: true,
        });
        await act(async () => void input().dispatchEvent(event));
      }
      assert.equal(input().value, part === "date" ? "16/11/2026" : "1");
      assert.equal(new FormData(form).get("start"), value);
    };
    await edit();
    await rerender(view(true));
    assert.equal(document.activeElement === input(), true);
    await press(input(), "Enter");
    await act(async () => input().blur());
    assert.equal(input().value, part === "date" ? "10/11/2026" : "09");
    assert.deepEqual(new FormData(form).getAll("start"), [value]);
    await rerender(view(false));
    await edit();
    await rerender(view(false, true));
    assert.equal(input().disabled, true);
    assert.equal(document.activeElement === input(), false);
    await press(input(), "ArrowUp");
    assert.equal(new FormData(form).has("start"), false);
    await rerender(view(false));
    assert.equal(input().value, part === "date" ? "10/11/2026" : "09");
    assert.deepEqual(new FormData(form).getAll("start"), [value]);
    assert.equal(onValueChange.mock.calls.length, 0);
    await press(one<HTMLInputElement>('input[data-type="hour"]', container), "ArrowUp");
    assert.deepEqual(new FormData(form).getAll("start"), ["2026-11-10T10:30"]);
    assert.deepEqual(onValueChange.mock.calls, [["2026-11-10T10:30"]]);
  },
);

test("a required DateTimePicker asks for the time as well as the day", async () => {
  const { container } = await mount(
    <form>
      <DateTimePicker {...datePickerProps} name="start" required timeLabel="Time" aria-label="Start" />
    </form>,
  );
  const form = one<HTMLFormElement>("form", container);
  await enter(dateInput(), "18/11/2026");
  await settle();
  assert.equal(new FormData(form).get("start"), "");
  assert.equal(form.checkValidity(), false, "a day without a time is not a value");
});

test("a DatePicker that names its form by id is checked with that form", async () => {
  const { container } = await mount(
    <>
      <form id="renewal" />
      <DatePicker {...datePickerProps} form="renewal" name="renews" required aria-label="Renewal" />
    </>,
  );
  const form = one<HTMLFormElement>("#renewal", container);
  assert.equal(dateInput().getAttribute("form"), "renewal");
  assert.equal(form.checkValidity(), false, "a required field left empty holds back its form");
  await enter(dateInput(), "18/11/2026");
  await settle();
  assert.equal(form.checkValidity(), true);
  await enter(dateInput(), "not a date");
  await settle();
  assert.equal(form.checkValidity(), false, "text that is no date holds back its form");
});

test("a form reset reaches a Combobox and a DatePicker that have no name, or are disabled", async () => {
  const fields = (disabled: boolean) => (
    <form>
      <Combobox
        {...comboboxProps}
        name={disabled ? "region" : undefined}
        defaultValue="us-west"
        disabled={disabled}
        aria-label="Region"
      />
      <DatePicker
        {...datePickerProps}
        name={disabled ? "renewal" : undefined}
        defaultValue="2026-11-18"
        disabled={disabled}
        aria-label="Renewal"
      />
    </form>
  );
  const pick = async () => {
    await click(trigger());
    const input = one<HTMLInputElement>('[role="dialog"] input[role="combobox"]');
    await type(input, "america");
    await press(input, "ArrowDown");
    await press(input, "Enter");
    await settle();
    await enter(dateInput(), "19/11/2026");
    await settle();
    assert.deepEqual([trigger().textContent, dateInput().value], ["Virginia", "19/11/2026"]);
  };
  const { container, rerender } = await mount(fields(false));
  const form = one<HTMLFormElement>("form", container);

  // Without a name nothing submits, so there is no named input to find the form through: the fields find it.
  assert.equal(container.querySelector('input[type="hidden"][name]') === null, true);
  await pick();
  await reset(form);
  assert.deepEqual([trigger().textContent, dateInput().value], ["Oregon", "18/11/2026"]);

  // A disabled field submits nothing, and a browser still resets it.
  await pick();
  await rerender(fields(true));
  assert.equal(new FormData(form).has("renewal"), false);
  assert.deepEqual([trigger().textContent, dateInput().value], ["Virginia", "19/11/2026"]);
  await reset(form);
  assert.deepEqual([trigger().textContent, dateInput().value], ["Oregon", "18/11/2026"]);
});

test("a Combobox and a DatePicker follow the form their form attribute names, and hand their button and their field to a ref", async () => {
  const comboboxRef = { current: null as HTMLButtonElement | null };
  const dateRef = { current: null as HTMLInputElement | null };
  const { container } = await mount(
    <>
      <form id="settings" />
      <form id="other" />
      <Combobox {...comboboxProps} ref={comboboxRef} form="settings" defaultValue="us-west" aria-label="Region" />
      <DatePicker {...datePickerProps} ref={dateRef} form="settings" defaultValue="2026-11-18" aria-label="Renewal" />
    </>,
  );
  assert.equal(comboboxRef.current, trigger());
  assert.equal(dateRef.current, dateInput());
  await click(trigger());
  await click(one('[role="option"]:not([aria-selected="true"])'));
  await settle();
  await enter(dateInput(), "19/11/2026");
  await settle();
  const shown = () => [trigger().textContent, dateInput().value];
  const chosen = shown();
  assert.notDeepEqual(chosen, ["Oregon", "18/11/2026"]);

  await reset(one<HTMLFormElement>("#other", container));
  assert.deepEqual(shown(), chosen, "another form's reset is not theirs");
  await reset(one<HTMLFormElement>("#settings", container));
  assert.deepEqual(shown(), ["Oregon", "18/11/2026"]);
});

test("a form reset leaves a controlled Combobox and DatePicker to their owner, named or not", async () => {
  const onRegion = vi.fn();
  const onDate = vi.fn();
  const { container } = await mount(
    <form>
      <Combobox
        {...comboboxProps}
        value="us-east"
        defaultValue="us-west"
        onValueChange={onRegion}
        aria-label="Region"
      />
      <DatePicker
        {...datePickerProps}
        value="2026-11-19"
        defaultValue="2026-11-18"
        onValueChange={onDate}
        aria-label="Renewal"
      />
    </form>,
  );
  await reset(one<HTMLFormElement>("form", container));
  assert.deepEqual([trigger().textContent, dateInput().value], ["Virginia", "19/11/2026"]);
  assert.equal(onRegion.mock.calls.length + onDate.mock.calls.length, 0);
});

const previousButton = () => one<HTMLButtonElement>('[data-slot="calendar-previous"]');
const nextButton = () => one<HTMLButtonElement>('[data-slot="calendar-next"]');
/** A month button at min or max: UI SDK keeps it focusable and marks it aria-disabled, so the focus is not lost. */
const stopped = (button: HTMLElement) => button.getAttribute("aria-disabled") === "true";
const tabStops = () =>
  [...document.querySelectorAll<HTMLElement>('[data-slot="calendar-day"][tabindex="0"]')].map(
    ({ dataset }) => dataset.value,
  );

test("the keyboard and the month buttons of a Calendar stop at min and max, on a day that can be chosen", async () => {
  const onMonthChange = vi.fn();
  await mount(
    <Calendar
      {...calendarProps}
      today="2026-11-10"
      defaultMonth="2026-11"
      min="2026-10-20"
      max="2026-12-05"
      onMonthChange={onMonthChange}
    />,
  );
  const go = async (key: string, init?: KeyboardEventInit) => {
    assert.equal(await press(document.activeElement!, key, init), true, key);
    return [focusedDay(), caption()];
  };
  assert.deepEqual([stopped(previousButton()), stopped(nextButton())], [false, false]);
  await act(async () => day("2026-11-10").focus());

  // A month or a year too far stops on the last day, in its month, and the button that would go on is disabled.
  assert.deepEqual(await go("PageDown"), ["2026-12-05", "December 2026"]);
  assert.deepEqual(await go("PageDown"), ["2026-12-05", "December 2026"]);
  assert.deepEqual(await go("PageDown", { shiftKey: true }), ["2026-12-05", "December 2026"]);
  assert.deepEqual(await go("ArrowRight"), ["2026-12-05", "December 2026"]);
  assert.deepEqual(await go("ArrowDown"), ["2026-12-05", "December 2026"]);
  assert.deepEqual(await go("End"), ["2026-12-05", "December 2026"]);
  assert.deepEqual([stopped(previousButton()), stopped(nextButton())], [false, true]);
  await click(nextButton());
  assert.equal(caption(), "December 2026");

  assert.deepEqual(await go("PageUp", { shiftKey: true }), ["2026-10-20", "October 2026"]);
  assert.deepEqual(await go("PageUp"), ["2026-10-20", "October 2026"]);
  assert.deepEqual(await go("ArrowLeft"), ["2026-10-20", "October 2026"]);
  assert.deepEqual(await go("ArrowUp"), ["2026-10-20", "October 2026"]);
  assert.deepEqual(await go("Home"), ["2026-10-20", "October 2026"]);
  assert.deepEqual([stopped(previousButton()), stopped(nextButton())], [true, false]);
  await click(previousButton());
  assert.equal(caption(), "October 2026");
  assert.deepEqual(
    onMonthChange.mock.calls.map((args) => args[0]),
    ["2026-12", "2026-10"],
  );

  // An arrow across the edge of a month goes on while the day it lands on is in reach.
  await act(async () => day("2026-10-31").focus());
  assert.deepEqual(await go("ArrowRight"), ["2026-11-01", "November 2026"]);
  await act(async () => day("2026-11-30").focus());
  assert.deepEqual(await go("ArrowDown"), ["2026-12-05", "December 2026"]);
});

test("the tab stop of a Calendar is a day within min and max, whatever today and the value are", async () => {
  // Today is before the first day: the grid opens on the first day, not on today.
  await mount(<Calendar {...calendarProps} today="2026-11-10" min="2026-11-15" max="2026-12-05" />);
  assert.deepEqual(tabStops(), ["2026-11-15"]);
  // The month buttons bring the first day of the month, or the nearest day that can be chosen.
  await click(nextButton());
  assert.deepEqual(tabStops(), ["2026-12-01"]);
  await mounted.pop()!.unmount();

  // A value past the last day is still shown as chosen, but the keyboard starts within reach.
  await mount(
    <Calendar {...calendarProps} today="2026-11-28" defaultValue="2026-11-25" min="2026-11-03" max="2026-11-20" />,
  );
  assert.equal(day("2026-11-25").closest("td")!.getAttribute("aria-selected"), "true");
  assert.deepEqual(tabStops(), ["2026-11-03"]);
  // A click on a day out of reach chooses nothing and does not move the tab stop there.
  await click(day("2026-11-26"));
  assert.deepEqual(tabStops(), ["2026-11-03"]);
  await click(day("2026-11-12"));
  assert.deepEqual(tabStops(), ["2026-11-12"]);
  await mounted.pop()!.unmount();
});

test("day and month arithmetic stops at the first and last day of a four-digit year", () => {
  assert.equal(addDays("9999-12-31", 1), "9999-12-31");
  assert.equal(addDays("9999-12-25", 7), "9999-12-31");
  assert.equal(addDays("0001-01-01", -1), "0001-01-01");
  assert.equal(addMonths("9999-12-15", 1), "9999-12-31");
  assert.equal(addMonths("9999-06-15", 12), "9999-12-31");
  assert.equal(addMonths("9998-12-15", 12), "9999-12-15");
  assert.equal(addMonths("0001-01-15", -1), "0001-01-01");
  assert.equal(addMonths("0001-06-15", -12), "0001-01-01");
  const last = monthGrid("9999-12", 1);
  assert.equal(new Set(last).size, 42);
  assert.deepEqual(last.map((date) => parseISODate(date) !== undefined).lastIndexOf(true), last.indexOf("9999-12-31"));
});

test("a form reset puts an uncontrolled InputOTP back on its default, unless the page cancels it", async () => {
  const onValueChange = vi.fn();
  const ref = { current: null as HTMLInputElement | null };
  const fields = (cancel: boolean, disabled = false) => (
    <form
      onReset={(event) => {
        if (cancel) event.preventDefault();
      }}
    >
      <InputOTP ref={ref} defaultValue="12" disabled={disabled} onValueChange={onValueChange} aria-label="Code" />
      <InputOTP name="held" value="654321" defaultValue="11" aria-label="Held code" />
      <button type="reset">Reset</button>
    </form>
  );
  const { container, rerender } = await mount(fields(false));
  const form = one<HTMLFormElement>("form", container);
  const [input, held] = [...container.querySelectorAll<HTMLInputElement>("input")] as [
    HTMLInputElement,
    HTMLInputElement,
  ];
  const boxes = () => texts('[data-slot="otp-input"]:first-child [data-slot="otp-input-slot"]').join("");
  assert.equal(ref.current, input);

  // Without a name, as a code a script reads from the field.
  await type(input, "123456");
  assert.deepEqual([input.value, boxes()], ["123456", "123456"]);
  await click(one('button[type="reset"]', container));
  await settle();
  assert.deepEqual([input.value, boxes()], ["12", "12"]);
  // The reset is not a change the person made, and a controlled field stays with its owner.
  assert.equal(onValueChange.mock.calls.length, 1);
  assert.equal(held.value, "654321");

  // Disabled, as a browser resets a disabled text field too.
  await type(input, "777");
  await rerender(fields(false, true));
  await reset(form);
  await settle();
  assert.deepEqual([input.value, boxes()], ["12", "12"]);

  // A reset the page cancels leaves the code alone. The field is UI SDK's native input, and happy-dom resets a
  // native field even when the reset is cancelled, so only the boxes, which follow the reset event, can be checked.
  await rerender(fields(true));
  await type(input, "999999");
  await click(one('button[type="reset"]', container));
  await settle();
  assert.equal(boxes(), "999999");
});
