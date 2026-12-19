// The browser environment has to come first: see support/dom.ts.
import { click, mountPerTest } from "./support/render.tsx";
import assert from "node:assert/strict";
import { test, vi } from "vitest";
import { act } from "react";
import { toast } from "sonner";
import { CopyButton } from "@/components/ui/copy-button";
import { DateTimePicker } from "@/components/ui/date-time-picker";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { FileButton } from "@/components/ui/file-button";
import { InputGroupButton } from "@/components/ui/input-group";
import { PasswordInput } from "@/components/ui/password-input";
import { Toaster } from "@/components/ui/sonner";
import { Turnstile } from "@/components/ui/turnstile";
import { useTurnstile } from "@/components/ui/use-turnstile";

const { mount, mounted } = mountPerTest();

const one = <T extends Element = HTMLElement>(selector: string, root: ParentNode = document) => {
  const element = root.querySelector<T>(selector);
  assert.ok(element, selector);
  return element;
};
const named = (name: string) => {
  const match = [...document.querySelectorAll<HTMLElement>("button, input")].find(
    (element) => (element.getAttribute("aria-label") ?? element.textContent?.trim()) === name,
  );
  assert.ok(match, `a control named ${name}`);
  return match;
};
/** Typing, the way React hears it: the value set through the element's own setter, then an input event. */
const type = async (input: HTMLInputElement, value: string) => {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
};
const settle = () => act(async () => void (await new Promise((resolve) => setTimeout(resolve))));

const dateTimeProps = {
  locale: "en-GB",
  today: "2026-11-10",
  calendarLabel: "Choose the start",
  previousLabel: "Previous month",
  nextLabel: "Next month",
  timeLabel: "Start time",
};
const dateInput = () => one<HTMLInputElement>('input[data-slot="date-picker-input"]');
const hour = () => one<HTMLInputElement>('input[data-type="hour"]');

test("a DateTimePicker joins the typed day and time into one datetime-local value, and follows a form reset", async () => {
  const onValueChange = vi.fn();
  const { container } = await mount(
    <form>
      <DateTimePicker
        {...dateTimeProps}
        name="start"
        defaultValue="2026-11-18T22:00"
        aria-label="Start date"
        onValueChange={onValueChange}
      />
    </form>,
  );
  const form = one<HTMLFormElement>("form", container);
  assert.equal(new FormData(form).get("start"), "2026-11-18T22:00");
  assert.deepEqual([dateInput().value, hour().value], ["18/11/2026", "22"]);
  assert.equal(one('[role="group"]').getAttribute("aria-label"), "Start time");

  await act(async () => dateInput().focus());
  await type(dateInput(), "20/11/2026");
  await act(async () => dateInput().blur());
  assert.equal(new FormData(form).get("start"), "2026-11-20T22:00");
  await act(async () => void hour().dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true })));
  assert.equal(new FormData(form).get("start"), "2026-11-20T23:00");
  assert.deepEqual(onValueChange.mock.calls.at(-1), ["2026-11-20T23:00"]);

  await act(async () => form.reset());
  await settle();
  await settle();
  assert.equal(new FormData(form).get("start"), "2026-11-18T22:00");
  assert.deepEqual([dateInput().value, hour().value], ["18/11/2026", "22"]);
});

/** Choosing files, the way the browser reports it: the input's files, then a change event. */
const chooseFiles = async (input: HTMLInputElement, files: File[]) => {
  Object.defineProperty(input, "files", { configurable: true, value: files });
  await act(async () => void input.dispatchEvent(new Event("change", { bubbles: true })));
};

test("a FileButton opens its hidden file input and hands back the files chosen", async () => {
  const onFiles = vi.fn();
  await mount(
    <FileButton accept=".csv,text/csv" multiple onFiles={onFiles}>
      Choose CSV
    </FileButton>,
  );
  const input = one<HTMLInputElement>('input[type="file"]');
  assert.equal(input.hidden, true);
  assert.equal(input.tabIndex, -1);
  assert.equal(input.accept, ".csv,text/csv");
  assert.equal(input.multiple, true);
  const opened = vi.spyOn(input, "click").mockImplementation(() => {});
  await click(named("Choose CSV"));
  assert.equal(opened.mock.calls.length, 1);
  assert.equal(named("Choose CSV").getAttribute("type"), "button");

  const file = new File(["a,b"], "people.csv", { type: "text/csv" });
  await chooseFiles(input, [file]);
  assert.deepEqual(onFiles.mock.calls[0], [[file]]);
  // A cancelled chooser hands back nothing, and nothing is reported.
  await chooseFiles(input, []);
  assert.equal(onFiles.mock.calls.length, 1);
});

test("a FileButton with a name submits with its form, and a disabled one opens nothing", async () => {
  const { rerender } = await mount(
    <form>
      <FileButton name="avatar">Upload</FileButton>
    </form>,
  );
  const input = one<HTMLInputElement>('input[type="file"]');
  assert.equal(input.name, "avatar");
  await rerender(
    <form>
      <FileButton name="avatar" disabled>
        Upload
      </FileButton>
    </form>,
  );
  const opened = vi.spyOn(input, "click").mockImplementation(() => {});
  await click(named("Upload"));
  assert.equal(opened.mock.calls.length, 0);
  assert.equal(input.disabled, true);
});

test("a PasswordInput shows and hides what was typed, named by what the button will do", async () => {
  const onVisibleChange = vi.fn();
  const { container } = await mount(
    <form>
      <PasswordInput
        id="password"
        name="password"
        showLabel="Show password"
        hideLabel="Hide password"
        onVisibleChange={onVisibleChange}
        actions={<InputGroupButton>Generate</InputGroupButton>}
      />
    </form>,
  );
  const input = one<HTMLInputElement>("#password");
  assert.equal(input.type, "password");
  await type(input, "hunter2");

  await click(named("Show password"));
  assert.equal(input.type, "text");
  assert.equal(input.value, "hunter2");
  assert.deepEqual(onVisibleChange.mock.calls[0]?.slice(0, 1), [true]);
  assert.equal(named("Hide password").getAttribute("aria-controls"), "password");
  assert.ok(named("Generate"));

  // A reset hides it again, with the value back on its default.
  await act(async () => one<HTMLFormElement>("form", container).reset());
  await settle();
  assert.equal(input.type, "password");
  assert.equal(input.value, "");
});

test("a PasswordInput writes its labels out with toggle=text, and a controlled one waits for its owner", async () => {
  await mount(<PasswordInput aria-label="Password" toggle="text" visible={false} showLabel="Show" hideLabel="Hide" />);
  const toggle = named("Show");
  assert.equal(toggle.hasAttribute("aria-label"), false);
  await click(toggle);
  assert.equal(named("Password").getAttribute("type"), "password");
});

/** A stand-in for window.turnstile: it records each widget and lets the test call its callbacks. */
function fakeTurnstile() {
  const widgets: { container: HTMLElement; options: Record<string, (value?: string) => unknown> }[] = [];
  const api = {
    render: vi.fn((container: HTMLElement, options: Record<string, (value?: string) => unknown>) => {
      widgets.push({ container, options });
      return `widget-${widgets.length}`;
    }),
    reset: vi.fn(),
    remove: vi.fn(),
  };
  Object.defineProperty(window, "turnstile", { configurable: true, value: api });
  return { api, widgets };
}

test("useTurnstile renders the widget once, in the page's theme, and holds a form until its token", async () => {
  const { api, widgets } = fakeTurnstile();
  document.documentElement.dataset.theme = "dark";
  const submitted = vi.fn();
  function Form() {
    const { mount, status, waiting, guard, reset, token } = useTurnstile({
      siteKey: "site-key",
      action: "subscribe",
      language: "zh-cn",
      fieldName: "token",
    });
    return (
      <form
        onSubmit={(event) => {
          guard(event);
          if (event.defaultPrevented) return;
          event.preventDefault();
          submitted(token());
          reset();
        }}
      >
        <div ref={mount} />
        <button type="submit" disabled={waiting}>
          Send
        </button>
        <output>{status}</output>
      </form>
    );
  }
  await mount(<Form />);
  await settle();
  assert.equal(api.render.mock.calls.length, 1);
  const { options } = widgets[0]!;
  assert.equal(options.sitekey, "site-key");
  assert.equal(options.action, "subscribe");
  assert.equal(options.theme, "dark");
  assert.equal(options.language, "zh-cn");
  assert.equal(options.size, "flexible", "the widget fills the form's width like its fields");
  assert.equal(options["response-field-name"], "token");
  assert.equal(one("output").textContent, "pending");

  // A submission before the token, such as a password manager's requestSubmit(), is stopped.
  await act(async () => void one<HTMLFormElement>("form").requestSubmit());
  assert.equal(submitted.mock.calls.length, 0);

  await act(async () => void options.callback!("token-1"));
  assert.equal(one("output").textContent, "ready");
  await act(async () => void one<HTMLFormElement>("form").requestSubmit());
  assert.deepEqual(submitted.mock.calls[0], ["token-1"]);
  // The token is spent: a fresh one is on its way.
  assert.equal(api.reset.mock.calls.length, 1);
  assert.equal(one("output").textContent, "pending");

  await act(async () => void options["error-callback"]!());
  assert.equal(one("output").textContent, "failed");
  assert.equal(named("Send").hasAttribute("disabled"), false, "a failed check leaves the decision to the server");

  await mounted.pop()!.unmount();
  assert.equal(api.remove.mock.calls.length, 1);
  delete document.documentElement.dataset.theme;
  delete (window as { turnstile?: unknown }).turnstile;
});

test("Turnstile fits its mount and only replaces the check across the 300px boundary", async () => {
  const { api, widgets } = fakeTurnstile();
  let width = 246;
  let resize: () => void = () => assert.fail("missing resize observer");
  const disconnect = vi.fn();
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(() => new DOMRect(0, 0, width, 0));
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(notify: () => void) {
        resize = notify;
      }
      observe() {}
      disconnect = disconnect;
    },
  );
  const read = vi.fn();
  function Form({ size }: { size?: "normal" | "compact" | "flexible" }) {
    const { mount, waiting, token } = useTurnstile({ siteKey: "site-key", size });
    return (
      <>
        <div ref={mount} />
        <button disabled={waiting} onClick={() => read(token())} />
      </>
    );
  }
  try {
    const { rerender } = await mount(<Form />);
    await settle();
    assert.equal(widgets[0]!.options.size, "compact");
    await act(async () => void widgets[0]!.options.callback!("first"));
    width = 299;
    await act(async () => resize());
    assert.equal(api.render.mock.calls.length, 1);
    assert.equal(one<HTMLButtonElement>("button").disabled, false);
    width = 300;
    await act(async () => resize());
    assert.deepEqual(api.remove.mock.calls, [["widget-1"]]);
    assert.equal(widgets[1]!.options.size, "flexible");
    assert.equal(one<HTMLButtonElement>("button").disabled, true);
    await act(async () => void widgets[1]!.options.callback!("current"));
    await act(async () => void widgets[0]!.options.callback!("stale"));
    await click(one("button"));
    assert.deepEqual(read.mock.calls, [["current"]]);
    width = 410;
    await act(async () => resize());
    assert.equal(api.render.mock.calls.length, 2);
    width = 250;
    await act(async () => resize());
    assert.equal(widgets[2]!.options.size, "compact");
    await rerender(<Form size="normal" />);
    assert.equal(widgets[3]!.options.size, "normal");
    assert.ok(disconnect.mock.calls.length);
    await rerender(<Form size="flexible" />);
    assert.equal(widgets[4]!.options.size, "flexible");
  } finally {
    vi.unstubAllGlobals();
    delete (window as { turnstile?: unknown }).turnstile;
  }
});

test("useTurnstile forgets a removed widget's token, so the same widget rendered again waits for its own", async () => {
  const { api, widgets } = fakeTurnstile();
  const submitted = vi.fn();
  function Form({ shown, siteKey }: { shown: boolean; siteKey: string | null }) {
    const { mount, status, guard, token } = useTurnstile({ siteKey });
    return (
      <form
        onSubmit={(event) => {
          guard(event);
          if (event.defaultPrevented) return;
          event.preventDefault();
          submitted(token());
        }}
      >
        {shown && <div ref={mount} />}
        <output>{status}</output>
      </form>
    );
  }
  const status = () => one("output").textContent;
  const submit = () => act(async () => void one<HTMLFormElement>("form").requestSubmit());
  const pass = async () => {
    await settle();
    await act(async () => void widgets.at(-1)!.options.callback!("token"));
    assert.equal(status(), "ready");
  };

  const { rerender } = await mount(<Form shown siteKey="site-key" />);
  await pass();
  // The mount element hidden and shown again: a new widget, with no token yet.
  await rerender(<Form shown={false} siteKey="site-key" />);
  await rerender(<Form shown siteKey="site-key" />);
  await settle();
  assert.equal(api.render.mock.calls.length, 2);
  assert.equal(status(), "pending");
  await submit();
  assert.equal(submitted.mock.calls.length, 0, "the guard holds the form while token() is empty");

  await pass();
  // The key turned off and back on.
  await rerender(<Form shown siteKey={null} />);
  assert.equal(status(), "off");
  await rerender(<Form shown siteKey="site-key" />);
  await settle();
  assert.equal(status(), "pending");
  await submit();
  assert.equal(submitted.mock.calls.length, 0);
  delete (window as { turnstile?: unknown }).turnstile;
});

test("Turnstile renders nothing without a site key, and asks for a fresh token when its reset key changes", async () => {
  const { api } = fakeTurnstile();
  const onStatusChange = vi.fn();
  const { container, rerender } = await mount(<Turnstile siteKey={null} />);
  assert.equal(container.innerHTML, "");

  await rerender(<Turnstile siteKey="site-key" resetKey={0} onStatusChange={onStatusChange} />);
  await settle();
  assert.equal(api.render.mock.calls.length, 1);
  assert.ok(one('[data-slot="turnstile"]'));
  await rerender(<Turnstile siteKey="site-key" resetKey={1} onStatusChange={onStatusChange} />);
  assert.equal(api.reset.mock.calls.length, 1);
  assert.deepEqual(onStatusChange.mock.calls.at(-1)?.slice(0, 1), ["pending"]);
  delete (window as { turnstile?: unknown }).turnstile;
});

test("the copy button falls back to a selection copy where there is no clipboard, and keeps its focus", async () => {
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
  let selected = "";
  const execCommand = vi.fn((command: string) => {
    selected = (document.activeElement as HTMLTextAreaElement | null)?.value ?? "";
    return command === "copy";
  });
  Object.defineProperty(document, "execCommand", { configurable: true, value: execCommand });
  await mount(<CopyButton text="10.0.0.2:4341" label="Copy" copiedLabel="Copied" failedLabel="Copy failed" />);
  await click(named("Copy"));
  assert.deepEqual(execCommand.mock.calls[0], ["copy"]);
  assert.equal(selected, "10.0.0.2:4341");
  assert.equal(document.querySelector("textarea") === null, true, "the textarea is gone again");
  assert.equal(document.activeElement, named("Copy"));
  assert.equal(document.querySelector('[role="status"]')?.textContent, "Copied");
  delete (document as { execCommand?: unknown }).execCommand;
});

test("a Toaster given toastOptions keeps its own toast class next to the page's", async () => {
  await mount(<Toaster toastOptions={{ classNames: { toast: "page-toast", title: "page-title" } }} className="mine" />);
  await act(async () => void toast("Draft saved"));
  await settle();
  const item = one("[data-sonner-toast]");
  assert.match(item.className, /\bcn-toast\b/);
  assert.match(item.className, /\bpage-toast\b/);
  assert.match(one("[data-sonner-toaster]").className, /\btoaster\b.*\bmine\b/);
});

test("a Toaster's toasts stay usable over a modal dialog, and a press on one leaves the dialog open", async () => {
  const onOpenChange = vi.fn();
  await mount(
    <>
      <div id="page">
        <Dialog open onOpenChange={onOpenChange}>
          <DialogContent closeLabel="Close">
            <DialogTitle>Edit profile</DialogTitle>
          </DialogContent>
        </Dialog>
      </div>
      <Toaster />
    </>,
  );
  await act(async () => void toast("Could not save the profile", { closeButton: true }));
  await settle();
  const item = one("[data-sonner-toast]");
  assert.equal(item.closest<HTMLElement>('[data-slot="toaster-layer"]')!.getAttribute("popover"), "manual");
  // The dialog made the page beside it inert, but not the toasts.
  assert.ok(document.querySelector("[inert]"));
  assert.equal(item.closest("[inert]"), null);
  await click(item.querySelector("button")!);
  assert.equal(onOpenChange.mock.calls.length, 0);
});

test("the copy button's bubble opens in the top layer, above a modal dialog the button sits in, placed against the button", async () => {
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async () => {} } });
  await mount(
    <Dialog open>
      <DialogContent closeLabel="Close">
        <DialogTitle>Mailbox</DialogTitle>
        <CopyButton text="terko@example.com" label="Copy address" copiedLabel="Copied" failedLabel="Copy failed" />
      </DialogContent>
    </Dialog>,
  );
  await click(named("Copy address"));
  const bubble = one('[data-slot="copy-button-bubble"]');
  assert.equal(bubble.textContent, "Copied");
  // It stays beside the button, inside the dialog, rather than under it at the end of the body.
  assert.ok(bubble.closest('[role="dialog"]'));
  assert.equal(bubble.getAttribute("popover"), "manual");
  if (typeof bubble.showPopover === "function") assert.ok(bubble.matches(":popover-open"));
  // UI SDK places it against the button, above it unless there is no room, so it moves with the button.
  assert.match(bubble.dataset.side ?? "", /^(top|bottom)$/);
});

test("the copy button tells the page how the copy went, with the text or the error", async () => {
  const onCopied = vi.fn();
  const onCopyFailed = vi.fn();
  const failure = new Error("Denied");
  let refuse = false;
  const write = async () => {
    if (refuse) throw failure;
  };
  await mount(
    <CopyButton
      text="hello@example.com"
      label="Copy"
      copiedLabel="Copied"
      failedLabel="Copy failed"
      write={write}
      onCopied={onCopied}
      onCopyFailed={onCopyFailed}
    />,
  );
  await click(named("Copy"));
  assert.deepEqual(onCopied.mock.calls[0], ["hello@example.com"]);
  assert.equal(onCopyFailed.mock.calls.length, 0);
  refuse = true;
  await click(named("Copy"));
  assert.deepEqual(onCopyFailed.mock.calls[0], [failure]);
  assert.equal(onCopied.mock.calls.length, 1);
});

test.each(["throw", "no handle"])(
  "Turnstile initialization failure (%s) releases the form and can retry",
  async (mode) => {
    let late: (value: string) => void = () => assert.fail("missing callback");
    const render = vi.fn((container: HTMLElement, options: { callback: (value: string) => void }) => {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = "cf-turnstile-response";
      container.append(input);
      if (render.mock.calls.length > 1) {
        input.value = "fresh";
        options.callback("fresh");
        return "second";
      }
      late = options.callback;
      if (mode === "throw") throw new Error("widget unavailable");
      return undefined;
    });
    Object.defineProperty(window, "turnstile", { configurable: true, value: { render, remove: vi.fn() } });
    const changed = vi.fn();
    function Form() {
      const { mount, status, waiting, reset } = useTurnstile({ siteKey: "test", onStatusChange: changed });
      return (
        <form>
          <div ref={mount} />
          <output>{status}</output>
          <button type="button" disabled={waiting} onClick={reset}>
            Retry
          </button>
        </form>
      );
    }
    try {
      await mount(<Form />);
      await settle();
      assert.equal(one("output").textContent, "failed");
      assert.equal(named("Retry").hasAttribute("disabled"), false);
      await act(async () => late("stale"));
      assert.equal(changed.mock.calls.at(-1)?.[0], "failed");
      await click(named("Retry"));
      await settle();
      assert.equal(one("output").textContent, "ready");
      assert.equal(render.mock.calls.length, 2);
      assert.deepEqual(new FormData(one<HTMLFormElement>("form")).getAll("cf-turnstile-response"), ["fresh"]);
    } finally {
      await mounted.pop()?.unmount();
      delete (window as { turnstile?: unknown }).turnstile;
    }
  },
);

test("Turnstile reset keeps synchronous callbacks and replaces a broken widget", async () => {
  const { api, widgets } = fakeTurnstile();
  const received = vi.fn();
  function Form() {
    const { mount, status, reset, token } = useTurnstile({ siteKey: "test" });
    return (
      <>
        <div ref={mount} />
        <output>{status}</output>
        <button onClick={reset}>Reset</button>
        <button onClick={() => received(token())}>Check token</button>
      </>
    );
  }
  try {
    await mount(<Form />);
    await settle();
    const { options, container } = widgets[0]!;
    api.reset.mockImplementationOnce(() => options.callback!("fresh"));
    await click(named("Reset"));
    assert.equal(one("output").textContent, "ready");
    await click(named("Check token"));
    assert.equal(received.mock.calls[0]?.[0], "fresh");
    api.reset.mockImplementationOnce(() => options["error-callback"]!());
    await click(named("Reset"));
    assert.equal(one("output").textContent, "failed");

    container.append(document.createElement("input"));
    api.reset.mockImplementationOnce(() => {
      throw new Error("reset failed");
    });
    api.remove.mockImplementationOnce(() => {
      throw new Error("remove failed");
    });
    await click(named("Reset"));
    await settle();
    assert.equal(widgets.length, 2);
    assert.equal(container.childElementCount, 0);
    await act(async () => {
      options.callback!("stale");
    });
    assert.equal(one("output").textContent, "pending");
    await act(async () => {
      widgets[1]!.options.callback!("fresh");
    });
    assert.equal(one("output").textContent, "ready");
  } finally {
    await mounted.pop()?.unmount();
    delete (window as { turnstile?: unknown }).turnstile;
  }
});
