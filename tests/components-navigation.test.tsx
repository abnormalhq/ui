// The browser environment has to come first: see support/dom.ts.
import { click, hover, render, unhover } from "./support/render.tsx";
import assert from "node:assert/strict";
import { afterEach, test, vi } from "vitest";
import { act, useRef, useState } from "react";
import { LanguagePicker } from "@/components/ui/language-picker";
import { NavTab, NavTabs } from "@/components/ui/nav-tabs";
import { ResizeHandle } from "@/components/ui/resize-handle";
import { PageHeaderActions } from "@/components/ui/page-header";
import { ScrollArea, ScrollFade } from "@/components/ui/scroll-area";
import {
  Sidebar,
  SidebarFooter,
  SidebarItem,
  SidebarNav,
  SidebarProvider,
  SidebarToggle,
} from "@/components/ui/sidebar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ThemePicker } from "@/components/ui/theme-picker";
import { Toc, TocLink, TocList } from "@/components/ui/toc";
import { Toolbar, ToolbarButton, ToolbarGroup, ToolbarSeparator } from "@/components/ui/toolbar";
import { scrollIntoRow } from "@/components/ui/use-scroll-fade";
import { useListNavigation } from "@/components/ui/use-list-navigation";
import { useSidebar } from "@/components/ui/use-sidebar";
import { SidePane, SidePaneContent, SidePaneHeader, SidePaneTitle, SidePaneToggle } from "@/components/ui/side-pane";
import FacetListDemo from "~/demos/facet-list";

const mounted: { unmount: () => Promise<void> }[] = [];
const mount = async (ui: React.ReactNode) => {
  const view = await render(ui);
  mounted.push(view);
  return view;
};
afterEach(async () => {
  for (const view of mounted.splice(0)) await view.unmount();
  vi.restoreAllMocks();
});

/**
 * Answers CSS.supports for the rest of a test. happy-dom hands out a new CSS object on every read of the global, so
 * the method is replaced on their prototype; afterEach restores it.
 */
const cssSupports = (answer: (property: string, value?: string) => boolean) =>
  vi.spyOn(Object.getPrototypeOf(CSS) as { supports: typeof CSS.supports }, "supports").mockImplementation(answer);
/** The script's fade, as in a browser without scroll-driven animations; the theme draws it where they exist. */
const scriptedFade = () => cssSupports(() => false);

/** A key, the way a keyboard sends it, then a tick for what it set off to settle. */
const press = async (element: Element, key: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
  await act(async () => {
    element.dispatchEvent(event);
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  return event.defaultPrevented;
};
const tick = (ms = 0) => act(async () => void (await new Promise((resolve) => setTimeout(resolve, ms))));
const named = (name: string) => {
  const match = [...document.querySelectorAll<HTMLElement>("button, a")].find(
    (element) => (element.getAttribute("aria-label") ?? element.textContent?.trim()) === name,
  );
  assert.ok(match, `a control named ${name}`);
  return match;
};

const sidebar = (props: React.ComponentProps<typeof Sidebar> = {}) => (
  <Sidebar {...props}>
    <SidebarNav label="Main">
      <SidebarItem icon={<svg />} label="Inbox" count={12} countLabel="12 unread" attention current />
      <SidebarItem icon={<svg />} label="Archive" count={40} />
      <SidebarItem icon={<svg />} label="Members" dot render={<a href="/members" />} />
    </SidebarNav>
    <SidebarFooter>
      <SidebarToggle expandLabel="Expand sidebar" collapseLabel="Collapse sidebar" />
    </SidebarFooter>
  </Sidebar>
);
const column = () => document.querySelector<HTMLElement>('[data-slot="sidebar"]')!;
const label = (name: string) =>
  [...document.querySelectorAll('[data-slot="sidebar-item-label"]')].find((element) => element.textContent === name)!;

test("a Sidebar is a column with a named nav of rows, the current one marked, and its counts read as given", async () => {
  await mount(sidebar());
  assert.equal(column().tagName, "ASIDE");
  assert.equal(column().dataset.collapsed, undefined);
  assert.equal(document.querySelector("nav")?.getAttribute("aria-label"), "Main");

  const inbox = label("Inbox").closest("button")!;
  assert.equal(inbox.getAttribute("aria-current"), "page");
  assert.equal(inbox.getAttribute("type"), "button");
  // The number is shown, and read as "12 unread" instead.
  const count = inbox.querySelector('[data-slot="sidebar-item-count"]')!;
  assert.equal(count.textContent, "12");
  assert.equal(count.getAttribute("aria-hidden"), "true");
  assert.equal(inbox.querySelector(".sr-only")?.textContent, "12 unread");
  // A count without a label is read as shown.
  assert.equal(
    label("Archive").closest("button")!.querySelector('[data-slot="sidebar-item-count"]')!.hasAttribute("aria-hidden"),
    false,
  );
  // render puts the row on the link given.
  const members = label("Members").closest("a")!;
  assert.equal(members.getAttribute("href"), "/members");
  assert.equal(members.hasAttribute("type"), false);
  assert.ok(members.querySelector('[data-slot="sidebar-item-dot"]'));
});

test("a Sidebar row keeps what the project adds after its count and dot", async () => {
  await mount(
    <Sidebar>
      <SidebarNav label="Main">
        <SidebarItem icon={<svg />} label="Drafts" dot>
          <span data-testid="extra" className="sr-only">
            Unsaved
          </span>
        </SidebarItem>
      </SidebarNav>
    </Sidebar>,
  );
  const row = label("Drafts").closest("button")!;
  const extra = row.querySelector('[data-testid="extra"]')!;
  assert.equal(extra.textContent, "Unsaved");
  // It comes last, after the dot.
  assert.equal(row.lastElementChild, extra);
  assert.ok(row.querySelector('[data-slot="sidebar-item-dot"]'));
});

test("the Sidebar toggle collapses it to a rail, keeps every row's name, and writes the cookie it is given", async () => {
  const onCollapsedChange = vi.fn();
  document.cookie = "sidebar=; max-age=0; path=/";
  await mount(sidebar({ cookieName: "sidebar", onCollapsedChange }));
  // Nothing is written before a change: the server already rendered the state it read.
  assert.doesNotMatch(document.cookie, /sidebar=/);

  await click(named("Collapse sidebar"));
  assert.equal(column().dataset.collapsed, "");
  assert.deepEqual(onCollapsedChange.mock.calls[0]?.slice(0, 1), [true]);
  assert.match(document.cookie, /sidebar=collapsed/);
  // The name moves out of sight but stays in the row's name, and the count's reading with it.
  assert.equal(label("Inbox").className, "sr-only");
  const inbox = label("Inbox").closest("button")!;
  assert.match(inbox.textContent ?? "", /Inbox/);
  assert.match(inbox.textContent ?? "", /12 unread/);
  // The count asked for attention, so the rail shows a dot.
  assert.ok(inbox.querySelector('[data-slot="sidebar-item-dot"]'));

  await click(named("Expand sidebar"));
  assert.equal(column().dataset.collapsed, undefined);
  assert.match(document.cookie, /sidebar=expanded/);
});

test("the Sidebar moves its own width as it folds, while the page beside it keeps its width until the motion ends", async () => {
  // A 1440px row: the column is 248px open and 64px on the rail, and the page beside it takes the rest.
  const open = () => !document.querySelector('[data-slot="sidebar"]')!.hasAttribute("data-collapsed");
  const width = (element: Element) =>
    element.matches('[data-slot="sidebar"]')
      ? open()
        ? 248
        : 64
      : element.id === "page"
        ? 1440 - (open() ? 248 : 64)
        : 0;
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    return DOMRect.fromRect({ width: width(this), height: 600 });
  });
  type Motion = EventTarget & { keyframes: Keyframe[]; playState: string; cancel: () => void };
  const motions: Motion[] = [];
  const animate = function (this: Element, keyframes: Keyframe[]) {
    const motion: Motion = Object.assign(new EventTarget(), {
      keyframes,
      playState: "running",
      cancel: () => void (motion.playState = "idle"),
    });
    if (this.matches('[data-slot="sidebar"]')) motions.push(motion);
    return motion as unknown as Animation;
  };
  const original = Object.getOwnPropertyDescriptor(Element.prototype, "animate");
  Object.defineProperty(Element.prototype, "animate", { value: animate, configurable: true, writable: true });
  try {
    await mount(
      <div style={{ overflowX: "auto" }}>
        <Sidebar>
          <SidebarFooter>
            <SidebarToggle expandLabel="Expand sidebar" collapseLabel="Collapse sidebar" />
          </SidebarFooter>
        </Sidebar>
        <main id="page" style={{ flex: "1 1 auto" }} />
      </div>,
    );
    const page = document.getElementById("page")!;
    // The first render does not move.
    assert.equal(motions.length, 0);

    await click(named("Collapse sidebar"));
    assert.deepEqual(
      motions.map((motion) => motion.keyframes.map((frame) => frame.width)),
      [["248px", "64px"]],
    );
    // While it moves the page keeps the width it had, and its far edge is clipped.
    assert.equal(page.style.getPropertyValue("flex"), "0 0 1192px");
    assert.equal(page.parentElement!.style.getPropertyValue("overflow-x"), "clip");
    motions[0]!.dispatchEvent(new Event("finish"));
    // What the page set inline itself comes back as it was.
    assert.equal(page.style.getPropertyValue("flex"), "1 1 auto");
    assert.equal(page.style.getPropertyValue("will-change"), "");
    assert.equal(page.parentElement!.style.getPropertyValue("overflow-x"), "auto");

    // Opened again before a motion ends: the running one stops and the page is let go before the next one holds it.
    await click(named("Expand sidebar"));
    assert.deepEqual(
      motions[1]!.keyframes.map((frame) => frame.width),
      ["64px", "248px"],
    );
    assert.equal(page.style.getPropertyValue("flex"), "0 0 1376px");
    await click(named("Collapse sidebar"));
    assert.equal(motions[1]!.playState, "idle");
    assert.equal(motions.length, 3);
  } finally {
    if (original) Object.defineProperty(Element.prototype, "animate", original);
    else delete (Element.prototype as { animate?: unknown }).animate;
  }
});

test("rows hovered while the Sidebar is expanded do not open their tooltips on the rail", async () => {
  const pointer = async (element: Element, type: "pointermove" | "pointerout") => {
    await (type === "pointermove" ? hover(element) : unhover(element));
    await tick(350);
  };
  const tooltips = () =>
    [...document.querySelectorAll('[data-slot="tooltip-content"]:not([hidden])')].map((tooltip) => tooltip.textContent);
  await mount(sidebar({ shortcut: "b" }));
  for (const name of ["Inbox", "Archive"]) {
    const row = label(name).closest("button")!;
    await pointer(row, "pointermove");
    await pointer(row, "pointerout");
  }
  assert.deepEqual(tooltips(), []);

  await click(named("Collapse sidebar"));
  await tick(350);
  assert.deepEqual(tooltips(), []);
  // On the rail a hovered row still names itself.
  await pointer(label("Archive").closest("button")!, "pointermove");
  assert.deepEqual(tooltips(), ["Archive40"]);

  // Expanding under an open tooltip forgets it, so collapsing again does not bring it back.
  await press(document.body, "b", { metaKey: true });
  await tick(350);
  assert.deepEqual(tooltips(), []);
  await press(document.body, "b", { metaKey: true });
  await tick(350);
  assert.deepEqual(tooltips(), []);
});

test("a row's hint shows alone in the expanded row's tooltip, and after the name on the rail", async () => {
  const pointer = async (element: Element, type: "pointermove" | "pointerout") => {
    await (type === "pointermove" ? hover(element) : unhover(element));
    await tick(350);
  };
  const tooltips = () =>
    [...document.querySelectorAll('[data-slot="tooltip-content"]:not([hidden])')].map((tooltip) => tooltip.textContent);
  await mount(
    <Sidebar shortcut="b">
      <SidebarNav label="Main">
        <SidebarItem icon={<svg />} label="Inbox" count={12} hint={<kbd>⌘1</kbd>} aria-keyshortcuts="Meta+1" />
        <SidebarItem icon={<svg />} label="Archive" />
      </SidebarNav>
      <SidebarFooter>
        <SidebarToggle expandLabel="Expand sidebar" collapseLabel="Collapse sidebar" />
      </SidebarFooter>
    </Sidebar>,
  );
  const inbox = label("Inbox").closest("button")!;
  assert.equal(inbox.getAttribute("aria-keyshortcuts"), "Meta+1");
  await pointer(inbox, "pointermove");
  assert.deepEqual(tooltips(), ["⌘1"]);
  // Folding under the open hint forgets it, so the rail does not show it until the row is hovered again.
  await press(document.body, "b", { metaKey: true });
  await tick(350);
  assert.deepEqual(tooltips(), []);
  await press(document.body, "b", { metaKey: true });
  await tick(350);
  assert.deepEqual(tooltips(), []);
  await pointer(inbox, "pointerout");
  // A row without a hint still has no tooltip while its name shows.
  await pointer(label("Archive").closest("button")!, "pointermove");
  assert.deepEqual(tooltips(), []);
  await pointer(label("Archive").closest("button")!, "pointerout");

  await click(named("Collapse sidebar"));
  await tick(350);
  assert.deepEqual(tooltips(), []);
  await pointer(label("Inbox").closest("button")!, "pointermove");
  assert.deepEqual(tooltips(), ["Inbox12⌘1"]);
});

test("the Sidebar shortcut toggles it from the page, but not while typing in a field", async () => {
  await mount(
    <>
      {sidebar({ shortcut: "b" })}
      <input aria-label="Subject" />
    </>,
  );
  assert.equal(named("Collapse sidebar").getAttribute("aria-keyshortcuts"), "Meta+B Control+B");
  assert.equal(await press(document.body, "b", { metaKey: true }), true);
  assert.equal(column().dataset.collapsed, "");
  await press(document.body, "B", { ctrlKey: true });
  assert.equal(column().dataset.collapsed, undefined);
  // Bold in an editor, not the sidebar.
  assert.equal(await press(document.querySelector("input")!, "b", { metaKey: true }), false);
  assert.equal(column().dataset.collapsed, undefined);
  await press(document.body, "b");
  assert.equal(column().dataset.collapsed, undefined);
});

test("a controlled Sidebar waits for its owner, and a SidebarProvider shares its state with rows outside", async () => {
  const onCollapsedChange = vi.fn();
  await mount(sidebar({ collapsed: false, onCollapsedChange }));
  await click(named("Collapse sidebar"));
  assert.deepEqual(onCollapsedChange.mock.calls[0]?.slice(0, 1), [true]);
  assert.equal(column().dataset.collapsed, undefined);
  await mounted.pop()!.unmount();

  function State() {
    const { collapsed } = useSidebar();
    return <output>{collapsed ? "rail" : "rows"}</output>;
  }
  await mount(
    <SidebarProvider defaultCollapsed>
      <State />
      {sidebar()}
    </SidebarProvider>,
  );
  assert.equal(column().dataset.collapsed, "");
  assert.equal(document.querySelector("output")?.textContent, "rail");
  await click(named("Expand sidebar"));
  assert.equal(document.querySelector("output")?.textContent, "rows");
  await mounted.pop()!.unmount();

  // Outside any sidebar a row reads as expanded.
  await mount(<State />);
  assert.equal(document.querySelector("output")?.textContent, "rows");
});

test("NavTabs are a named landmark of links, the current one marked with aria-current", async () => {
  await mount(
    <NavTabs label="Settings sections" variant="pill">
      <NavTab href="/settings">General</NavTab>
      <NavTab href="/settings/domains" current>
        Domains
      </NavTab>
      <NavTab href="#audit" current="location">
        Audit
      </NavTab>
    </NavTabs>,
  );
  const nav = document.querySelector("nav")!;
  assert.equal(nav.getAttribute("aria-label"), "Settings sections");
  assert.equal(nav.dataset.variant, "pill");
  assert.equal(nav.querySelectorAll("li > a").length, 3);
  assert.equal(named("General").hasAttribute("aria-current"), false);
  assert.equal(named("Domains").getAttribute("aria-current"), "page");
  assert.equal(named("Audit").getAttribute("aria-current"), "location");
  // The outline is drawn inside the tab: on the current pill it takes the pill's text color, not the indigo focus.
  assert.match(named("Domains").className, /aria-\[current\]:focus-visible:outline-primary-foreground/);
});

test("NavTabs bring the current tab into view when it changes, and only when it is out of view", async () => {
  const tabs = (current: string) => (
    <NavTabs label="Period" variant="segmented">
      {["7d", "30d", "90d"].map((range) => (
        <NavTab key={range} href={`?range=${range}`} current={range === current}>
          {range}
        </NavTab>
      ))}
    </NavTabs>
  );
  const { rerender } = await mount(tabs("7d"));
  const list = document.querySelector<HTMLElement>('[data-slot="nav-tabs-list"]')!;
  const scrollTo = vi.fn();
  Object.assign(list, { scrollTo });
  Object.defineProperty(list, "clientWidth", { configurable: true, value: 100 });
  const rect = (left: number, width: number) => () => ({ left, width, right: left + width }) as DOMRect;
  list.getBoundingClientRect = rect(0, 100);
  named("90d").getBoundingClientRect = rect(180, 40);

  await rerender(tabs("90d"));
  await tick();
  assert.deepEqual(scrollTo.mock.calls[0], [{ left: 150, behavior: "smooth" }]);

  // A tab in view stays where it is.
  const row = document.createElement("div");
  const item = document.createElement("a");
  Object.defineProperty(row, "clientWidth", { value: 100 });
  row.getBoundingClientRect = rect(0, 100);
  item.getBoundingClientRect = rect(20, 40);
  const still = vi.fn();
  Object.assign(row, { scrollTo: still });
  scrollIntoRow(row, item);
  assert.equal(still.mock.calls.length, 0);
});

test("a Toolbar is one named tab stop, with arrow keys, Home and End reaching a disabled control too", async () => {
  await mount(
    <Toolbar label="Formatting">
      <ToolbarButton aria-label="Image" />
      <ToolbarSeparator />
      <ToolbarGroup aria-label="Text style">
        <ToolbarButton aria-label="Bold" pressed />
        <ToolbarButton aria-label="Italic" pressed={false} disabled />
        <ToolbarButton aria-label="Underline" pressed={false} />
      </ToolbarGroup>
      <ToolbarButton aria-label="Link" />
    </Toolbar>,
  );
  const toolbar = document.querySelector('[role="toolbar"]')!;
  assert.equal(toolbar.getAttribute("aria-label"), "Formatting");
  assert.equal(document.querySelector('[role="separator"]')?.getAttribute("aria-orientation"), "vertical");
  assert.equal(named("Bold").getAttribute("aria-pressed"), "true");
  assert.equal(named("Underline").getAttribute("aria-pressed"), "false");
  assert.equal(named("Image").hasAttribute("aria-pressed"), false);

  const focused = () => document.activeElement?.getAttribute("aria-label");
  await act(async () => named("Image").focus());
  await press(named("Image"), "ArrowRight");
  assert.equal(focused(), "Bold");
  // A disabled control stays reachable, so its tooltip can say why, and is marked so it cannot be used.
  await press(named("Bold"), "ArrowRight");
  assert.equal(focused(), "Italic");
  assert.equal(named("Italic").getAttribute("aria-disabled"), "true");
  await press(named("Italic"), "ArrowRight");
  assert.equal(focused(), "Underline");
  await press(named("Underline"), "End");
  assert.equal(focused(), "Link");
  await press(named("Link"), "ArrowRight");
  assert.equal(focused(), "Image", "wraps to the first");
  await press(named("Image"), "Home");
  assert.equal(focused(), "Image");
  // Roving tabindex: only the control last focused is in the tab order.
  const stops = [...toolbar.querySelectorAll("button")].filter((button) => button.getAttribute("tabindex") === "0");
  assert.equal(stops.length, 1);
});

test("a ResizeHandle is a named separator that the arrows, Home and End resize within its limits", async () => {
  const onValueChange = vi.fn();
  const onValueCommit = vi.fn();
  const onReset = vi.fn();
  const { rerender } = await mount(
    <ResizeHandle
      label="Resize the list"
      value={300}
      min={200}
      max={360}
      onValueChange={onValueChange}
      onValueCommit={onValueCommit}
      onReset={onReset}
    />,
  );
  const handle = document.querySelector<HTMLElement>('[role="separator"]')!;
  assert.equal(handle.getAttribute("aria-label"), "Resize the list");
  assert.equal(handle.getAttribute("aria-orientation"), "vertical");
  assert.equal(handle.getAttribute("aria-valuenow"), "300");
  assert.equal(handle.getAttribute("aria-valuemin"), "200");
  assert.equal(handle.getAttribute("aria-valuemax"), "360");
  assert.equal(handle.tabIndex, 0);

  assert.equal(await press(handle, "ArrowRight"), true);
  assert.deepEqual(onValueChange.mock.calls.at(-1)?.slice(0, 1), [316]);
  assert.deepEqual(onValueCommit.mock.calls.at(-1)?.slice(0, 1), [316]);
  await press(handle, "ArrowLeft");
  assert.deepEqual(onValueChange.mock.calls.at(-1)?.slice(0, 1), [284]);
  await press(handle, "Home");
  assert.deepEqual(onValueChange.mock.calls.at(-1)?.slice(0, 1), [200]);
  await press(handle, "End");
  assert.deepEqual(onValueChange.mock.calls.at(-1)?.slice(0, 1), [360]);
  // Up and down belong to a horizontal handle.
  assert.equal(await press(handle, "ArrowDown"), false);

  await act(async () => void handle.dispatchEvent(new MouseEvent("dblclick", { bubbles: true })));
  assert.equal(onReset.mock.calls.length, 1);

  // A handle on the far side of its pane, and a height the layout decides, measured when the key comes.
  await rerender(
    <ResizeHandle
      label="Resize the body"
      orientation="horizontal"
      reverse
      value={null}
      min={120}
      measure={() => 240}
      step={24}
      onValueChange={onValueChange}
    />,
  );
  // Measured for assistive technology, in the next frame, while the layout decides the size.
  await act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
  assert.equal(handle.getAttribute("aria-valuenow"), "240");
  assert.equal(handle.hasAttribute("aria-valuemax"), false);
  // The layout changes the size behind the same callback: the next render measures again.
  const sized = { height: 240 };
  const measureSized = () => sized.height;
  const sizedHandle = () => (
    <ResizeHandle
      label="Resize the body"
      orientation="horizontal"
      reverse
      value={null}
      min={120}
      measure={measureSized}
      step={24}
      onValueChange={onValueChange}
    />
  );
  await rerender(sizedHandle());
  await act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
  sized.height = 320;
  await rerender(sizedHandle());
  await act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
  assert.equal(handle.getAttribute("aria-valuenow"), "320");
  // A resize of the element the handle sits in, which renders nothing, is measured too.
  const observed: { callback?: () => void; target?: Element } = {};
  const original = globalThis.ResizeObserver;
  globalThis.ResizeObserver = class {
    constructor(callback: () => void) {
      observed.callback = callback;
    }
    observe(target: Element) {
      observed.target = target;
    }
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  try {
    // Wrapped, the handle mounts afresh and observes its new container.
    await rerender(<div data-testid="container">{sizedHandle()}</div>);
    const wrapped = document.querySelector<HTMLElement>('[role="separator"]')!;
    assert.ok(observed.target === document.querySelector('[data-testid="container"]'));
    sized.height = 280;
    await act(async () => observed.callback?.());
    assert.equal(wrapped.getAttribute("aria-valuenow"), "280");
  } finally {
    globalThis.ResizeObserver = original;
  }
  sized.height = 240;
  const current = document.querySelector<HTMLElement>('[role="separator"]')!;
  await press(current, "ArrowDown");
  assert.deepEqual(onValueChange.mock.calls.at(-1)?.slice(0, 1), [216]);
  // No limit, so End has nowhere to go.
  assert.equal(await press(current, "End"), false);
});

test("a ResizeHandle follows a drag from where it started, and commits once at the end", async () => {
  function Pane() {
    const [width, setWidth] = useState<number | null>(null);
    return (
      <ResizeHandle
        label="Resize"
        value={width}
        min={100}
        max={() => 400}
        measure={() => 250}
        onValueChange={setWidth}
        onValueCommit={commit}
        onDraggingChange={dragging}
      />
    );
  }
  const commit = vi.fn();
  const dragging = vi.fn();
  await mount(<Pane />);
  const handle = document.querySelector<HTMLElement>('[role="separator"]')!;
  const pointer = (type: string, clientX: number) =>
    act(async () => {
      handle.dispatchEvent(
        new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, pointerId: 1, clientX }),
      );
    });
  await pointer("pointerdown", 500);
  assert.equal(handle.dataset.dragging, "");
  assert.deepEqual(dragging.mock.calls[0], [true]);
  await pointer("pointermove", 530);
  assert.equal(handle.getAttribute("aria-valuenow"), "280");
  await pointer("pointermove", 900);
  assert.equal(handle.getAttribute("aria-valuenow"), "400", "stops at max");
  assert.equal(commit.mock.calls.length, 0);
  await pointer("pointerup", 900);
  assert.equal(handle.hasAttribute("data-dragging"), false);
  assert.deepEqual(
    commit.mock.calls.map(([value]) => value),
    [400],
  );
  assert.deepEqual(dragging.mock.calls.at(-1), [false]);
});

test("a Toc marks the section being read with aria-current=location as the page scrolls", async () => {
  const onCurrentChange = vi.fn();
  const tops: Record<string, number> = { setup: 500, records: 900, verify: 1400 };
  const page = document.documentElement;
  Object.defineProperty(page, "scrollHeight", { configurable: true, value: 5000 });
  await mount(
    <>
      <Toc label="On this page" onCurrentChange={onCurrentChange}>
        <TocList>
          <TocLink href="#setup">Set up</TocLink>
          <TocLink href="#records" level={2}>
            Records
          </TocLink>
          <TocLink href="#verify">Verify</TocLink>
        </TocList>
      </Toc>
      {Object.keys(tops).map((id) => (
        <h2
          key={id}
          id={id}
          ref={(node) => void (node && (node.getBoundingClientRect = () => ({ top: tops[id] }) as DOMRect))}
        />
      ))}
    </>,
  );
  const nav = document.querySelector("nav")!;
  assert.equal(nav.getAttribute("aria-label"), "On this page");
  const current = () => document.querySelector('a[aria-current="location"]')?.textContent ?? null;
  // Before the first heading, nothing is current.
  assert.equal(current(), null);

  tops.setup = -200;
  tops.records = 20;
  await act(async () => void window.dispatchEvent(new Event("scroll")));
  await tick(30);
  assert.equal(current(), "Records");
  assert.deepEqual(onCurrentChange.mock.calls.at(-1)?.slice(0, 1), ["records"]);

  // At the very bottom the last section is current, even though its heading never reached the top.
  Object.defineProperty(page, "scrollHeight", { configurable: true, value: 700 });
  await act(async () => void window.dispatchEvent(new Event("scroll")));
  await tick(30);
  assert.equal(current(), "Verify");
  delete (page as { scrollHeight?: number }).scrollHeight;
});

test("a LanguagePicker opens the languages with the current one checked, each in its own language", async () => {
  const onValueChange = vi.fn();
  await mount(
    <LanguagePicker
      label="Language: English"
      value="en"
      onValueChange={onValueChange}
      showValue
      options={[
        { value: "auto", label: "Follow the browser" },
        { value: "en", label: "English", lang: "en" },
        { value: "zh", label: "中文", lang: "zh-CN" },
      ]}
    />,
  );
  const trigger = named("Language: English");
  assert.equal(trigger.querySelector("span[lang]")?.textContent, "English");
  // Enter reaches a button as a click.
  await click(trigger);
  const items = [...document.querySelectorAll<HTMLElement>('[role="menuitemradio"]')];
  assert.deepEqual(
    items.map((item) => [item.textContent, item.getAttribute("lang"), item.getAttribute("aria-checked")]),
    [
      ["Follow the browser", null, "false"],
      ["English", "en", "true"],
      ["中文", "zh-CN", "false"],
    ],
  );
  await click(items[2]!);
  assert.deepEqual(onValueChange.mock.calls[0]?.slice(0, 1), ["zh"]);
});

test("a LanguagePicker with a page per language offers links with hreflang, the current one marked", async () => {
  await mount(
    <LanguagePicker
      label="Language"
      value="zh"
      options={[
        { value: "en", label: "English", lang: "en", href: "/en/docs" },
        { value: "zh", label: "中文", lang: "zh-CN", href: "/docs" },
      ]}
    />,
  );
  await click(named("Language"));
  const links = [...document.querySelectorAll<HTMLAnchorElement>('a[role="menuitem"]')];
  assert.deepEqual(
    links.map((link) => [link.getAttribute("href"), link.hreflang, link.lang, link.getAttribute("aria-current")]),
    [
      ["/en/docs", "en", "en", null],
      ["/docs", "zh-CN", "zh-CN", "true"],
    ],
  );
});

test("a ThemePicker shows the painted theme's icon until the preference is known, and can carry a tooltip", async () => {
  const labels = { system: "System", light: "Light", dark: "Dark" };
  const { rerender } = await mount(
    <ThemePicker value={undefined} onValueChange={() => {}} labels={labels} label="Theme" tooltip="Theme" />,
  );
  const button = named("Theme");
  // Both are drawn, and the stylesheet shows the one for the theme on screen.
  assert.ok(button.querySelector('[data-slot="theme-picker-light"].dark\\:hidden'));
  assert.ok(button.querySelector('[data-slot="theme-picker-dark"].dark\\:block'));
  // The menu trigger keeps its own data-slot; the tooltip around it does not replace it.
  assert.equal(button.getAttribute("data-slot"), "menu-trigger");

  await rerender(<ThemePicker value="system" onValueChange={() => {}} labels={labels} label="Theme" />);
  assert.equal(named("Theme").querySelectorAll("svg").length, 1);
  assert.ok(named("Theme").querySelector(".lucide-monitor"));
});

test("a ThemePicker's or LanguagePicker's default hint, its own name, is not read again as a description", async () => {
  const hoverFor = async (element: Element) => {
    await hover(element);
    await act(async () => new Promise((resolve) => setTimeout(resolve, 350)));
  };
  const labels = { system: "System", light: "Light", dark: "Dark" };
  await mount(
    <>
      <ThemePicker value="system" onValueChange={() => {}} labels={labels} label="Theme" />
      <ThemePicker value="system" onValueChange={() => {}} labels={labels} label="Colors" tooltip="Colors (T)" />
      <LanguagePicker
        value="en"
        options={[
          { value: "en", label: "English" },
          { value: "zh", label: "中文" },
        ]}
        onValueChange={() => {}}
        label="Language"
      />
    </>,
  );
  for (const name of ["Theme", "Language"]) {
    await hoverFor(named(name));
    assert.equal(
      document.querySelector('[data-slot="tooltip-content"]:not([hidden])')?.textContent?.includes(name),
      true,
    );
    assert.equal(named(name).hasAttribute("aria-describedby"), false);
  }
  await hoverFor(named("Colors"));
  assert.ok(named("Colors").getAttribute("aria-describedby"));
});

test("Tabs with the pill look keep the tab keyboard and mark the current tab", async () => {
  await mount(
    <Tabs defaultValue="profile">
      <TabsList variant="pill" aria-label="Mailbox settings">
        <TabsTrigger value="profile">Profile</TabsTrigger>
        <TabsTrigger value="storage">Storage</TabsTrigger>
      </TabsList>
    </Tabs>,
  );
  const list = document.querySelector<HTMLElement>('[role="tablist"]')!;
  assert.equal(list.dataset.variant, "pill");
  assert.match(list.className, /gap-2/);
  assert.doesNotMatch(list.className, /border-b/);
  const [profile, storage] = [...list.querySelectorAll<HTMLElement>('[role="tab"]')];
  assert.match(profile!.className, /data-selected:bg-primary/);
  // The outline is drawn inside the tab: on the active pill it takes the pill's text color, not the indigo focus.
  assert.match(profile!.className, /data-selected:focus-visible:outline-primary-foreground/);
  await act(async () => profile!.focus());
  await press(profile!, "ArrowRight");
  assert.equal(storage!.getAttribute("aria-selected"), "true");
});

test("a ScrollArea strip turns a vertical wheel sideways until an end, and fades the edges with more content", async () => {
  scriptedFade();
  await mount(
    <ScrollArea aria-label="Filters" strip fade>
      <div className="flex">filters</div>
    </ScrollArea>,
  );
  const viewport = document.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]')!;
  assert.equal(document.querySelector('[data-slot="scroll-area"]')?.hasAttribute("data-strip"), true);
  assert.equal(document.querySelectorAll('[data-slot="scroll-area-scrollbar"]').length <= 1, true);
  Object.defineProperty(viewport, "scrollWidth", { configurable: true, value: 300 });
  Object.defineProperty(viewport, "clientWidth", { configurable: true, value: 100 });
  const wheel = (deltaY: number, deltaX = 0) => {
    const event = new WheelEvent("wheel", { deltaY, deltaX, bubbles: true, cancelable: true });
    viewport.dispatchEvent(event);
    return event.defaultPrevented;
  };
  assert.equal(wheel(40), true);
  assert.equal(viewport.scrollLeft, 40);
  // A trackpad's own sideways scroll, and the wheel past the start, are left to the browser.
  assert.equal(wheel(5, 30), false);
  viewport.scrollLeft = 0;
  assert.equal(wheel(-40), false);

  viewport.scrollLeft = 50;
  await act(async () => void viewport.dispatchEvent(new Event("scroll")));
  await tick(30);
  assert.match(
    viewport.style.maskImage,
    /linear-gradient\(to right, transparent, #000 24px, #000 calc\(100% - 24px\), transparent\)/,
  );
});

/** A strip whose viewport is 100px wide over 300px of content, and a wheel turn on it. */
async function strip(direction: "ltr" | "rtl") {
  scriptedFade();
  await mount(
    <ScrollArea aria-label="Filters" strip fade>
      <div className="flex">filters</div>
    </ScrollArea>,
  );
  const viewport = document.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]')!;
  viewport.style.direction = direction;
  viewport.style.lineHeight = "20px";
  Object.defineProperty(viewport, "scrollWidth", { configurable: true, value: 300 });
  Object.defineProperty(viewport, "clientWidth", { configurable: true, value: 100 });
  const wheel = (deltaY: number, deltaMode = 0) => {
    const event = new WheelEvent("wheel", { deltaY, deltaMode, bubbles: true, cancelable: true });
    viewport.dispatchEvent(event);
    return event.defaultPrevented;
  };
  const mask = async () => {
    await act(async () => void viewport.dispatchEvent(new Event("scroll")));
    await tick(30);
    return viewport.style.maskImage;
  };
  return { viewport, wheel, mask };
}

test("a right-to-left ScrollArea strip scrolls toward its end on the left, and fades the edge that hides content", async () => {
  const { viewport, wheel, mask } = await strip("rtl");
  // At the start, on the right: all the hidden content is to the left.
  assert.equal(await mask(), "linear-gradient(to right, transparent, #000 24px, #000)");
  assert.equal(wheel(-40), false, "the start lets the page scroll");
  assert.equal(wheel(40), true);
  assert.equal(viewport.scrollLeft, -40);
  assert.match(
    await mask(),
    /^linear-gradient\(to right, transparent, #000 24px, #000 calc\(100% - 24px\), transparent\)$/,
  );
  viewport.scrollLeft = -200;
  assert.equal(await mask(), "linear-gradient(to right, #000, #000 calc(100% - 24px), transparent)");
  assert.equal(wheel(40), false, "the end lets the page scroll");
});

test("a ScrollArea strip turns a wheel that counts lines or pages into pixels", async () => {
  const { viewport, wheel } = await strip("ltr");
  assert.equal(wheel(3, 1), true);
  assert.equal(viewport.scrollLeft, 60, "three lines of 20px");
  assert.equal(wheel(1, 2), true);
  assert.equal(viewport.scrollLeft, 160, "a page is the row's width");
});

test("scrollIntoRow centres a tab measured on screen, so a right-to-left row scrolls the right way", () => {
  const row = document.createElement("div");
  const item = document.createElement("a");
  const scrollTo = vi.fn();
  Object.defineProperty(row, "clientWidth", { value: 100 });
  Object.defineProperty(row, "scrollLeft", { value: -50 });
  Object.assign(row, { scrollTo });
  row.getBoundingClientRect = () => ({ left: 0, width: 100, right: 100 }) as DOMRect;
  // A tab past the left edge of a row scrolled 50px from its start on the right.
  item.getBoundingClientRect = () => ({ left: -60, width: 40, right: -20 }) as DOMRect;
  scrollIntoRow(row, item);
  assert.deepEqual(scrollTo.mock.calls[0], [{ left: -140, behavior: "auto" }]);
});

test("a Toc that stays mounted follows the links of the next document rendered into it", async () => {
  const onCurrentChange = vi.fn();
  const page = document.documentElement;
  Object.defineProperty(page, "scrollHeight", { configurable: true, value: 5000 });
  const placed = (top: number) => (node: HTMLElement | null) =>
    void (node && (node.getBoundingClientRect = () => ({ top }) as DOMRect));
  const doc = (ids: string[]) => (
    <>
      <Toc label="On this page" onCurrentChange={onCurrentChange}>
        <TocList>
          {ids.map((id) => (
            <TocLink key={id} href={`#${id}`}>
              {id}
            </TocLink>
          ))}
        </TocList>
      </Toc>
      {ids.map((id, index) => (
        <h2 key={id} id={id} ref={placed(index === 0 ? 0 : 900)} />
      ))}
    </>
  );
  const current = () => document.querySelector('a[aria-current="location"]')?.textContent ?? null;
  const { rerender } = await mount(doc(["setup", "verify"]));
  assert.equal(current(), "setup");

  await rerender(doc(["pricing", "billing"]));
  await tick(30);
  assert.equal(current(), "pricing");
  assert.deepEqual(onCurrentChange.mock.calls.at(-1)?.slice(0, 1), ["pricing"]);
  delete (page as { scrollHeight?: number }).scrollHeight;
});

test("a ScrollFade under PageHeaderActions fades the cut-off end of the row and turns a wheel sideways", async () => {
  scriptedFade();
  const ref = { current: null as HTMLDivElement | null };
  await mount(
    <PageHeaderActions scroll render={<ScrollFade ref={ref} wheel />}>
      <button type="button">Export</button>
      <button type="button">Invite</button>
    </PageHeaderActions>,
  );
  const row = document.querySelector<HTMLElement>('[data-slot="page-header-actions"]')!;
  assert.equal(ref.current, row, "one element, the row, with the caller's ref");
  assert.match(row.className, /overflow-x-auto/);
  Object.defineProperty(row, "scrollWidth", { configurable: true, value: 300 });
  Object.defineProperty(row, "clientWidth", { configurable: true, value: 100 });
  await act(async () => void row.dispatchEvent(new Event("scroll")));
  await tick(30);
  assert.equal(row.style.maskImage, "linear-gradient(to right, #000, #000 calc(100% - 24px), transparent)");
  const event = new WheelEvent("wheel", { deltaY: 40, bubbles: true, cancelable: true });
  row.dispatchEvent(event);
  assert.equal(event.defaultPrevented, true);
  assert.equal(row.scrollLeft, 40);
});

test("where scroll-driven animations exist, the theme draws the fade and no script masks the row", async () => {
  cssSupports((property, value) => property === "animation-timeline" && value === "scroll()");
  await mount(
    <ScrollArea aria-label="Filters" orientation="both" fade>
      <div>rows</div>
    </ScrollArea>,
  );
  const viewport = document.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]')!;
  assert.equal(viewport.dataset.scrollFade, "both");
  Object.defineProperty(viewport, "scrollWidth", { configurable: true, value: 300 });
  Object.defineProperty(viewport, "clientWidth", { configurable: true, value: 100 });
  viewport.scrollLeft = 50;
  await act(async () => void viewport.dispatchEvent(new Event("scroll")));
  await tick(30);
  assert.equal(viewport.style.maskImage, "");
  await mounted.pop()!.unmount();
  assert.equal(viewport.dataset.scrollFade, undefined, "the attribute goes with the hook");
});

function NavigableList({
  count = 3,
  onOpen = () => {},
  onBoundary,
}: {
  count?: number;
  onOpen?: (index: number) => void;
  onBoundary?: (direction: 1 | -1) => void;
}) {
  const [index, setIndex] = useState(-1);
  const search = useRef<HTMLInputElement>(null);
  useListNavigation({
    count,
    index,
    onIndexChange: setIndex,
    onOpen,
    onClose: () => setIndex(-1),
    onBoundary,
    searchRef: search,
  });
  return (
    <div>
      <input ref={search} aria-label="Search" defaultValue="lumen" />
      <output data-current>{index}</output>
      <button type="button">Edit</button>
      <div role="dialog">
        <button type="button">In a dialog</button>
      </div>
      <dialog open>
        <button type="button">In a native dialog</button>
      </dialog>
      <div contentEditable="plaintext-only" suppressContentEditableWarning aria-label="Plain editor" />
      <div contentEditable="true" suppressContentEditableWarning>
        <p aria-label="Inherited editor">text</p>
        <svg aria-label="Editor drawing" />
      </div>
    </div>
  );
}
const current = () => document.querySelector("[data-current]")!.textContent;

test("useListNavigation moves the current row with J and K, stops at the ends and opens it with Enter or O", async () => {
  const opened: number[] = [];
  const boundaries: number[] = [];
  await mount(
    <NavigableList onOpen={(index) => opened.push(index)} onBoundary={(direction) => boundaries.push(direction)} />,
  );
  assert.equal(current(), "-1");
  assert.equal(await press(document.body, "j"), true);
  assert.equal(current(), "0");
  await press(document.body, "j");
  await press(document.body, "j");
  assert.equal(current(), "2");
  await press(document.body, "j");
  assert.equal(current(), "2", "stays on the last row");
  assert.deepEqual(boundaries, [1]);
  await press(document.body, "k");
  assert.equal(current(), "1");
  await press(document.body, "Enter");
  await press(document.body, "o");
  assert.deepEqual(opened, [1, 1]);
  await press(document.body, "Escape");
  assert.equal(current(), "-1");
  await press(document.body, "k");
  assert.equal(current(), "2", "K with no current row starts from the last");
});

test("useListNavigation leaves keys to fields, dialogs, buttons and modifiers, and / goes to the search", async () => {
  const opened: number[] = [];
  await mount(<NavigableList onOpen={(index) => opened.push(index)} />);
  const search = document.querySelector<HTMLInputElement>('input[aria-label="Search"]')!;
  assert.equal(await press(search, "j"), false, "a letter in a field is a letter");
  assert.equal(await press(named("In a dialog"), "j"), false);
  assert.equal(await press(named("In a native dialog"), "j"), false);
  assert.equal(await press(document.querySelector('[aria-label="Plain editor"]')!, "j"), false);
  assert.equal(await press(document.querySelector('[aria-label="Inherited editor"]')!, "k"), false);
  assert.equal(await press(document.querySelector('[aria-label="Editor drawing"]')!, "/"), false);
  assert.equal(await press(document.body, "j", { metaKey: true }), false);
  assert.equal(await press(document.body, "j", { isComposing: true }), false);
  assert.equal(current(), "-1");
  await press(document.body, "j");
  assert.equal(await press(named("Edit"), "Enter"), false, "Enter on a button is the button's");
  assert.deepEqual(opened, []);
  assert.equal(await press(document.body, "/"), true);
  assert.equal(document.activeElement, search);
  assert.equal(search.selectionStart, 0);
  assert.equal(search.selectionEnd, 5);
});

test("useListNavigation keeps its keys on markup that says it is not editable, in any case", async () => {
  await mount(<NavigableList />);
  const plain = document.createElement("div");
  plain.setAttribute("contenteditable", "FALSE");
  plain.tabIndex = 0;
  document.body.append(plain);
  try {
    assert.equal(await press(plain, "j"), true);
    assert.equal(current(), "0");
  } finally {
    plain.remove();
  }
});

test("the facet demo's Show more hands the focus to the first domain it reveals", async () => {
  await mount(<FacetListDemo />);
  const more = named("Show more");
  more.focus();
  await click(more);
  assert.equal(
    document.querySelector('button[aria-pressed][data-domain="brightside.example"]'),
    document.activeElement,
  );
  assert.equal(
    [...document.querySelectorAll("button")].some((button) => button.textContent === "Show more"),
    false,
    "nothing is left to show",
  );
});

test("useListNavigation does nothing on an empty list", async () => {
  await mount(<NavigableList count={0} />);
  assert.equal(await press(document.body, "j"), false);
  assert.equal(current(), "-1");
});

const sidePane = (props: Partial<React.ComponentProps<typeof SidePane>> = {}) => (
  <SidePane aria-label="Filters" className="w-56" {...props}>
    <SidePaneHeader>
      <SidePaneTitle>Filters</SidePaneTitle>
      <SidePaneToggle collapseLabel="Hide filters" expandLabel="Show filters" />
    </SidePaneHeader>
    <SidePaneContent>
      <input aria-label="Search domains" />
    </SidePaneContent>
  </SidePane>
);

test("a SidePane folds to a rail and opens again, keeping what it holds, and writes the cookie it is given", async () => {
  const onCollapsedChange = vi.fn();
  document.cookie = "pane=; max-age=0; path=/";
  await mount(sidePane({ cookieName: "pane", onCollapsedChange }));
  const pane = document.querySelector<HTMLElement>('[data-slot="side-pane"]')!;
  const search = document.querySelector<HTMLInputElement>('input[aria-label="Search domains"]')!;
  search.value = "north";
  // Nothing is written before a change: the server already rendered the state it read.
  assert.doesNotMatch(document.cookie, /pane=/);
  const hide = document.querySelector<HTMLButtonElement>('button[aria-label="Hide filters"]')!;
  assert.equal(hide.getAttribute("aria-expanded"), "true");
  const content = document.getElementById(hide.getAttribute("aria-controls")!)!;
  assert.equal(content.hidden, false);

  await click(hide);
  assert.equal(pane.dataset.collapsed, "");
  assert.match(pane.className, /w-10!/);
  assert.equal(content.hidden, true);
  assert.deepEqual(onCollapsedChange.mock.calls[0]?.slice(0, 1), [true]);
  assert.match(document.cookie, /pane=collapsed/);
  const show = document.querySelector<HTMLButtonElement>('button[aria-label="Show filters"]')!;
  assert.equal(show.getAttribute("aria-expanded"), "false");

  await click(show);
  assert.equal(pane.dataset.collapsed, undefined);
  assert.equal(content.hidden, false);
  assert.equal(search.value, "north");
  assert.match(document.cookie, /pane=expanded/);
});

test("a controlled SidePane waits for its owner, and starts folded from defaultCollapsed", async () => {
  const onCollapsedChange = vi.fn();
  await mount(sidePane({ collapsed: false, onCollapsedChange }));
  await click(document.querySelector('button[aria-label="Hide filters"]')!);
  assert.deepEqual(onCollapsedChange.mock.calls[0]?.slice(0, 1), [true]);
  assert.equal(document.querySelector<HTMLElement>('[data-slot="side-pane"]')!.dataset.collapsed, undefined);
  for (const view of mounted.splice(0)) await view.unmount();

  await mount(sidePane({ side: "end", defaultCollapsed: true }));
  const pane = document.querySelector<HTMLElement>('[data-slot="side-pane"]')!;
  assert.equal(pane.dataset.collapsed, "");
  assert.equal(pane.dataset.side, "end");
  assert.ok(document.querySelector('button[aria-label="Show filters"]'));
});

test("the sidebar passes its element to the caller's ref and runs the cleanup that ref returned", async () => {
  const seen: (HTMLElement | null)[] = [];
  const cleanup = vi.fn();
  const withCleanup = await render(
    sidebar({
      ref: (node: HTMLElement | null) => {
        seen.push(node);
        return cleanup;
      },
    }),
  );
  assert.equal(seen[0], column());
  await withCleanup.unmount();
  assert.equal(cleanup.mock.calls.length, 1);
  assert.deepEqual(seen.length, 1, "a ref that returned a cleanup is not called with null");

  const plain: (HTMLElement | null)[] = [];
  const withoutCleanup = await render(sidebar({ ref: (node: HTMLElement | null) => void plain.push(node) }));
  await withoutCleanup.unmount();
  assert.equal(plain.length, 2);
  assert.equal(plain[1], null);

  const object = { current: null as HTMLElement | null };
  const withObject = await render(sidebar({ ref: object }));
  assert.equal(object.current, column());
  await withObject.unmount();
  assert.equal(object.current, null);
});
