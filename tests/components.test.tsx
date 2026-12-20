// The browser environment has to come first: see support/dom.ts.
import { click, mountPerTest } from "./support/render.tsx";
import assert from "node:assert/strict";
import { test, vi } from "vitest";
import { act, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmButton, ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { GuardedDialog } from "@/components/ui/guarded-dialog";
import { InfoHint } from "@/components/ui/info-hint";
import { LinkRow } from "@/components/ui/link-row";
import { Progress } from "@/components/ui/progress";
import { SearchInput } from "@/components/ui/search-input";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { rowClickHandler } from "@/components/ui/table-row";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useOpenCount } from "@/components/ui/use-open-count";
import { CopyButton } from "@/components/ui/copy-button";

const { mount, mounted } = mountPerTest();

const button = (name: string) => {
  const match = [...document.querySelectorAll("button")].find(
    (element) => (element.getAttribute("aria-label") ?? element.textContent?.trim()) === name,
  );
  assert.ok(match, `a button named ${name}`);
  return match;
};

test("a loading Button stops activation, as a link too, and lets it through again when done", async () => {
  const onClick = vi.fn();
  const { container, rerender } = await mount(
    <Button loading render={<a href="#next" onClick={onClick} />}>
      Continue
    </Button>,
  );
  const link = container.querySelector("a")!;
  assert.equal(link.getAttribute("aria-disabled"), "true");
  const blocked = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
  await act(async () => void link.dispatchEvent(blocked));
  assert.equal(onClick.mock.calls.length, 0);
  assert.equal(blocked.defaultPrevented, true);

  await rerender(<Button render={<a href="#next" onClick={onClick} />}>Continue</Button>);
  await click(container.querySelector("a")!);
  assert.equal(onClick.mock.calls.length, 1);
});

test("a disabled Button given a render element is aria-disabled and stops activation, like a loading one", async () => {
  const onClick = vi.fn();
  const link = (disabled: boolean) => (
    <Button disabled={disabled} render={<a href="#next" onClick={onClick} />}>
      Continue
    </Button>
  );
  const { container, rerender } = await mount(link(true));
  const anchor = container.querySelector("a")!;
  assert.equal(anchor.getAttribute("aria-disabled"), "true");
  // Not busy: nothing is in progress, so no spinner either.
  assert.equal(anchor.getAttribute("aria-busy"), null);
  assert.equal(anchor.querySelector('[data-slot="spinner"]') === null, true);
  const blocked = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
  await act(async () => void anchor.dispatchEvent(blocked));
  assert.equal(onClick.mock.calls.length, 0);
  assert.equal(blocked.defaultPrevented, true);

  await rerender(link(false));
  assert.equal(container.querySelector("a")!.getAttribute("aria-disabled") === null, true);
  await click(container.querySelector("a")!);
  assert.equal(onClick.mock.calls.length, 1);

  // A native button is disabled by the attribute alone.
  await rerender(<Button disabled>Save</Button>);
  assert.equal(button("Save").disabled, true);
  assert.equal(button("Save").getAttribute("aria-disabled"), null);
});

test("an InfoHint toggles on every tap or click, and on Enter", async () => {
  await mount(<InfoHint label="About quotas">Resets on the 1st</InfoHint>);
  const hint = button("About quotas");
  // The closed note stays in the page, hidden, so the button's description is there before it opens.
  const shown = () => document.querySelector<HTMLElement>('[data-slot="tooltip-content"]')?.hidden === false;
  // A press the way a browser sends it: pointerdown, focus, pointerup, then a click that counts one press.
  const tap = async () => {
    await act(async () => {
      hint.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, pointerType: "touch" }));
      hint.focus();
      hint.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, cancelable: true, pointerType: "touch" }));
    });
    await click(hint, { detail: 1 });
  };

  assert.equal(shown(), false);
  for (const expected of [true, false, true, false]) {
    await tap();
    assert.equal(shown(), expected);
  }

  // Enter and Space arrive as a click with no press behind it.
  for (const expected of [true, false, true]) {
    await click(hint);
    assert.equal(shown(), expected);
  }
});

test("a Progress bar scales to its max, and sweeps without a value", async () => {
  const { container, rerender } = await mount(<Progress value={50} max={200} aria-label="Import" />);
  const bar = () => container.querySelector<HTMLElement>('[data-slot="progress-indicator"]')!;
  // The bar is as wide as its share of the track, from the track's start, and moves no further.
  assert.equal(bar().style.width, "25%");
  assert.equal(bar().style.transform, "");
  assert.equal(container.querySelector('[role="progressbar"]')?.getAttribute("aria-valuemax"), "200");
  await rerender(<Progress aria-label="Import" />);
  assert.match(bar().className, /animate-progress-sweep/);
});

test("a LinkRow runs the row's own onClick first and stays put when it prevents the default", async () => {
  const navigate = vi.fn();
  const clicks: boolean[] = [];
  await mount(
    <Table>
      <TableBody>
        <LinkRow href="/one" navigate={navigate}>
          <TableCell>one</TableCell>
        </LinkRow>
        <LinkRow
          href="/two"
          navigate={navigate}
          onClick={(event) => {
            clicks.push(true);
            event.preventDefault();
          }}
        >
          <TableCell>two</TableCell>
        </LinkRow>
      </TableBody>
    </Table>,
  );
  const cell = (text: string) => [...document.querySelectorAll("td")].find((td) => td.textContent === text)!;
  await click(cell("one"));
  assert.deepEqual(
    navigate.mock.calls.map((args) => args),
    [["/one"]],
  );
  await click(cell("two"));
  assert.deepEqual(clicks, [true]);
  assert.equal(navigate.mock.calls.length, 1);
});

test("a Tooltip works with no provider around it", async () => {
  await mount(
    <Tooltip open>
      <TooltipTrigger>Info</TooltipTrigger>
      <TooltipContent>Archived after 30 days</TooltipContent>
    </Tooltip>,
  );
  assert.match(document.body.textContent ?? "", /Archived after 30 days/);
});

test("an uncontrolled Switch toggles, and submits like a checkbox", async () => {
  const { container } = await mount(
    <form>
      <Switch name="digest" defaultChecked aria-label="Weekly digest" />
    </form>,
  );
  const form = container.querySelector("form")!;
  const toggle = button("Weekly digest");
  assert.equal(toggle.getAttribute("aria-checked"), "true");
  assert.match(toggle.className, /\bpeer\b/);
  assert.equal(new FormData(form).get("digest"), "on");

  await click(toggle);
  assert.equal(toggle.getAttribute("aria-checked"), "false");
  assert.equal(new FormData(form).get("digest"), null);
});

test("a controlled Switch reports the change and waits for its owner", async () => {
  const onCheckedChange = vi.fn();
  const { container } = await mount(
    <form>
      <Switch name="notify" value="email" checked={false} onCheckedChange={onCheckedChange} aria-label="Notify" />
      <Switch name="muted" checked disabled onCheckedChange={() => {}} aria-label="Muted" />
    </form>,
  );
  await click(button("Notify"));
  assert.deepEqual(
    onCheckedChange.mock.calls.map(([value]) => [value]),
    [[true]],
  );
  assert.equal(button("Notify").getAttribute("aria-checked"), "false");
  // A disabled switch is left out of the form, like a disabled checkbox.
  const data = new FormData(container.querySelector("form")!);
  assert.deepEqual([...data.keys()], []);
});

test("Enter flips a Switch and leaves a Checkbox alone, and neither submits the form around it", async () => {
  const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
  const { container } = await mount(
    <form>
      <Switch name="ipv6" aria-label="IPv6" />
      <Checkbox name="group" aria-label="Group" />
      <button type="submit">Save</button>
    </form>,
  );
  container.querySelector("form")!.addEventListener("submit", onSubmit);
  const enter = (element: Element) =>
    act(async () => {
      element.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    });
  await enter(button("IPv6"));
  await enter(container.querySelector('[role="checkbox"]')!);
  assert.equal(onSubmit.mock.calls.length, 0);
  assert.equal(button("IPv6").getAttribute("aria-checked"), "true");
  assert.equal(container.querySelector('[role="checkbox"]')!.getAttribute("aria-checked"), "false");
  // The form still submits from its own button.
  await click(button("Save"));
  assert.equal(onSubmit.mock.calls.length, 1);
});

/** UI SDK resets a switch a task after the form's reset event, once the page has had its say. */
const afterReset = () => act(async () => void (await new Promise((resolve) => setTimeout(resolve))));

test("a form reset puts an uncontrolled Switch back to its default, and its form data with it", async () => {
  const onCheckedChange = vi.fn();
  const settings = (digestDefault: boolean) => (
    <>
      <form id="settings">
        <Switch
          name="digest"
          defaultChecked={digestDefault}
          onCheckedChange={onCheckedChange}
          aria-label="Weekly digest"
        />
        <Switch name="notify" checked onCheckedChange={() => {}} aria-label="Notify" />
      </form>
      {/* Outside the form, joined to it by the form attribute. */}
      <Switch form="settings" name="sms" aria-label="Text messages" />
    </>
  );
  const { container, rerender } = await mount(settings(false));
  const form = container.querySelector("form")!;
  const names = ["Weekly digest", "Notify", "Text messages"];
  const shown = () => names.map((name) => button(name).getAttribute("aria-checked"));
  const submitted = () => [...new FormData(form).keys()];

  await click(button("Weekly digest"));
  await click(button("Text messages"));
  assert.deepEqual(shown(), ["true", "true", "true"]);
  assert.deepEqual(submitted(), ["digest", "notify", "sms"]);

  // Like a checkbox, an uncontrolled switch goes back to its default; the controlled one keeps what its owner says.
  // Either way the form submits what the switch shows. The change is reported, with "reset" as its reason.
  await act(async () => form.reset());
  await afterReset();
  assert.deepEqual(shown(), ["false", "true", "false"]);
  assert.deepEqual(submitted(), ["notify"]);
  assert.equal(onCheckedChange.mock.calls.length, 2);
  assert.equal(onCheckedChange.mock.calls[1]![0], false);
  assert.equal((onCheckedChange.mock.calls[1]![1] as { reason?: string }).reason, "reset");

  // A reset lands on the default the page renders now, such as the value an action saved.
  await rerender(settings(true));
  await act(async () => form.reset());
  await afterReset();
  assert.deepEqual(shown(), ["true", "true", "false"]);
  assert.deepEqual(submitted(), ["digest", "notify"]);
});

test("a cancelled form reset leaves a Switch alone, as a browser leaves a checkbox", async () => {
  const settings = (cancel: boolean) => (
    <form
      onReset={(event) => {
        if (cancel) event.preventDefault();
      }}
    >
      <Switch name="digest" aria-label="Weekly digest" />
      <Switch name="sms" defaultChecked aria-label="Text messages" />
      <button type="reset">Reset</button>
    </form>
  );
  const { container, rerender } = await mount(settings(true));
  const form = container.querySelector("form")!;
  const submitted = () => [...new FormData(form).keys()];
  const shown = () => ["Weekly digest", "Text messages"].map((name) => button(name).getAttribute("aria-checked"));

  await click(button("Weekly digest"));
  await click(button("Text messages"));
  assert.deepEqual(submitted(), ["digest"]);

  // The page says no in React's onReset, which runs at the root, after the listeners on the form itself. Only what
  // the switches show is checked here: happy-dom resets the native checkboxes behind them, cancelled or not.
  await act(async () => form.reset());
  await afterReset();
  assert.deepEqual(shown(), ["true", "false"]);
  await click(button("Reset"));
  await afterReset();
  assert.deepEqual(shown(), ["true", "false"]);
  // A listener outside React that cancels it counts the same.
  const refuse = (event: Event) => event.preventDefault();
  await rerender(settings(false));
  document.addEventListener("reset", refuse);
  await click(button("Reset"));
  await afterReset();
  document.removeEventListener("reset", refuse);
  assert.deepEqual(shown(), ["true", "false"]);

  // A reset that goes through takes both back to their defaults.
  await click(button("Reset"));
  await afterReset();
  assert.deepEqual(shown(), ["false", "true"]);
  assert.deepEqual(submitted(), ["sms"]);
});

test("a Switch still submits what it shows after React resets the form of a finished action", async () => {
  const submitted: (string | null)[] = [];
  function Settings() {
    // The saved value comes back as the new default, the way a Server Action's revalidated page would bring it.
    const [saved, setSaved] = useState(false);
    return (
      <form
        action={async (data) => {
          submitted.push(data.get("digest") as string | null);
          setSaved(data.get("digest") === "on");
        }}
      >
        <Switch name="digest" defaultChecked={saved} aria-label="Weekly digest" />
        <input name="note" defaultValue="" aria-label="Note" />
        <button type="submit">Save</button>
      </form>
    );
  }
  const { container } = await mount(<Settings />);
  const form = container.querySelector("form")!;
  const submit = () => act(async () => form.requestSubmit(button("Save")));

  await click(button("Weekly digest"));
  await submit();
  assert.equal(button("Weekly digest").getAttribute("aria-checked"), "true");
  assert.equal(new FormData(form).get("digest"), "on");

  // Editing another field and saving again keeps the switch on.
  container.querySelector<HTMLInputElement>('[name="note"]')!.value = "Mondays";
  await submit();
  assert.deepEqual(submitted, ["on", "on"]);
});

test("rowClickHandler opens the row, but not from its buttons, other mouse buttons or a text selection", async () => {
  const activate = vi.fn();
  await mount(
    <Table>
      <TableBody>
        <TableRow onClick={rowClickHandler(activate)}>
          <TableCell>hello@example.com</TableCell>
          <TableCell>
            <button type="button">Copy</button>
            <span data-row-ignore>Pinned</span>
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>,
  );
  const cell = [...document.querySelectorAll("td")].find(({ textContent }) => textContent === "hello@example.com")!;
  await click(cell);
  assert.equal(activate.mock.calls.length, 1);

  await click(button("Copy"));
  await click(document.querySelector("[data-row-ignore]")!);
  await click(cell, { button: 1 });
  assert.equal(activate.mock.calls.length, 1);

  vi.spyOn(window, "getSelection").mockImplementation(() => ({ toString: () => "hello" }) as Selection);
  await click(cell);
  assert.equal(activate.mock.calls.length, 1);
});

test("a Table marks hidden content to the right and a scrolled header", async () => {
  const { container } = await mount(
    <Table>
      <TableBody>
        <TableRow>
          <TableCell>wide</TableCell>
        </TableRow>
      </TableBody>
    </Table>,
  );
  const scroller = container.querySelector<HTMLElement>('[data-slot="table-container"]')!;
  const layout = { scrollLeft: 0, clientWidth: 300, scrollWidth: 800, scrollTop: 0 };
  for (const key of Object.keys(layout) as (keyof typeof layout)[]) {
    Object.defineProperty(scroller, key, { configurable: true, get: () => layout[key] });
  }
  const scroll = () => act(async () => void scroller.dispatchEvent(new Event("scroll")));

  await scroll();
  assert.equal(scroller.dataset.overflow, "end");
  assert.equal(scroller.dataset.scrolled, undefined);

  Object.assign(layout, { scrollLeft: 500, scrollTop: 40 });
  await scroll();
  assert.equal(scroller.dataset.overflow, undefined);
  assert.equal(scroller.dataset.scrolled, "true");
});

test("a Table's container takes keyboard focus only while it scrolls, and is a region when the table is named", async () => {
  const table = (label?: string) => (
    <Table aria-label={label}>
      <TableBody>
        <TableRow>
          <TableCell>wide</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
  const { container, rerender } = await mount(table());
  const scroller = container.querySelector<HTMLElement>('[data-slot="table-container"]')!;
  const layout = { clientWidth: 300, scrollWidth: 300, clientHeight: 200, scrollHeight: 200 };
  for (const key of Object.keys(layout) as (keyof typeof layout)[]) {
    Object.defineProperty(scroller, key, { configurable: true, get: () => layout[key] });
  }
  const scroll = () => act(async () => void scroller.dispatchEvent(new Event("scroll")));

  // A table that fits adds no tab stop.
  await scroll();
  assert.equal(scroller.getAttribute("tabindex"), null);
  assert.equal(scroller.getAttribute("role"), null);

  layout.scrollWidth = 800;
  await scroll();
  assert.equal(scroller.getAttribute("tabindex"), "0");
  // No name was given, and the component has no words of its own to make one from.
  assert.equal(scroller.getAttribute("role"), null);
  assert.equal(scroller.getAttribute("aria-label"), null);

  await rerender(table("Mailboxes"));
  assert.equal(scroller.getAttribute("role"), "region");
  assert.equal(scroller.getAttribute("aria-label"), "Mailboxes");
  assert.equal(container.querySelector("table")!.getAttribute("aria-label"), "Mailboxes");

  // A height-limited container scrolls down instead.
  Object.assign(layout, { scrollWidth: 300, scrollHeight: 900 });
  await scroll();
  assert.equal(scroller.getAttribute("tabindex"), "0");
});

test("Dialog and Sheet name their close buttons with the label they are given", async () => {
  await mount(
    <Dialog open>
      <DialogContent closeLabel="关闭">
        <DialogTitle>重命名</DialogTitle>
        <DialogDescription>旧名字会退信。</DialogDescription>
        <DialogFooter showCloseButton closeLabel="取消" />
      </DialogContent>
    </Dialog>,
  );
  assert.ok(button("关闭"));
  assert.ok(button("取消"));
  await mounted.pop()!.unmount();

  await mount(
    <Dialog open>
      <DialogContent showCloseButton={false}>
        <DialogTitle>Rename</DialogTitle>
        <DialogDescription>No close button.</DialogDescription>
      </DialogContent>
    </Dialog>,
  );
  assert.equal(document.querySelectorAll("button").length, 0);
  await mounted.pop()!.unmount();

  await mount(
    <Sheet open>
      <SheetContent closeLabel="Close details">
        <SheetTitle>hello@example.com</SheetTitle>
        <SheetDescription>Details</SheetDescription>
      </SheetContent>
    </Sheet>,
  );
  assert.ok(button("Close details"));
});

const copy = (text: string) => <CopyButton text={text} label="Copy" copiedLabel="Copied" failedLabel="Copy failed" />;

test("the copy button reports a failed copy instead of throwing", async () => {
  const clipboard = (value: unknown) => Object.defineProperty(navigator, "clipboard", { configurable: true, value });
  const status = () => document.querySelector('[role="status"]')?.textContent;

  const writeText = vi.fn(async () => {});
  clipboard({ writeText });
  await mount(copy("pnpm dlx shadcn@latest add @abnormal/button"));
  await click(button("Copy"));
  assert.deepEqual(writeText.mock.calls[0], ["pnpm dlx shadcn@latest add @abnormal/button"]);
  assert.equal(status(), "Copied");
  await mounted.pop()!.unmount();

  for (const unavailable of [{ writeText: async () => Promise.reject(new Error("Denied")) }, undefined]) {
    clipboard(unavailable);
    await mount(copy("x"));
    await click(button("Copy"));
    assert.equal(status(), "Copy failed");
    // The outcome is announced once, by the status message; the focused button keeps its name.
    assert.ok(button("Copy"));
    assert.equal(document.querySelector("button svg")?.getAttribute("class")?.includes("lucide-x"), true);
    await mounted.pop()!.unmount();
  }
});

test("without text the copy button copies the code beside it, line breaks included", async () => {
  const writeText = vi.fn(async () => {});
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  // A highlighted block: token spans with <br> between the lines, as src/highlight.ts writes them.
  const html = '<span class="sk-keyword">const</span><span> a = 1;</span><br><span>a &lt; 2;</span><br>';
  await mount(
    <div>
      <pre>
        <code dangerouslySetInnerHTML={{ __html: html }} />
      </pre>
      <CopyButton label="Copy" copiedLabel="Copied" failedLabel="Copy failed" />
    </div>,
  );
  await click(button("Copy"));
  assert.deepEqual(writeText.mock.calls[0], ["const a = 1;\na < 2;\n"]);
  await mounted.pop()!.unmount();

  // Nothing to copy beside it: a failed copy, not an empty clipboard.
  await mount(<CopyButton label="Copy" copiedLabel="Copied" failedLabel="Copy failed" />);
  await click(button("Copy"));
  assert.equal(writeText.mock.calls.length, 1);
  assert.equal(document.querySelector('[role="status"]')?.textContent, "Copy failed");
});

test("the copy button does nothing when a copy settles after it has gone", async () => {
  let settle = () => {};
  const writeText = () => new Promise<void>((resolve) => (settle = resolve));
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  await mount(copy("x"));
  await click(button("Copy"));
  await mounted.pop()!.unmount();

  const setTimeout = vi.spyOn(globalThis, "setTimeout");
  await act(async () => settle());
  assert.equal(setTimeout.mock.calls.filter(([, delay]) => delay === 1500).length, 0);
});

/** Escape, the way a keyboard sends it, at the document. */
const pressEscape = () =>
  act(async () => {
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
  });

/** A press on the backdrop, the way a pointer sends it, a tick after the dialog mounts. */
const pressOutside = async () => {
  await act(async () => void (await new Promise((resolve) => setTimeout(resolve, 0))));
  const backdrop = document.querySelector('[data-slot="dialog-backdrop"], [data-slot="alert-dialog-backdrop"]');
  assert.ok(backdrop, "a backdrop");
  await act(async () => {
    for (const type of ["pointerdown", "pointerup"]) {
      backdrop.dispatchEvent(
        new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, pointerType: "mouse" }),
      );
    }
    backdrop.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }));
  });
};

test("a GuardedDialog closes by Escape, an outside press and its close button, but not while pending", async () => {
  const onOpenChange = vi.fn();
  const dialog = (pending: boolean) => (
    <GuardedDialog open onOpenChange={onOpenChange} pending={pending} closeLabel="Close">
      <DialogTitle>Rename mailbox</DialogTitle>
      <DialogDescription>The old name bounces.</DialogDescription>
    </GuardedDialog>
  );
  const asked = () => onOpenChange.mock.calls.map((args) => args[0]);
  const { rerender } = await mount(dialog(false));

  // Each way out works while idle, so the silence below is the guard's doing.
  await pressEscape();
  await pressOutside();
  await click(button("Close"));
  assert.deepEqual(asked(), [false, false, false]);

  await rerender(dialog(true));
  await pressEscape();
  await pressOutside();
  assert.equal(
    [...document.querySelectorAll("button")].some((element) => element.getAttribute("aria-label") === "Close"),
    false,
  );
  assert.equal(asked().length, 3);
  assert.match(document.body.textContent ?? "", /Rename mailbox/);
});

test("a GuardedDialog passes its root props and the change details on", async () => {
  const onOpenChange = vi.fn();
  const outside = document.createElement("button");
  outside.textContent = "Kept";
  document.body.append(outside);
  try {
    await mount(
      <GuardedDialog
        open
        onOpenChange={onOpenChange}
        pending={false}
        closeLabel="Close"
        dialogProps={{ persistentElements: () => [outside] }}
      >
        <DialogTitle>Rename mailbox</DialogTitle>
      </GuardedDialog>,
    );
    await act(async () => void (await new Promise((resolve) => setTimeout(resolve, 0))));
    // The persistent element stays usable while the rest of the page is inert, and a press on it keeps the dialog.
    assert.equal(outside.closest("[inert]"), null);
    await act(async () => {
      for (const type of ["pointerdown", "pointerup"]) {
        outside.dispatchEvent(
          new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, pointerType: "mouse" }),
        );
      }
      outside.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }));
    });
    assert.equal(onOpenChange.mock.calls.length, 0);

    await pressEscape();
    const [open, details] = onOpenChange.mock.calls[0]! as [boolean, { reason: string }];
    assert.equal(open, false);
    assert.equal(details.reason, "escape-key");
  } finally {
    outside.remove();
  }
});

const confirmProps = {
  title: "Delete mailbox?",
  description: "Its mail goes with it.",
  confirmLabel: "Delete",
  cancelLabel: "Keep",
};

test("a ConfirmDialog without pending closes itself on confirm and on cancel", async () => {
  const onOpenChange = vi.fn();
  const onConfirm = vi.fn();
  await mount(<ConfirmDialog open onOpenChange={onOpenChange} onConfirm={onConfirm} {...confirmProps} />);
  const asked = () => onOpenChange.mock.calls.map((args) => args[0]);

  await click(button("Delete"));
  assert.equal(onConfirm.mock.calls.length, 1);
  assert.deepEqual(asked(), [false]);
  await click(button("Keep"));
  assert.equal(onConfirm.mock.calls.length, 1);
  assert.deepEqual(asked(), [false, false]);
});

test("a ConfirmDialog given pending leaves closing to its caller, and cannot be closed while pending", async () => {
  const onOpenChange = vi.fn();
  const onConfirm = vi.fn();
  const dialog = (pending: boolean) => (
    <ConfirmDialog open onOpenChange={onOpenChange} onConfirm={onConfirm} pending={pending} {...confirmProps} />
  );
  const { rerender } = await mount(dialog(false));

  // Confirming starts the work and the dialog stays for it.
  await click(button("Delete"));
  assert.equal(onConfirm.mock.calls.length, 1);
  assert.equal(onOpenChange.mock.calls.length, 0);

  await rerender(dialog(true));
  assert.equal(button("Delete").disabled, true);
  assert.equal(button("Delete").getAttribute("aria-busy"), "true");
  assert.equal(button("Keep").disabled, true);
  await click(button("Delete"));
  await click(button("Keep"));
  await pressEscape();
  assert.equal(onConfirm.mock.calls.length, 1);
  assert.equal(onOpenChange.mock.calls.length, 0);

  // Done: the caller may close it, and so may the user.
  await rerender(dialog(false));
  await click(button("Keep"));
  assert.deepEqual(
    onOpenChange.mock.calls.map((args) => args[0]),
    [false],
  );
});

test("a ConfirmButton asks first, and runs the action only on confirm", async () => {
  const onConfirm = vi.fn();
  await mount(
    <ConfirmButton onConfirm={onConfirm} buttonLabel="Delete mailbox" {...confirmProps}>
      ×
    </ConfirmButton>,
  );
  const asking = () => (document.body.textContent ?? "").includes("Delete mailbox?");
  assert.equal(asking(), false);

  await click(button("Delete mailbox"));
  assert.equal(asking(), true);
  await click(button("Keep"));
  assert.equal(asking(), false);
  assert.equal(onConfirm.mock.calls.length, 0);

  await click(button("Delete mailbox"));
  await click(button("Delete"));
  assert.equal(onConfirm.mock.calls.length, 1);
  assert.equal(asking(), false);
});

test("a destructive ConfirmDialog marks itself and fills its confirm button", async () => {
  await mount(<ConfirmDialog open onOpenChange={() => {}} onConfirm={() => {}} destructive {...confirmProps} />);
  assert.ok(document.querySelector('[data-slot="confirm-dialog-mark"]'));
  // Merged with the variant's tint rather than appended to it, so the solid color is the only background left.
  assert.match(button("Delete").className, /(^| )bg-destructive( |$)/);
  assert.doesNotMatch(button("Delete").className, /bg-destructive\/15/);
});

test("a ConfirmDialog with confirmText waits for that exact text, and starts empty on every opening", async () => {
  const onConfirm = vi.fn();
  const dialog = (open: boolean) => (
    <ConfirmDialog
      open={open}
      onOpenChange={() => {}}
      onConfirm={onConfirm}
      destructive
      confirmText="acme"
      confirmTextLabel="Type acme to confirm"
      {...confirmProps}
    />
  );
  const { rerender } = await mount(dialog(true));
  const field = () => document.querySelector<HTMLInputElement>('[data-slot="input"]')!;
  const type = async (value: string) =>
    act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field(), value);
      field().dispatchEvent(new Event("input", { bubbles: true }));
    });
  assert.equal(document.activeElement, field());
  assert.equal(button("Delete").disabled, true);

  await type("acm");
  assert.equal(button("Delete").disabled, true);
  await click(button("Delete"));
  assert.equal(onConfirm.mock.calls.length, 0);

  await type("acme");
  assert.equal(button("Delete").disabled, false);
  await click(button("Delete"));
  assert.equal(onConfirm.mock.calls.length, 1);

  await rerender(dialog(false));
  await rerender(dialog(true));
  assert.equal(field().value, "");
  assert.equal(button("Delete").disabled, true);
});

test("Enter in a matching confirmText field confirms once and closes a ConfirmButton's dialog, like a click", async () => {
  const onConfirm = vi.fn();
  await mount(
    <ConfirmButton onConfirm={onConfirm} confirmText="acme" confirmTextLabel="Type acme to confirm" {...confirmProps}>
      Remove
    </ConfirmButton>,
  );
  await click(button("Remove"));
  const field = document.querySelector<HTMLInputElement>('[data-slot="input"]')!;
  const press = async () =>
    act(async () => {
      field.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    });
  await press();
  assert.equal(onConfirm.mock.calls.length, 0);

  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, "acme");
    field.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await press();
  assert.equal(onConfirm.mock.calls.length, 1);
  assert.equal(document.querySelector('[data-slot="input"]') === null, true);
});

test("useOpenCount counts opens, not closes or re-renders", async () => {
  const counts: number[] = [];
  function Probe({ open }: { open: boolean }) {
    counts.push(useOpenCount(open));
    return null;
  }
  const { rerender } = await mount(<Probe open={false} />);
  const last = () => counts.at(-1);
  assert.equal(last(), 0);
  await rerender(<Probe open />);
  assert.equal(last(), 1);
  await rerender(<Probe open />);
  assert.equal(last(), 1);
  await rerender(<Probe open={false} />);
  assert.equal(last(), 1);
  await rerender(<Probe open />);
  assert.equal(last(), 2);

  // A dialog that mounts open has not been opened again: its form is already fresh.
  await mount(<Probe open />);
  assert.equal(last(), 0);
});

test("the search input's clear button empties the box as typing would, and gives way to the hint", async () => {
  const onChange = vi.fn();
  const onClear = vi.fn();
  function Search() {
    const [query, setQuery] = useState("abnormalhq.com");
    return (
      <SearchInput
        aria-label="Search domains"
        clearLabel="Clear"
        hint={<kbd>/</kbd>}
        value={query}
        onChange={(event) => {
          onChange(event.target.value);
          setQuery(event.target.value);
        }}
        onClear={onClear}
      />
    );
  }
  const { container } = await mount(<Search />);
  const input = container.querySelector("input")!;
  assert.equal(input.type, "search");
  assert.equal(container.querySelector("kbd") === null, true);

  await click(button("Clear"));
  assert.deepEqual(onChange.mock.calls[0], [""]);
  assert.equal(onClear.mock.calls.length, 1);
  assert.equal(input.value, "");
  assert.equal(document.activeElement, input);
  // An empty box has nothing to clear: the hint takes the corner.
  assert.equal(container.querySelector("button") === null, true);
  assert.equal(container.querySelector("kbd")?.textContent, "/");
});

test("an uncontrolled search input shows its clear button once it holds text, and not while disabled", async () => {
  const { container, rerender } = await mount(<SearchInput aria-label="Search" clearLabel="Clear" />);
  const input = container.querySelector("input")!;
  assert.equal(container.querySelector("button") === null, true);

  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "ada");
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  assert.ok(button("Clear"));

  await rerender(<SearchInput aria-label="Search" clearLabel="Clear" disabled />);
  assert.equal(container.querySelector("button") === null, true);

  await rerender(<SearchInput aria-label="Search" clearLabel="Clear" />);
  await click(button("Clear"));
  assert.equal(input.value, "");
  assert.equal(container.querySelector("button") === null, true);
});

test("a form reset puts an uncontrolled search input's clear button back in step with its text", async () => {
  const { container } = await mount(
    <form>
      <SearchInput aria-label="Search" clearLabel="Clear" defaultValue="ada" />
    </form>,
  );
  await click(button("Clear"));
  assert.equal(container.querySelector("button") === null, true);

  await act(async () => {
    container.querySelector("form")!.reset();
    await new Promise((resolve) => setTimeout(resolve));
  });
  assert.equal(container.querySelector("input")!.value, "ada");
  assert.ok(button("Clear"));
});

test("the search input attaches the caller's ref once, not on every keystroke", async () => {
  const ref = vi.fn();
  function Search() {
    const [query, setQuery] = useState("");
    return (
      <SearchInput
        ref={ref}
        aria-label="Search"
        clearLabel="Clear"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
    );
  }
  const { container } = await mount(<Search />);
  const input = container.querySelector("input")!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "ada");
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  assert.equal(input.value, "ada");
  assert.deepEqual(
    ref.mock.calls.map(([element]) => element),
    [input],
  );
});

test.each(["plain", "default"] as const)("a %s Table pins cells with the colors of their section", async (variant) => {
  const { container } = await mount(
    <Table variant={variant}>
      <TableHeader>
        <TableRow>
          <TableHead pinned>Balance</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell pinned>12</TableCell>
        </TableRow>
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell pinned>12</TableCell>
        </TableRow>
      </TableFooter>
    </Table>,
  );
  const header = container.querySelector("th")!.classList;
  const body = container.querySelector("tbody td")!.classList;
  const footer = container.querySelector("tfoot td")!.classList;
  assert.ok(header.contains(variant === "plain" ? "bg-table-surface" : "bg-table-header"));
  assert.ok(body.contains("bg-table-surface"));
  assert.ok(footer.contains("[tfoot_&]:bg-table-header"));
  if (variant === "plain") {
    assert.ok(body.contains("in-data-[overflow=end]:before:to-table-surface"));
    assert.ok(footer.contains("in-data-[overflow=end]:[tfoot_&]:before:to-table-header"));
  }
});

test("a compact Table makes its cells closer, and a current row says so to the eye and to a screen reader", async () => {
  await mount(
    <Table variant="plain" density="compact" aria-label="Tickets">
      <TableBody>
        <TableRow current>
          <TableCell>one</TableCell>
        </TableRow>
        <TableRow>
          <TableCell>two</TableCell>
        </TableRow>
      </TableBody>
    </Table>,
  );
  const table = document.querySelector("table")!;
  assert.equal(table.dataset.density, "compact");
  const [current, other] = [...document.querySelectorAll("tr")];
  assert.equal(current!.getAttribute("aria-current"), "true");
  assert.equal(current!.dataset.current, "true");
  assert.match(current!.className, /bg-selected/);
  assert.match(current!.className, /--signal/);
  assert.equal(other!.hasAttribute("aria-current"), false);
  const cell = document.querySelector("td")!;
  assert.match(cell.className, /\bpy-1\.5\b/);
  assert.doesNotMatch(cell.className, /\bpx-4\b/);
});
