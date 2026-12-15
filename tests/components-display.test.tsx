// The browser environment has to come first: see support/dom.ts.
import { click, hover as pointerOver, unhover, mountPerTest } from "./support/render.tsx";
import assert from "node:assert/strict";
import { onTestFinished, test, vi } from "vitest";
import * as React from "react";
import { act, useState } from "react";
import { Input } from "@/components/ui/input";
import { CodeBlock } from "@/components/ui/code-block";
import { CopyButton } from "@/components/ui/copy-button";
import { ExpandableText } from "@/components/ui/expandable-text";
import { Field, FieldControl, FieldHint, FieldLabel, SwitchField } from "@/components/ui/field";
import { Progress } from "@/components/ui/progress";
import { SelectionBar } from "@/components/ui/selection-bar";
import { Tag, TagList } from "@/components/ui/tag";
import { TruncatedText } from "@/components/ui/truncated-text";
import { IconButton } from "@/components/ui/icon-button";
import { InfoHint } from "@/components/ui/info-hint";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { SortableHead } from "@/components/ui/table";
import { Toolbar, ToolbarButton } from "@/components/ui/toolbar";
import { HoverTooltip, LabelTooltip, Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Toggle } from "@/components/ui/toggle";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ButtonGroup } from "@/components/ui/button-group";
import { DefaultMark } from "@/components/ui/default-mark";
import { TimeSeriesChart } from "@/components/ui/chart";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const { mount, mounted } = mountPerTest();

const button = (name: string) => {
  const match = [...document.querySelectorAll("button")].find(
    (element) => (element.getAttribute("aria-label") ?? element.textContent?.trim()) === name,
  );
  assert.ok(match, `a button named ${name}`);
  return match;
};

/** Makes every element of a kind report a box smaller than its content, as a cut-off one does in a browser. */
function overflowing(axis: "width" | "height", value: boolean) {
  const [scroll, client] = axis === "width" ? ["scrollWidth", "clientWidth"] : ["scrollHeight", "clientHeight"];
  vi.spyOn(HTMLElement.prototype, scroll as "scrollWidth", "get").mockImplementation(() => (value ? 200 : 100));
  vi.spyOn(HTMLElement.prototype, client as "clientWidth", "get").mockImplementation(() => 100);
}

test("a Field ties its label, control and hint together, and the error takes the hint's place", async () => {
  const { container, rerender } = await mount(
    <Field>
      <FieldLabel>Address</FieldLabel>
      <FieldControl render={<Input name="address" aria-describedby="rules" />} />
      <FieldHint>Letters and dots.</FieldHint>
    </Field>,
  );
  const input = container.querySelector("input")!;
  const label = container.querySelector("label")!;
  const hint = () => container.querySelector<HTMLElement>('[data-slot="field-message"]')!;
  assert.ok(input.id);
  assert.equal(label.htmlFor, input.id);
  // The control's own describedby stays, and the hint joins it.
  assert.deepEqual(input.getAttribute("aria-describedby")?.split(" "), ["rules", hint().id]);
  assert.equal(input.hasAttribute("aria-invalid"), false);
  assert.equal(input.dataset.slot, "input", "the control keeps its own slot");
  assert.equal(hint().textContent, "Letters and dots.");

  await rerender(
    <Field error="Already taken." id="address">
      <FieldLabel>Address</FieldLabel>
      <FieldControl render={<Input name="address" />} />
      <FieldHint>Letters and dots.</FieldHint>
    </Field>,
  );
  assert.equal(input.id, "address", "the control's id comes from the Field");
  assert.equal(input.getAttribute("aria-invalid"), "true");
  assert.equal(input.getAttribute("aria-describedby"), hint().id);
  assert.equal(hint().textContent, "Already taken.");
  assert.equal(hint().getAttribute("role"), "alert");
  assert.equal(container.querySelector('[data-slot="field"]')?.hasAttribute("data-invalid"), true);
});

test("a FieldControl reads a control that arrives as a lazy reference, as a server component's child does", async () => {
  const element = <input name="address" aria-describedby="rules" />;
  // What React's server components hand a client component: a lazy node whose payload has already resolved.
  const payload = Object.assign(Promise.resolve(element), { status: "fulfilled", value: element });
  const lazy = { $$typeof: Symbol.for("react.lazy"), _payload: payload, _init: () => element };
  const { container } = await mount(
    <Field>
      <FieldLabel>Address</FieldLabel>
      <FieldControl render={lazy as unknown as React.ReactElement} />
      <FieldHint>Letters and dots.</FieldHint>
    </Field>,
  );
  const input = container.querySelector("input")!;
  const hint = container.querySelector<HTMLElement>('[data-slot="field-message"]')!;
  assert.equal(container.querySelector("label")!.htmlFor, input.id);
  assert.deepEqual(input.getAttribute("aria-describedby")?.split(" "), ["rules", hint.id]);
});

test("a SwitchField's name labels the switch and its line describes it, and a click on the name toggles it", async () => {
  const onCheckedChange = vi.fn();
  const { container } = await mount(
    <SwitchField label="Weekly digest" description="Every Monday." onCheckedChange={onCheckedChange} />,
  );
  const control = container.querySelector<HTMLButtonElement>('[role="switch"]')!;
  const label = container.querySelector("label")!;
  assert.equal(label.htmlFor, control.id);
  assert.equal(document.getElementById(control.getAttribute("aria-describedby")!)?.textContent, "Every Monday.");
  await click(label);
  assert.equal(control.getAttribute("aria-checked"), "true");
  assert.deepEqual(onCheckedChange.mock.calls[0]?.slice(0, 1), [true]);
});

test("choosing a menu's radio or checkbox item closes it, unless the item says to stay open", async () => {
  const onOpenChange = vi.fn();
  const onValueChange = vi.fn();
  const onCheckedChange = vi.fn();
  await mount(
    <DropdownMenu open onOpenChange={onOpenChange}>
      <DropdownMenuTrigger render={<button type="button" />}>View</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuRadioGroup value="comfortable" onValueChange={onValueChange}>
          <DropdownMenuRadioItem value="comfortable">Comfortable</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="compact">Compact</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuCheckboxItem checked={false} onCheckedChange={onCheckedChange} closeOnSelect={false}>
          Wrap lines
        </DropdownMenuCheckboxItem>
        <DropdownMenuCheckboxItem checked={false}>Show previews</DropdownMenuCheckboxItem>
      </DropdownMenuContent>
    </DropdownMenu>,
  );
  const item = (name: string) => {
    const match = [...document.querySelectorAll('[role="menuitemradio"], [role="menuitemcheckbox"]')].find(
      (element) => element.textContent?.trim() === name,
    );
    assert.ok(match, `an item named ${name}`);
    return match;
  };
  const closes = () => onOpenChange.mock.calls.filter(([open]) => open === false).length;

  await click(item("Wrap lines"));
  assert.equal(onCheckedChange.mock.calls.length, 1);
  assert.equal(closes(), 0);
  await click(item("Compact"));
  assert.equal(onValueChange.mock.calls[0]?.[0], "compact");
  assert.equal(closes(), 1);
  await click(item("Show previews"));
  assert.equal(closes(), 2);
});

test("a disabled menu half of a split button is the tooltip wrapper's child, which the group's corner rule reaches", async () => {
  const { container } = await mount(
    <ButtonGroup label="Launch">
      <button type="button" data-slot="button">
        Launch
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger render={<IconButton label="More ways to launch" disabled />}>
          <svg aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Launch several</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </ButtonGroup>,
  );
  const group = container.querySelector<HTMLElement>('[data-slot="button-group"]')!;
  const last = group.lastElementChild!;
  // The disabled button sits in the tooltip's span and carries the menu trigger's slot name, not "button".
  assert.equal(last.getAttribute("data-slot"), "tooltip-disabled-trigger");
  const inner = last.firstElementChild!;
  assert.equal(inner.tagName, "BUTTON");
  assert.equal((inner as HTMLButtonElement).disabled, true);
  assert.notEqual(inner.getAttribute("data-slot"), "button");
  // So the start corners are squared through the wrapper, whatever the button inside is called.
  assert.ok(group.className.includes("[&>[data-slot=tooltip-disabled-trigger]:not(:first-child)>*]:rounded-s-none"));
  assert.ok(
    last.matches(":not(:first-child)") && inner.matches('[data-slot="tooltip-disabled-trigger"]:not(:first-child) > *'),
  );
});

test("a DefaultMark is a tinted chip with no border, so it never reads as a button or a field", async () => {
  const { container } = await mount(<DefaultMark>Default: on</DefaultMark>);
  const mark = container.querySelector<HTMLElement>('[data-slot="default-mark"]')!;
  assert.match(mark.className, /\bbg-control\b/);
  assert.doesNotMatch(mark.className, /\bborder\b/);
});

test("a SwitchField's default is a DefaultMark at the end of the line that describes the switch", async () => {
  const { container } = await mount(
    <SwitchField label="Weekly digest" description="Every Monday." defaultMark="Default: on" />,
  );
  const control = container.querySelector<HTMLButtonElement>('[role="switch"]')!;
  const hint = document.getElementById(control.getAttribute("aria-describedby")!)!;
  assert.equal(hint.textContent, "Every Monday. Default: on");
  assert.equal(hint.querySelector('[data-slot="default-mark"]')?.textContent, "Default: on");
});

test("a SelectItem's mark describes the option and stays out of its name and the trigger", async () => {
  await mount(
    <Select defaultValue="30" defaultOpen>
      <SelectTrigger aria-label="Keep for">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="30" mark={<DefaultMark>Default</DefaultMark>}>
          30 days
        </SelectItem>
        <SelectItem value="90">90 days</SelectItem>
      </SelectContent>
    </Select>,
  );
  const [marked, plain] = [...document.querySelectorAll<HTMLElement>('[role="option"]')];
  const label = document.getElementById(marked!.getAttribute("aria-labelledby")!);
  assert.equal(label?.textContent, "30 days");
  assert.equal(document.getElementById(marked!.getAttribute("aria-describedby")!)?.textContent, "Default");
  assert.equal(plain!.hasAttribute("aria-describedby"), false);
  assert.equal(document.querySelector('[data-slot="select-trigger"]')?.textContent, "30 days");
});

test("a SelectItem shows content that is more than words as it is, and its label on the trigger", async () => {
  const days = 90;
  await mount(
    <Select defaultValue="a" defaultOpen>
      <SelectTrigger aria-label="Folder">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="a" label="Inbox">
          <span>
            Inbox <b>3</b>
          </span>
        </SelectItem>
        <SelectItem value="b">
          <span>Sent</span>
        </SelectItem>
        <SelectItem value="c">{days} days</SelectItem>
      </SelectContent>
    </Select>,
  );
  // UI SDK's ItemText put the value in place of anything but words: these read "a" and "b".
  const options = [...document.querySelectorAll<HTMLElement>('[role="option"]')];
  assert.deepEqual(
    options.map((option) => option.textContent),
    ["Inbox 3", "Sent", "90 days"],
  );
  assert.equal(options[0]!.querySelector("b")?.textContent, "3");
  assert.equal(document.querySelector('[data-slot="select-trigger"]')?.textContent, "Inbox");
});

test("a FieldHint shows its default alone when there is no description, and gives way to the error", async () => {
  const { container } = await mount(
    <>
      <Field>
        <FieldLabel>Limit</FieldLabel>
        <FieldControl render={<input />} />
        <FieldHint defaultMark="Default: 25 MB" />
      </Field>
      <Field error="Too large.">
        <FieldLabel>Limit</FieldLabel>
        <FieldControl render={<input />} />
        <FieldHint defaultMark="Default: 25 MB">In megabytes.</FieldHint>
      </Field>
    </>,
  );
  const [plain, invalid] = container.querySelectorAll<HTMLElement>('[data-slot="field-message"]');
  assert.equal(plain!.textContent, "Default: 25 MB");
  assert.equal(invalid!.textContent, "Too large.");
});

test("a disabled SwitchField disables its switch", async () => {
  const { container } = await mount(<SwitchField label="Weekly digest" disabled />);
  assert.equal(container.querySelector<HTMLButtonElement>('[role="switch"]')!.disabled, true);
});

function Selection({ total = 3, onClear }: { total?: number; onClear?: () => void }) {
  const [selected, setSelected] = useState(0);
  return (
    <>
      <SelectionBar
        label="Selected messages"
        selectAllLabel="Select all"
        selected={selected}
        total={total}
        onSelectAll={(all) => setSelected(all ? total : 0)}
        count={`${selected} selected`}
        clearLabel="Clear selection"
        onClear={() => {
          onClear?.();
          setSelected(0);
        }}
      >
        <button type="button">Archive</button>
      </SelectionBar>
      <button type="button" onClick={() => setSelected(1)}>
        Check one
      </button>
    </>
  );
}

test("a SelectionBar is a named toolbar whose checkbox shows none, some and all, and checks or clears every row", async () => {
  const onClear = vi.fn();
  const { container } = await mount(<Selection onClear={onClear} />);
  const toolbar = container.querySelector('[role="toolbar"]')!;
  assert.equal(toolbar.getAttribute("aria-label"), "Selected messages");
  const checkbox = () => container.querySelector('[role="checkbox"]')!;
  const status = () => container.querySelector('[role="status"]')!.textContent;
  assert.equal(checkbox().getAttribute("aria-checked"), "false");
  assert.equal(status(), "");
  // The actions and the clear button wait until something is checked.
  assert.equal(toolbar.textContent?.includes("Archive"), false);

  await click(button("Check one"));
  assert.equal(checkbox().getAttribute("aria-checked"), "mixed");
  assert.equal(status(), "1 selected");
  assert.ok(button("Archive"));

  // Some checked: the checkbox checks every row.
  await click(checkbox());
  assert.equal(checkbox().getAttribute("aria-checked"), "true");
  assert.equal(status(), "3 selected");

  await click(button("Clear selection"));
  assert.equal(onClear.mock.calls.length, 1);
  assert.equal(checkbox().getAttribute("aria-checked"), "false");
});

test("a SelectionBar over an empty list cannot be checked", async () => {
  const { container } = await mount(<Selection total={0} />);
  assert.equal(container.querySelector<HTMLButtonElement>('[role="checkbox"]')!.disabled, true);
});

test("a disabled SelectionBar disables its actions too, links included, and its clear button", async () => {
  const { container } = await mount(
    <SelectionBar
      label="Selected messages"
      selectAllLabel="Select all"
      selected={1}
      total={3}
      onSelectAll={() => {}}
      count="1 selected"
      clearLabel="Clear selection"
      onClear={() => {}}
      disabled
    >
      <button type="button">Archive</button>
      <a href="#export">Export</a>
    </SelectionBar>,
  );
  const actions = container.querySelector<HTMLFieldSetElement>('[data-slot="selection-bar-actions"]')!;
  assert.equal(actions.tagName, "FIELDSET");
  assert.equal(actions.disabled, true);
  assert.equal(actions.hasAttribute("inert"), true);
  // A browser disables every control in a disabled fieldset, and inert stops the link; happy-dom models neither, so the
  // markup is what is checked here.
  assert.equal(button("Archive").closest("fieldset"), actions);
  assert.equal(container.querySelector<HTMLButtonElement>('[role="checkbox"]')!.disabled, true);
  assert.equal(button("Clear selection").hasAttribute("disabled"), true);
  assert.equal(container.querySelector('a[href="#export"]')?.closest("fieldset"), actions);
});

test("a Tag's remove button carries the name it is given, and a Tag without onRemove has none", async () => {
  const onRemove = vi.fn();
  const { container } = await mount(
    <TagList aria-label="Domains">
      <li>
        <Tag removeLabel="Remove example.com" onRemove={onRemove}>
          example.com
        </Tag>
      </li>
      <li>
        <Tag>example.org</Tag>
      </li>
    </TagList>,
  );
  await click(button("Remove example.com"));
  assert.equal(onRemove.mock.calls.length, 1);
  assert.equal(container.querySelectorAll("button").length, 1);
});

test("an ExpandableText offers its button only when the text runs past its lines, and says whether it is open", async () => {
  // happy-dom lays nothing out, and its ResizeObserver never reports: one that reports at once stands in.
  const original = globalThis.ResizeObserver;
  globalThis.ResizeObserver = class {
    constructor(private callback: ResizeObserverCallback) {}
    observe() {
      this.callback([], this);
    }
    unobserve() {}
    disconnect() {}
  };
  try {
    overflowing("height", false);
    const short = await mount(
      <ExpandableText moreLabel="Show more" lessLabel="Show less">
        Short.
      </ExpandableText>,
    );
    assert.equal(short.container.querySelector("button") === null, true);
    vi.restoreAllMocks();

    overflowing("height", true);
    const { container } = await mount(
      <ExpandableText lines={2} moreLabel="Show more" lessLabel="Show less">
        A long message.
      </ExpandableText>,
    );
    const more = button("Show more");
    const region = document.getElementById(more.getAttribute("aria-controls")!)!;
    assert.equal(more.getAttribute("aria-expanded"), "false");
    assert.match(region.className, /line-clamp-\(--lines\)/);
    assert.equal(region.style.getPropertyValue("--lines"), "2");
    await click(more);
    assert.equal(button("Show less").getAttribute("aria-expanded"), "true");
    assert.doesNotMatch(region.className, /line-clamp/);
    assert.ok(container.contains(region));
  } finally {
    globalThis.ResizeObserver = original;
  }
});

// Both the tooltip and UI SDK compare performance.now() with the last close across mounts. Start each test
// past that 400 ms window so it exercises the normal delay even if the previous test just closed a tooltip.
let lastTooltipTime = 0;
function tooltipClock() {
  const start = Math.max(lastTooltipTime, performance.now());
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
  onTestFinished(() => {
    lastTooltipTime = performance.now();
    vi.useRealTimers();
  });
  vi.advanceTimersByTime(Math.ceil(start) + 500);
  const wait = (ms: number) =>
    act(async () => {
      await vi.advanceTimersByTimeAsync(ms);
    });
  const hover = async (element: Element) => {
    await pointerOver(element);
    await wait(300);
  };
  return { wait, hover };
}

test("a TruncatedText shows its tooltip only when the text was cut", async () => {
  const { hover } = tooltipClock();
  const tooltip = () => document.querySelector('[data-slot="tooltip-content"]:not([hidden])');

  overflowing("width", false);
  const fits = await mount(<TruncatedText text="Short subject" />);
  await hover(fits.container.querySelector('[data-slot="truncated-text"]')!);
  assert.equal(tooltip() === null, true);
  await mounted.pop()!.unmount();
  vi.restoreAllMocks();

  overflowing("width", true);
  const cut = await mount(<TruncatedText text="A subject far too long for its column" />);
  await hover(cut.container.querySelector('[data-slot="truncated-text"]')!);
  assert.equal(tooltip()?.textContent?.includes("A subject far too long for its column"), true);
});

// The cut text is on the page whole, so its span stays plain text: no button type, nothing pointing at the tooltip, no
// focus stop, and so no tooltip trigger without a name of its own, which UI SDK warns about in development.
test("a TruncatedText leaves its span plain text, with nothing of a tooltip trigger on it", async () => {
  overflowing("width", true);
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const { container } = await mount(<TruncatedText text="A subject far too long for its column" />);
  await act(async () => new Promise((resolve) => setTimeout(resolve, 10)));
  const span = container.querySelector('[data-slot="truncated-text"]')!;
  for (const name of ["type", "aria-describedby", "aria-labelledby", "tabindex"])
    assert.equal(span.hasAttribute(name), false, name);
  assert.deepEqual(
    warn.mock.calls.map((call) => String(call[0])).filter((text) => text.includes("accessible name")),
    [],
  );
});

test("a HoverTooltip opens over plain words on a resting mouse and closes as it leaves, but not for a touch", async () => {
  const { wait } = tooltipClock();
  const { container } = await mount(
    <HoverTooltip label="42% · fetched 5 minutes ago">
      <span data-testid="usage">120 MB / 1 GB</span>
    </HoverTooltip>,
  );
  const words = container.querySelector('[data-testid="usage"]')!;
  const open = () => document.querySelector('[data-slot="tooltip-content"][data-open]');
  await act(async () => {
    // React synthesizes onPointerEnter from a bubbling pointerover.
    words.dispatchEvent(new PointerEvent("pointerover", { pointerType: "touch", bubbles: true }));
    words.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "touch" }));
  });
  await wait(300);
  assert.equal(open(), null);
  await pointerOver(words);
  await wait(299);
  assert.equal(open(), null);
  await wait(1);
  assert.equal(open()?.textContent, "42% · fetched 5 minutes ago");
  assert.equal(words.hasAttribute("aria-describedby"), false);
  await unhover(words);
  await wait(119);
  assert.equal(open()?.textContent, "42% · fetched 5 minutes ago");
  await wait(1);
  assert.equal(open(), null);
});

test("leaving before a HoverTooltip opens cancels the pending delay and starts a fresh one on return", async () => {
  const { wait } = tooltipClock();
  const { container } = await mount(
    <HoverTooltip label="Full address" delay={200}>
      <span>Address</span>
    </HoverTooltip>,
  );
  const words = container.querySelector("span")!;
  const open = () => document.querySelector('[data-slot="tooltip-content"][data-open]')?.textContent ?? null;
  await pointerOver(words);
  await wait(150);
  await unhover(words);
  await wait(200);
  assert.equal(open(), null);
  await pointerOver(words);
  await wait(199);
  assert.equal(open(), null);
  await wait(1);
  assert.equal(open(), "Full address");
});

// As on a trigger's tooltip, the hint can be reached with the pointer, to read or select it: it closes only once the
// pointer has left the words and the hint for a moment, not as it crosses the gap between them.
test("a HoverTooltip stays open while the pointer moves from its words onto the hint, and closes once it leaves both", async () => {
  const { wait } = tooltipClock();
  const { container } = await mount(
    <HoverTooltip label="42% · fetched 5 minutes ago">
      <span data-testid="usage">120 MB / 1 GB</span>
    </HoverTooltip>,
  );
  const words = container.querySelector('[data-testid="usage"]')!;
  const content = () => document.querySelector<HTMLElement>('[data-slot="tooltip-content"][data-open]');
  await pointerOver(words);
  await wait(350);
  const hint = content()!;
  assert.ok(hint);
  // Off the words, across the gap, onto the hint.
  await unhover(words);
  await wait(40);
  await pointerOver(hint);
  await wait(300);
  assert.equal(content()?.textContent, "42% · fetched 5 minutes ago");
  // Back onto the words, and off the hint again: still open.
  await unhover(hint);
  await pointerOver(words);
  await wait(300);
  assert.equal(content()?.textContent, "42% · fetched 5 minutes ago");
  // Off both: it closes.
  await unhover(words);
  await wait(200);
  assert.equal(content(), null);
});

// Stacked cut-off lines, such as a code's redemptions: moving up from the lower line to its hint crosses the upper line,
// which must not take the hint over on the way, though resting on it opens its own.
test("a HoverTooltip the pointer crosses on the way to another's hint does not take it over, but opens once it rests", async () => {
  const { wait } = tooltipClock();
  const { container } = await mount(
    <div>
      {["upper@example.com", "lower@example.com"].map((address) => (
        <HoverTooltip key={address} label={`${address} · Dec 4`}>
          <span>{address}</span>
        </HoverTooltip>
      ))}
    </div>,
  );
  const [upper, lower] = container.querySelectorAll("span");
  const content = () => document.querySelector<HTMLElement>('[data-slot="tooltip-content"][data-open]');
  await pointerOver(lower!);
  await wait(350);
  const hint = content()!;
  assert.equal(hint.textContent, "lower@example.com · Dec 4");
  // Up across the upper line and onto the lower line's hint.
  await unhover(lower!);
  await pointerOver(upper!);
  await wait(30);
  await unhover(upper!);
  await pointerOver(hint);
  await wait(300);
  assert.equal(content()?.textContent, "lower@example.com · Dec 4");
  // Off the hint and onto the upper line, resting there: its own hint opens.
  await unhover(hint);
  await pointerOver(upper!);
  await wait(300);
  assert.equal(content()?.textContent, "upper@example.com · Dec 4");
});

test("a scroll around a HoverTooltip's words hides it at once, and a hover while it scrolls opens none", async () => {
  const { wait } = tooltipClock();
  const { container } = await mount(
    <div data-testid="list">
      {["120 MB", "80 MB"].map((usage) => (
        <HoverTooltip key={usage} label={`${usage} used`}>
          <span>{usage}</span>
        </HoverTooltip>
      ))}
    </div>,
  );
  const list = container.querySelector('[data-testid="list"]')!;
  const [first, second] = list.querySelectorAll("span");
  const open = () => document.querySelector('[data-slot="tooltip-content"][data-open]')?.textContent ?? null;
  await pointerOver(first!);
  await wait(350);
  assert.equal(open(), "120 MB used");
  await act(async () => list.dispatchEvent(new Event("scroll")));
  assert.equal(open(), null);
  await pointerOver(second!);
  await wait(350);
  assert.equal(open(), null);
});

test("a CodeBlock's copy button copies its code, and its title names the block", async () => {
  const writeText = vi.fn(async () => {});
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  const { container } = await mount(
    <CodeBlock title="Terminal" action={<CopyButton label="Copy" copiedLabel="Copied" failedLabel="Copy failed" />}>
      brew install mail
    </CodeBlock>,
  );
  const pre = container.querySelector("pre")!;
  assert.equal(pre.getAttribute("role"), "region");
  assert.equal(document.getElementById(pre.getAttribute("aria-labelledby")!)?.textContent, "Terminal");
  await click(button("Copy"));
  assert.deepEqual(writeText.mock.calls[0], ["brew install mail"]);
});

test("a Progress bar takes the tone of a meter near or at its limit", async () => {
  const { container, rerender } = await mount(<Progress value={50} aria-label="Storage" />);
  const bar = () => container.querySelector<HTMLElement>('[data-slot="progress-indicator"]')!;
  assert.match(bar().className, /bg-signal/);
  await rerender(<Progress value={90} tone="warning" aria-label="Storage" />);
  assert.match(bar().className, /bg-warning/);
  await rerender(<Progress value={100} tone="destructive" aria-label="Storage" />);
  assert.match(bar().className, /bg-destructive/);
});

test("a Progress bar that stopped or finished turns grey with tone=muted, and keeps its value", async () => {
  const { container } = await mount(<Progress value={40} tone="muted" aria-label="Search" />);
  const root = container.querySelector<HTMLElement>('[data-slot="progress"]')!;
  const bar = container.querySelector<HTMLElement>('[data-slot="progress-indicator"]')!;
  assert.equal(root.dataset.tone, "muted");
  assert.match(bar.className, /bg-muted-foreground/);
  assert.doesNotMatch(bar.className, /bg-signal/);
  assert.equal(bar.style.width, "40%");
});

test("a SelectionBar without onSelectAll has no checkbox, and keeps its count, actions and clear button", async () => {
  const onClear = vi.fn();
  const bar = (selected: number) => (
    <SelectionBar
      label="Selected mailboxes"
      selected={selected}
      count={`${selected} selected`}
      idle="Filters"
      clearLabel="Clear selection"
      onClear={onClear}
    >
      <button type="button">Suspend</button>
    </SelectionBar>
  );
  const { container, rerender } = await mount(bar(0));
  assert.equal(container.querySelector('[role="checkbox"]') === null, true);
  assert.equal(container.querySelector('[data-slot="selection-bar-idle"]')?.textContent, "Filters");

  await rerender(bar(2));
  assert.equal(container.querySelector('[role="checkbox"]') === null, true);
  assert.equal(container.querySelector('[role="status"]')?.textContent, "2 selected");
  assert.ok(button("Suspend"));
  await click(button("Clear selection"));
  assert.equal(onClear.mock.calls.length, 1);
});

test("an IconButton shows its label as the theme's tooltip, in the top layer, without repeating it as a description", async () => {
  const { hover } = tooltipClock();
  const { container } = await mount(
    <IconButton label="Archive" onClick={() => {}}>
      <svg aria-hidden="true" />
    </IconButton>,
  );
  const button = container.querySelector("button")!;
  assert.equal(button.getAttribute("aria-label"), "Archive");
  assert.equal(button.hasAttribute("title"), false);
  assert.equal(button.getAttribute("data-size"), "icon");
  await hover(button);
  const content = document.querySelector('[data-slot="tooltip-content"]:not([hidden])');
  assert.equal(content?.textContent?.includes("Archive"), true);
  // Portaled out of the button's own box, so no scrolling parent clips it.
  assert.equal(container.contains(content), false);
  assert.equal(button.hasAttribute("aria-describedby"), false);
});

// The document remembers the last input type, including a key pressed by a previous test.
async function focusAfterPress(element: HTMLElement) {
  await act(async () => {
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse" }));
    element.focus();
  });
}

test("a LabelTooltip describes its child when it adds words, and does not open on a script's focus", async () => {
  const { hover } = tooltipClock();
  const { container } = await mount(
    <LabelTooltip label="Archive (E)">
      <button type="button" aria-label="Archive">
        <svg aria-hidden="true" />
      </button>
    </LabelTooltip>,
  );
  const button = container.querySelector("button")!;
  const content = () => document.querySelector('[data-slot="tooltip-content"]:not([hidden])');
  // Focus a script moves after a press, as a dialog does when it opens or a menu when it closes, opens nothing.
  await focusAfterPress(button);
  assert.equal(content() === null, true);
  await hover(button);
  assert.equal(content()?.textContent?.includes("Archive (E)"), true);
  assert.equal(document.getElementById(button.getAttribute("aria-describedby")!)?.textContent, "Archive (E)");
});

test("a scroll around a hovered tooltip's trigger hides it at once, and a hover while it scrolls opens none", async () => {
  const { wait } = tooltipClock();
  const { container } = await mount(
    <>
      <div data-testid="list">
        {["@a.example", "@b.example"].map((name) => (
          <LabelTooltip key={name} label={name}>
            <div role="option" aria-selected={false}>
              {name}
            </div>
          </LabelTooltip>
        ))}
      </div>
      <div data-testid="elsewhere" />
    </>,
  );
  const list = container.querySelector('[data-testid="list"]')!;
  const [first, second] = list.querySelectorAll('[role="option"]');
  const content = () => document.querySelector<HTMLElement>('[data-slot="tooltip-content"][data-open]');
  // The open tooltip's words, or null: comparing elements would print a whole document when a check fails.
  const open = () => content()?.textContent ?? null;

  await pointerOver(first!);
  await wait(350);
  assert.equal(open(), "@a.example");
  // A box the trigger is not in scrolls: the tooltip stays.
  await act(async () => container.querySelector('[data-testid="elsewhere"]')!.dispatchEvent(new Event("scroll")));
  assert.equal(open(), "@a.example");

  // Its list scrolls: it closes, and is hidden at once instead of fading out beside a row that moved away.
  const hint = content()!;
  await act(async () => list.dispatchEvent(new Event("scroll")));
  assert.equal(open(), null);
  // Out of the page at once: no fade-out is left running beside the row.
  assert.equal(hint.hidden, true);
  assert.match(hint.className, /data-scrolled-away:invisible/);

  // A row the list brings under the resting pointer opens nothing while it scrolls, though one was open a moment ago.
  await pointerOver(second!);
  await wait(350);
  assert.equal(open(), null);
});

test("a hovered tooltip whose trigger then gets keyboard focus stays through a scroll", async () => {
  const { wait } = tooltipClock();
  const { container } = await mount(
    <div data-testid="list">
      <IconButton label="Mailboxes">
        <svg aria-hidden="true" />
      </IconButton>
    </div>,
  );
  const list = container.querySelector('[data-testid="list"]')!;
  const open = () => document.querySelector('[data-slot="tooltip-content"][data-open]')?.textContent ?? null;

  await pointerOver(button("Mailboxes"));
  await wait(350);
  assert.equal(open(), "Mailboxes");
  // A Tab onto the hovered button: the tooltip stays open without asking again, and focus now holds it.
  await act(async () => button("Mailboxes").focus());
  await act(async () => list.dispatchEvent(new Event("scroll")));
  assert.equal(open(), "Mailboxes");
});

test("a controlled tooltip a keyboard-focused control around its trigger opened stays through a scroll", async () => {
  // A play button over a whole video frame: its tooltip points at the round mark inside it, and opens on its focus.
  function Overlay() {
    const [focused, setFocused] = useState(false);
    return (
      <button type="button" aria-label="Play" onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}>
        <Tooltip open={focused}>
          <TooltipTrigger render={<span />}>
            <svg aria-hidden="true" />
          </TooltipTrigger>
          <TooltipContent>Play</TooltipContent>
        </Tooltip>
      </button>
    );
  }
  const { container } = await mount(
    <div data-testid="page">
      <Overlay />
    </div>,
  );
  const page = container.querySelector('[data-testid="page"]')!;
  const content = () => document.querySelector<HTMLElement>('[data-slot="tooltip-content"]')!;
  const shown = () => content().hasAttribute("data-open") && !content().hasAttribute("data-scrolled-away");

  await act(async () => button("Play").focus());
  assert.equal(shown(), true);
  await act(async () => page.dispatchEvent(new Event("scroll")));
  assert.equal(shown(), true);
});

test("a hover a scroll turns down leaves a tooltip open on keyboard focus elsewhere open", async () => {
  const { wait } = tooltipClock();
  const { container } = await mount(
    <>
      <InfoHint label="About quotas">Resets on the 1st</InfoHint>
      <div data-testid="list">
        <IconButton label="Mailboxes">
          <svg aria-hidden="true" />
        </IconButton>
      </div>
    </>,
  );
  const list = container.querySelector('[data-testid="list"]')!;
  const hint = button("About quotas");
  const open = () =>
    [...document.querySelectorAll('[data-slot="tooltip-content"][data-open]')].map((element) => element.textContent);

  // Tab sets the input modality. The test DOM needs us to move focus ourselves.
  await act(async () => {
    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
    hint.focus();
  });
  assert.deepEqual(open(), ["Resets on the 1st"]);
  // The list scrolls a button under the resting pointer. The note is warm, so the button's tooltip would open at once
  // and take over; the hover is turned down before it can close the note.
  await act(async () => document.body.dispatchEvent(new PointerEvent("pointermove", { bubbles: true })));
  await act(async () => list.dispatchEvent(new Event("scroll")));
  await pointerOver(button("Mailboxes"));
  await wait(50);
  assert.deepEqual(open(), ["Resets on the 1st"]);
});

test("a press gives the pointer's position, so a trigger a scroll carries under it opens nothing", async () => {
  const { wait } = tooltipClock();
  const { container } = await mount(
    <div data-testid="list">
      <IconButton label="Mailboxes">
        <svg aria-hidden="true" />
      </IconButton>
    </div>,
  );
  const list = container.querySelector('[data-testid="list"]')!;
  const open = () => document.querySelector('[data-slot="tooltip-content"][data-open]')?.textContent ?? null;

  // A press where the pointer rests, which no move has reported, then the list scrolls a button under it. A wheel
  // reports the position the same way in a browser; the test DOM's WheelEvent carries no coordinates.
  await act(async () =>
    list.dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse", clientX: 70, clientY: 30 }),
    ),
  );
  await act(async () => list.dispatchEvent(new Event("scroll")));
  await act(async () => {
    const init = { pointerType: "mouse", relatedTarget: document.body, clientX: 70, clientY: 30 };
    button("Mailboxes").dispatchEvent(new PointerEvent("pointerover", { ...init, bubbles: true }));
    button("Mailboxes").dispatchEvent(new PointerEvent("pointerenter", init));
  });
  await wait(350);
  assert.equal(open(), null);
});

test.each([
  { elapsed: 149, expected: null },
  { elapsed: 150, expected: "Mailboxes" },
])("a resting pointer $elapsed ms after the last scroll shows $expected", async ({ elapsed, expected }) => {
  const { wait, hover } = tooltipClock();
  const { container } = await mount(
    <IconButton label="Mailboxes">
      <svg aria-hidden="true" />
    </IconButton>,
  );
  const scroll = () => act(async () => container.dispatchEvent(new Event("scroll")));
  await act(async () => document.body.dispatchEvent(new PointerEvent("pointermove", { bubbles: true })));
  await scroll();
  await wait(100);
  await scroll();
  await wait(elapsed);
  await hover(button("Mailboxes"));
  assert.equal(document.querySelector('[data-slot="tooltip-content"][data-open]')?.textContent ?? null, expected);
});

test("a pointer that moves onto a trigger just after a scroll still opens its tooltip", async () => {
  const { wait } = tooltipClock();
  const { container } = await mount(
    <div data-testid="list">
      <IconButton label="Mailboxes">
        <svg aria-hidden="true" />
      </IconButton>
    </div>,
  );
  const list = container.querySelector('[data-testid="list"]')!;
  const open = () => document.querySelector('[data-slot="tooltip-content"][data-open]')?.textContent ?? null;

  await act(async () => document.body.dispatchEvent(new PointerEvent("pointermove", { bubbles: true })));
  await act(async () => list.dispatchEvent(new Event("scroll")));
  // The pointer arrives from elsewhere, so the person moved it: the hover counts, after the usual delay.
  await act(async () => {
    const init = { pointerType: "mouse", relatedTarget: document.body, clientX: 40, clientY: 12 };
    button("Mailboxes").dispatchEvent(new PointerEvent("pointerover", { ...init, bubbles: true }));
    button("Mailboxes").dispatchEvent(new PointerEvent("pointerenter", init));
    button("Mailboxes").dispatchEvent(new PointerEvent("pointermove", { ...init, bubbles: true }));
  });
  await wait(350);
  assert.equal(open(), "Mailboxes");
});

test("a hovered tooltip in a keyboard-focused table closes when the page around the table scrolls", async () => {
  const { wait } = tooltipClock();
  const { container } = await mount(
    <div data-testid="page">
      <div data-testid="table" tabIndex={0}>
        <LabelTooltip label="Sort descending">
          <a href="#address">Address</a>
        </LabelTooltip>
      </div>
    </div>,
  );
  const page = container.querySelector('[data-testid="page"]')!;
  const table = container.querySelector<HTMLElement>('[data-testid="table"]')!;
  const open = () => document.querySelector('[data-slot="tooltip-content"][data-open]')?.textContent ?? null;

  await act(async () => table.focus());
  await pointerOver(container.querySelector("a")!);
  await wait(350);
  assert.equal(open(), "Sort descending");
  // The table's focus did not open the hint, so it is not kept: only a control's own controlled tooltip is.
  await act(async () => page.dispatchEvent(new Event("scroll")));
  assert.equal(open(), null);
});

test("a hovered tooltip closes when the list it sits in scrolls, though the list has keyboard focus", async () => {
  const { wait } = tooltipClock();
  const { container } = await mount(
    <div data-testid="list" role="listbox" tabIndex={0}>
      <LabelTooltip label="@a.example">
        <div role="option" aria-selected={false}>
          @a.example
        </div>
      </LabelTooltip>
    </div>,
  );
  const list = container.querySelector<HTMLElement>('[data-testid="list"]')!;
  const open = () => document.querySelector('[data-slot="tooltip-content"][data-open]')?.textContent ?? null;

  await act(async () => list.focus());
  await pointerOver(list.querySelector('[role="option"]')!);
  await wait(350);
  assert.equal(open(), "@a.example");
  await act(async () => list.dispatchEvent(new Event("scroll")));
  assert.equal(open(), null);
});

test("a tooltip whose trigger took focus from the pointer closes on a scroll, though a later key makes it focus-visible", async () => {
  const { wait } = tooltipClock();
  const { container } = await mount(
    <div data-testid="list">
      <InfoHint label="About quotas">Resets on the 1st</InfoHint>
    </div>,
  );
  const list = container.querySelector('[data-testid="list"]')!;
  const hint = button("About quotas");
  const open = () => document.querySelector('[data-slot="tooltip-content"][data-open]') !== null;

  await pointerOver(hint);
  await wait(350);
  assert.equal(open(), true);
  // Focus from a press, which is not focus-visible; a browser starts matching it only on a later key, like PageDown.
  const matches = Element.prototype.matches;
  vi.spyOn(Element.prototype, "matches").mockImplementation(function (this: Element, selector: string) {
    return selector === ":focus-visible" ? false : matches.call(this, selector);
  });
  await act(async () => hint.focus());
  vi.restoreAllMocks();
  assert.equal(hint.matches(":focus-visible"), true);
  await act(async () => list.dispatchEvent(new Event("scroll")));
  assert.equal(open(), false);
});

test("an InfoHint opened by keyboard after focus was restored stays through a scroll while focus is on it", async () => {
  const { container } = await mount(
    <div data-testid="list">
      <InfoHint label="About quotas">Resets on the 1st</InfoHint>
    </div>,
  );
  const list = container.querySelector('[data-testid="list"]')!;
  const hint = button("About quotas");
  const open = () => document.querySelector('[data-slot="tooltip-content"][data-open]') !== null;

  // Focus restored after a press keeps the note closed. Enter then clicks without a pointer press.
  await focusAfterPress(hint);
  assert.equal(open(), false);
  await click(hint);
  assert.equal(open(), true);
  await act(async () => list.dispatchEvent(new Event("scroll")));
  assert.equal(open(), true);
});

test("a controlled tooltip that takes every change it is asked for stays shut while its list scrolls", async () => {
  const { wait } = tooltipClock();
  function Controlled() {
    // As a sidebar row does: whatever the tooltip asks for becomes its open state.
    const [open, setOpen] = useState(false);
    return (
      <Tooltip open={open} onOpenChange={setOpen}>
        <TooltipTrigger render={<div role="option" aria-selected={false} />}>@b.example</TooltipTrigger>
        <TooltipContent>@b.example</TooltipContent>
      </Tooltip>
    );
  }
  const { container } = await mount(
    <div data-testid="list">
      <LabelTooltip label="@a.example">
        <div role="option" aria-selected={false}>
          @a.example
        </div>
      </LabelTooltip>
      <Controlled />
    </div>,
  );
  const list = container.querySelector('[data-testid="list"]')!;
  const [first, second] = list.querySelectorAll('[role="option"]');
  const open = () => document.querySelector('[data-slot="tooltip-content"][data-open]')?.textContent ?? null;

  await pointerOver(first!);
  await wait(350);
  await act(async () => list.dispatchEvent(new Event("scroll")));
  await pointerOver(second!);
  await wait(350);
  assert.equal(open(), null);
});

test("an InfoHint a scroll closed shows again on a press, and a scroll closes the pressed note too", async () => {
  const { wait } = tooltipClock();
  const { container } = await mount(
    <div data-testid="list">
      <InfoHint label="About quotas">Resets on the 1st</InfoHint>
    </div>,
  );
  const list = container.querySelector('[data-testid="list"]')!;
  const hint = button("About quotas");
  const note = () => document.querySelector<HTMLElement>('[data-slot="tooltip-content"]')!;
  const shown = () => note().hasAttribute("data-open") && !note().hasAttribute("data-scrolled-away");

  await pointerOver(hint);
  await wait(350);
  assert.equal(shown(), true);
  await act(async () => list.dispatchEvent(new Event("scroll")));
  assert.equal(note().hasAttribute("data-open"), false);

  await wait(200);
  await click(hint, { detail: 1 });
  assert.equal(shown(), true);
  await wait(200);
  await act(async () => list.dispatchEvent(new Event("scroll")));
  assert.equal(note().hasAttribute("data-open"), false);
});

test("a LabelTooltip with no label, or inside a TooltipTrigger, adds nothing", async () => {
  const { container } = await mount(
    <>
      <LabelTooltip label={undefined}>
        <span data-testid="plain">Plain</span>
      </LabelTooltip>
      <Tooltip>
        <TooltipTrigger render={<IconButton label="Inner" />}>
          <svg aria-hidden="true" />
        </TooltipTrigger>
        <TooltipContent>Outer</TooltipContent>
      </Tooltip>
    </>,
  );
  assert.equal(container.querySelector('[data-testid="plain"]')?.hasAttribute("aria-describedby"), false);
  // One tooltip: the outer one, not a second of the IconButton's own.
  const contents = document.querySelectorAll('[data-slot="tooltip-content"]');
  assert.equal(contents.length, 1);
  assert.equal(contents[0]!.textContent, "Outer");
});

test("a LabelTooltip around a disabled button still opens, from a box around it", async () => {
  const { hover } = tooltipClock();
  const { container } = await mount(
    <LabelTooltip label="Generate the shots first">
      <button type="button" disabled>
        Export
      </button>
    </LabelTooltip>,
  );
  const box = container.querySelector('[data-slot="tooltip-disabled-trigger"]')!;
  assert.ok(box.contains(container.querySelector("button")));
  await hover(box);
  assert.equal(
    document
      .querySelector('[data-slot="tooltip-content"]:not([hidden])')
      ?.textContent?.includes("Generate the shots first"),
    true,
  );
});

test("a disabled or loading button keeps its own description without turning the wrapper into a trigger", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const { container } = await mount(
    <>
      <IconButton label="Export" tooltip="Generate the shots first" disabled />
      <IconButton label="Refresh" tooltip="Checking for changes" loading />
    </>,
  );
  await act(async () => new Promise((resolve) => setTimeout(resolve, 10)));
  for (const [index, hint] of ["Generate the shots first", "Checking for changes"].entries()) {
    const button = container.querySelectorAll("button")[index]!;
    assert.equal(button.disabled, true);
    const box = button.parentElement!;
    assert.equal(box.getAttribute("data-slot"), "tooltip-disabled-trigger");
    for (const name of ["type", "aria-describedby", "aria-labelledby", "tabindex"])
      assert.equal(box.hasAttribute(name), false, name);
    assert.equal(document.getElementById(button.getAttribute("aria-describedby")!)?.textContent, hint);
  }
  assert.deepEqual(
    warn.mock.calls.filter(([text]) => String(text).includes("[ui-sdk] tooltip")),
    [],
  );
});

test("a LabelTooltip as a trigger's render passes the trigger's click and ref on to its child", async () => {
  const { container } = await mount(
    <Dialog>
      <DialogTrigger
        render={
          <LabelTooltip label="New mailbox">
            <button type="button">New</button>
          </LabelTooltip>
        }
      />
      <DialogContent showCloseButton={false}>
        <DialogTitle>New mailbox</DialogTitle>
      </DialogContent>
    </Dialog>,
  );
  const button = container.querySelector("button")!;
  assert.equal(button.getAttribute("aria-haspopup"), "dialog");
  await click(button);
  assert.ok(document.querySelector('[data-slot="dialog-content"]'));
  // The dialog hands focus back through the trigger's ref, which only reaches the button if the tooltip passed it on.
  await act(async () => {
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  });
  await act(async () => new Promise((resolve) => setTimeout(resolve, 50)));
  assert.equal(document.querySelector('[data-slot="dialog-content"]') === null, true);
  assert.equal(document.activeElement, button);
});

test("a disabled child's tooltip describes the child, not the box it listens on, unless told not to", async () => {
  const { hover } = tooltipClock();
  const { container } = await mount(
    <>
      <LabelTooltip label="Generate the shots first">
        <button type="button" disabled data-testid="export">
          Export
        </button>
      </LabelTooltip>
      <LabelTooltip label="Delete" describe={false}>
        <button type="button" disabled aria-label="Delete" data-testid="delete">
          <svg aria-hidden="true" />
        </button>
      </LabelTooltip>
    </>,
  );
  const [exportBox, deleteBox] = container.querySelectorAll('[data-slot="tooltip-disabled-trigger"]');
  await hover(exportBox!);
  const exportButton = container.querySelector('[data-testid="export"]')!;
  const id = exportButton.getAttribute("aria-describedby");
  assert.ok(id);
  assert.equal(exportBox!.hasAttribute("aria-describedby"), false);
  assert.equal(document.getElementById(id)?.textContent, "Generate the shots first");
  await hover(deleteBox!);
  assert.equal(container.querySelector('[data-testid="delete"]')!.hasAttribute("aria-describedby"), false);
});

test("a LabelTooltip that repeats the name keeps an aria-describedby passed to it", async () => {
  const { hover } = tooltipClock();
  const { container } = await mount(
    <LabelTooltip label="Archive" aria-describedby="shortcut">
      <button type="button" aria-label="Archive">
        <svg aria-hidden="true" />
      </button>
    </LabelTooltip>,
  );
  const button = container.querySelector("button")!;
  await hover(button);
  assert.equal(button.getAttribute("aria-describedby"), "shortcut");
});

test("an icon-sized ToolbarButton and a SortableHead show their words in the theme's tooltip, not a native title", async () => {
  const { hover } = tooltipClock();
  const { container } = await mount(
    <>
      <Toolbar label="Formatting">
        <ToolbarButton aria-label="Bold">
          <svg aria-hidden="true" />
        </ToolbarButton>
      </Toolbar>
      <table>
        <thead>
          <tr>
            <SortableHead href="?sort=-name" direction="asc" title="Sort descending">
              Name
            </SortableHead>
          </tr>
        </thead>
      </table>
    </>,
  );
  const bold = container.querySelector('[data-slot="toolbar-button"]')!;
  await hover(bold);
  assert.equal(
    document.querySelector('[data-slot="tooltip-content"]:not([hidden])')?.textContent?.includes("Bold"),
    true,
  );
  // The tooltip repeats the name, so it is not a description too.
  assert.equal(bold.hasAttribute("aria-describedby"), false);
  const link = container.querySelector('[data-slot="sortable-head-link"]')!;
  assert.equal(link.hasAttribute("title"), false);
  await hover(link);
  assert.equal(
    [...document.querySelectorAll('[data-slot="tooltip-content"]')].some((content) =>
      content.textContent?.includes("Sort descending"),
    ),
    true,
  );
});

test("a LabelTooltip leaves the child's own state and data-slot alone", async () => {
  const { hover } = tooltipClock();
  const { container } = await mount(
    <>
      <LabelTooltip label="Bold (Ctrl+B)">
        <Toggle aria-label="Bold" defaultPressed data-testid="bold">
          <svg aria-hidden="true" />
        </Toggle>
      </LabelTooltip>
      <ToggleGroup defaultValue={["all"]} aria-label="Scope">
        <LabelTooltip label="Every folder">
          <ToggleGroupItem value="all" data-testid="all">
            All
          </ToggleGroupItem>
        </LabelTooltip>
      </ToggleGroup>
      <DropdownMenu>
        <LabelTooltip label="More actions">
          <DropdownMenuTrigger render={<button type="button" aria-label="More" data-testid="more" />}>
            <svg aria-hidden="true" />
          </DropdownMenuTrigger>
        </LabelTooltip>
        <DropdownMenuContent>
          <DropdownMenuItem>Rename</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>,
  );
  const bold = container.querySelector('[data-testid="bold"]')!;
  assert.equal(bold.getAttribute("data-pressed"), "");
  assert.equal(bold.getAttribute("data-slot"), "toggle");
  await hover(bold);
  assert.equal(bold.getAttribute("data-pressed"), "");
  assert.ok(bold.getAttribute("aria-describedby"));
  assert.equal(container.querySelector('[data-testid="all"]')!.getAttribute("data-pressed"), "");
  const more = container.querySelector('[data-testid="more"]')!;
  await click(more);
  assert.equal(more.getAttribute("aria-expanded"), "true");
  assert.ok(more.hasAttribute("data-open"));
});

test("a click on a tooltip does not reach what its trigger sits in", async () => {
  const { hover } = tooltipClock();
  const onRowClick = vi.fn();
  const { container } = await mount(
    <div role="presentation" onClick={onRowClick}>
      <LabelTooltip label="3 messages">
        <button type="button" data-testid="count" aria-label="Inbox">
          3
        </button>
      </LabelTooltip>
    </div>,
  );
  await hover(container.querySelector('[data-testid="count"]')!);
  const content = document.querySelector<HTMLElement>('[data-slot="tooltip-content"]')!;
  await act(async () => content.click());
  assert.equal(onRowClick.mock.calls.length, 0);
});

test("a LabelTooltip whose label starts repeating the name keeps the same child element", async () => {
  const mounts = vi.fn();
  function Child(props: React.ComponentProps<"button">) {
    // Counts how often React mounts the child, which a change in the tree around it would do again.
    React.useEffect(() => mounts(), []);
    return (
      <button type="button" aria-label="Theme" {...props}>
        <svg aria-hidden="true" />
      </button>
    );
  }
  const { rerender } = await mount(
    <LabelTooltip label="Theme: dark">
      <Child />
    </LabelTooltip>,
  );
  await rerender(
    <LabelTooltip label="Theme" describe={false}>
      <Child />
    </LabelTooltip>,
  );
  assert.equal(mounts.mock.calls.length, 1);
});

test("a ToolbarButton's tooltip can say more than its name, such as the shortcut", async () => {
  const { hover } = tooltipClock();
  const { container } = await mount(
    <Toolbar label="Formatting">
      <ToolbarButton aria-label="Bold" tooltip="Bold (Ctrl+B)">
        <svg aria-hidden="true" />
      </ToolbarButton>
    </Toolbar>,
  );
  const bold = container.querySelector('[data-slot="toolbar-button"]')!;
  assert.equal(bold.hasAttribute("title"), false);
  await hover(bold);
  assert.equal(
    document.querySelector('[data-slot="tooltip-content"]:not([hidden])')?.textContent?.includes("Bold (Ctrl+B)"),
    true,
  );
  assert.ok(bold.getAttribute("aria-describedby"));
});

test("a LabelTooltip reads a child that arrives as a lazy reference, as a server component's child does", async () => {
  const element = (
    <button type="button" aria-label="Archive" disabled>
      <svg aria-hidden="true" />
    </button>
  );
  // What React's server components hand a client component: a lazy node whose payload has already resolved.
  const payload = Object.assign(Promise.resolve(element), { status: "fulfilled", value: element });
  const lazy = { $$typeof: Symbol.for("react.lazy"), _payload: payload, _init: () => element };
  const { container } = await mount(
    <LabelTooltip label="Archive">{lazy as unknown as React.ReactElement}</LabelTooltip>,
  );
  assert.ok(container.querySelector('[data-slot="tooltip-disabled-trigger"] button[aria-label="Archive"]'));
});

test("a LabelTooltip reads through a lazy reference that resolves to another one", async () => {
  const element = (
    <button type="button" aria-label="Archive" disabled>
      <svg aria-hidden="true" />
    </button>
  );
  const lazyOf = (value: unknown) => ({
    $$typeof: Symbol.for("react.lazy"),
    _payload: Object.assign(Promise.resolve(value), { status: "fulfilled", value }),
    _init: () => value,
  });
  const { container } = await mount(
    <LabelTooltip label="Archive">{lazyOf(lazyOf(element)) as unknown as React.ReactElement}</LabelTooltip>,
  );
  assert.ok(container.querySelector('[data-slot="tooltip-disabled-trigger"] button[aria-label="Archive"]'));
});

test("a disabled child stays the same element as its tooltip opens", async () => {
  const { hover } = tooltipClock();
  const { container } = await mount(
    <LabelTooltip label="Generate the shots first">
      <button type="button" disabled>
        Export
      </button>
    </LabelTooltip>,
  );
  const before = container.querySelector("button")!;
  await hover(container.querySelector('[data-slot="tooltip-disabled-trigger"]')!);
  assert.ok(before.getAttribute("aria-describedby"));
  assert.equal(container.querySelector("button"), before);
});

test("a TimeSeriesChart's arrow keys stop on every step, gaps and zero bars too, and Escape closes the reading", async () => {
  const tooltip = () => document.querySelector<HTMLElement>(".ts-chart-tooltip");
  const press = (target: Element, key: string) =>
    act(async () => {
      target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    });
  const lines = await mount(
    <TimeSeriesChart
      label="Delay"
      times={[0, 1, 2, 3]}
      series={[{ key: "delay", label: "Delay", color: "var(--chart-1)", values: [4, null, null, 6] }]}
      formatValue={(value) => `${value} ms`}
      formatTime={(time) => `T${time}`}
      initialWidth={480}
    />,
  );
  const svg = lines.container.querySelector("svg[role]")!;
  await act(async () => (svg as SVGElement).focus());
  assert.equal(tooltip()?.textContent, "T0Delay4 ms");
  await press(svg, "ArrowRight");
  assert.equal(tooltip()?.textContent, "T1Delay—");
  await press(svg, "ArrowRight");
  assert.equal(tooltip()?.textContent, "T2Delay—");
  // Escape closes the reading and leaves the chart focused; the arrows open it again.
  const outer = vi.fn((event: KeyboardEvent) => event.key);
  document.addEventListener("keydown", outer);
  await press(svg, "Escape");
  assert.equal(tooltip()?.hidden, true);
  assert.equal(document.activeElement, svg);
  const escapes = () => outer.mock.results.filter((result) => result.value === "Escape").length;
  assert.equal(escapes(), 0);
  await press(svg, "ArrowRight");
  assert.equal(tooltip()?.hidden, false);
  // With nothing focused, Escape is left to an enclosing dialog.
  await press(svg, "Escape");
  await press(svg, "Escape");
  assert.equal(escapes(), 1);
  document.removeEventListener("keydown", outer);
  await lines.unmount();
  mounted.splice(mounted.indexOf(lines), 1);

  const bars = await mount(
    <TimeSeriesChart
      label="Messages"
      times={[0, 1, 2]}
      series={[
        { key: "sent", label: "Sent", color: "var(--chart-1)", values: [3, 0, 5] },
        { key: "received", label: "Received", color: "var(--chart-2)", values: [1, 0, 2] },
      ]}
      kind="bars"
      stacked
      formatValue={String}
      formatTime={(time) => `T${time}`}
      initialWidth={480}
    />,
  );
  const barSvg = bars.container.querySelector("svg[role]")!;
  await act(async () => (barSvg as SVGElement).focus());
  await press(barSvg, "ArrowRight");
  assert.equal(tooltip()?.textContent, "T1Sent0Received0");
});

test("inside a dialog, Escape closes a chart's reading before the dialog", async () => {
  const onOpenChange = vi.fn();
  await mount(
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false}>
        <DialogTitle>Traffic</DialogTitle>
        <TimeSeriesChart
          label="Delay"
          times={[0, 1, 2]}
          series={[{ key: "delay", label: "Delay", color: "var(--chart-1)", values: [4, 5, 6] }]}
          formatValue={String}
          formatTime={(time) => `T${time}`}
          initialWidth={480}
        />
      </DialogContent>
    </Dialog>,
  );
  const svg = document.querySelector('[role="dialog"] svg[role]')!;
  const press = () =>
    act(async () => {
      svg.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    });
  await act(async () => (svg as SVGElement).focus());
  assert.equal(document.querySelector<HTMLElement>(".ts-chart-tooltip")?.hidden, false);
  await press();
  assert.equal(document.querySelector<HTMLElement>(".ts-chart-tooltip")?.hidden, true);
  assert.equal(onOpenChange.mock.calls.length, 0);
  await press();
  assert.deepEqual(onOpenChange.mock.calls[0]?.slice(0, 1), [false]);
});

test("a TimeSeriesChart's arrow keys go on from the step the pointer last pointed at", async () => {
  const view = await mount(
    <TimeSeriesChart
      label="Messages"
      times={[0, 1, 2, 3]}
      series={[{ key: "sent", label: "Sent", color: "var(--chart-1)", values: [2, 9, 1, 9] }]}
      kind="bars"
      formatValue={String}
      formatTime={(time) => `T${time}`}
      initialWidth={400}
      height={200}
    />,
  );
  const svg = view.container.querySelector("svg[role]")!;
  // happy-dom lays nothing out, so the SVG is given the box it was drawn for.
  const box = { x: 0, y: 0, left: 0, top: 0, right: 400, bottom: 200, width: 400, height: 200 };
  svg.getBoundingClientRect = () => ({ ...box, toJSON: () => box });
  await act(async () => (svg as SVGElement).focus());
  // Low on the short third bar, where TanStack's own grouped focus would have picked the bar over the step's target.
  const bar = svg.querySelectorAll(".ts-chart__bar-y path")[2]!;
  const x = Number(/^M([\d.]+)/.exec(bar.getAttribute("d") ?? "")?.[1]) + 4;
  await act(async () => {
    svg.dispatchEvent(
      new PointerEvent("pointermove", { bubbles: true, pointerType: "mouse", clientX: x, clientY: 190 }),
    );
  });
  const title = () => document.querySelector(".ts-chart-tooltip__title")?.textContent;
  assert.equal(title(), "T2");
  await act(async () => {
    svg.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }));
  });
  assert.equal(title(), "T3");
});

test("on a dense TimeSeriesChart, pointing at the edge of a value's dot reads that value, not its neighbour's", async () => {
  const times = Array.from({ length: 60 }, (_, index) => index);
  const view = await mount(
    <TimeSeriesChart
      label="Speed"
      times={times}
      series={[{ key: "speed", label: "Speed", color: "var(--chart-1)", values: times }]}
      formatValue={String}
      formatTime={(time) => `T${time}`}
      initialWidth={240}
      height={200}
    />,
  );
  const svg = view.container.querySelector("svg[role]")!;
  const box = { x: 0, y: 0, left: 0, top: 0, right: 240, bottom: 200, width: 240, height: 200 };
  svg.getBoundingClientRect = () => ({ ...box, toJSON: () => box });
  // The latest value's dot; its left edge lies nearer the step before it than its own.
  const dot = [...svg.querySelectorAll("circle")].at(-1)!;
  const [cx, cy] = [Number(dot.getAttribute("cx")), Number(dot.getAttribute("cy"))];
  await act(async () => {
    svg.dispatchEvent(
      new PointerEvent("pointermove", { bubbles: true, pointerType: "mouse", clientX: cx - 3, clientY: cy }),
    );
  });
  assert.equal(document.querySelector(".ts-chart-tooltip__title")?.textContent, "T59");
  // The arrow keys go on from that step.
  await act(async () => {
    svg.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true }));
  });
  assert.equal(document.querySelector(".ts-chart-tooltip__title")?.textContent, "T58");
});
