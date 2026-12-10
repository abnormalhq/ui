// The browser environment has to come first: see support/dom.ts.
import { click, render } from "./support/render.tsx";
import assert from "node:assert/strict";
import { afterEach, test, vi } from "vitest";
import { act, useState } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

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

const press = async (element: Element, key: string) => {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
  await act(async () => {
    element.dispatchEvent(event);
    // A tick for anything the key set off to settle.
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  return event.defaultPrevented;
};
const focused = () => document.activeElement?.textContent;

const tabs = (
  props: React.ComponentProps<typeof Tabs> = {},
  listProps: Omit<React.ComponentProps<typeof TabsList>, "children"> = {},
) => (
  <Tabs defaultValue="general" {...props}>
    <TabsList aria-label="Domain settings" {...listProps}>
      <TabsTrigger value="general">General</TabsTrigger>
      <TabsTrigger value="dns">DNS</TabsTrigger>
      <TabsTrigger value="billing" disabled>
        Billing
      </TabsTrigger>
      <TabsTrigger value="members">Members</TabsTrigger>
    </TabsList>
    <TabsContent value="general">Verified</TabsContent>
    <TabsContent value="dns">Four records</TabsContent>
    <TabsContent value="billing">Invoices</TabsContent>
    <TabsContent value="members">Twelve people</TabsContent>
  </Tabs>
);
const tab = (name: string) =>
  [...document.querySelectorAll<HTMLElement>('[role="tab"]')].find((element) => element.textContent === name)!;
const shownPanel = () => document.querySelector('[role="tabpanel"]:not([hidden])');

test("Tabs tie each tab to its panel, and keep one tab in the tab order", async () => {
  await mount(tabs());
  const list = document.querySelector('[role="tablist"]')!;
  assert.equal(list.getAttribute("aria-label"), "Domain settings");
  assert.equal(list.querySelectorAll('[role="tab"]').length, 4);

  // Only the open panel is in the page.
  const panel = shownPanel()!;
  assert.equal(panel.textContent, "Verified");
  assert.equal(document.querySelectorAll('[role="tabpanel"]').length, 1);
  assert.equal(tab("General").getAttribute("aria-selected"), "true");
  assert.equal(tab("DNS").getAttribute("aria-selected"), "false");
  assert.equal(tab("General").getAttribute("aria-controls"), panel.id);
  assert.equal(panel.getAttribute("aria-labelledby"), tab("General").id);
  // A panel is a tab stop, so text with no control in it can be reached.
  assert.equal(panel.getAttribute("tabindex"), "0");
  // A disabled tab stays reachable with the arrows, so a screen reader still finds it, but cannot be opened.
  assert.equal(tab("Billing").getAttribute("aria-disabled"), "true");
});

test("a click on a tab focuses it without scrolling the page, and opens it", async () => {
  const onValueChange = vi.fn();
  await mount(tabs({ onValueChange }));
  const calls: (FocusOptions | undefined)[] = [];
  const focus = HTMLElement.prototype.focus;
  vi.spyOn(HTMLElement.prototype, "focus").mockImplementation(function (this: HTMLElement, options?: FocusOptions) {
    calls.push(options);
    focus.call(this, options);
  });
  await click(tab("DNS"));
  // A tab in a sticky row would otherwise scroll the page back to the row's resting place.
  assert.deepEqual(calls[0], { preventScroll: true });
  assert.equal(focused(), "DNS");
  assert.equal(tab("DNS").getAttribute("aria-selected"), "true");
  assert.deepEqual(onValueChange.mock.calls.at(-1)?.slice(0, 1), ["dns"]);
  // A disabled tab does not open.
  await click(tab("Billing"));
  assert.equal(tab("Billing").getAttribute("aria-selected"), "false");
  assert.equal(shownPanel()!.textContent, "Four records");
});

test("arrow keys focus a tab without the browser's scroll, and bring back a tab a scrolling box hides", async () => {
  await mount(<div style={{ overflowY: "auto" }}>{tabs()}</div>);
  const body = document.querySelector<HTMLElement>('[role="tablist"]')!.closest<HTMLElement>("div[style]")!;
  Object.defineProperties(body, { scrollHeight: { value: 1000 }, clientHeight: { value: 200 } });
  let tabTop = 150;
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    return this === body ? new DOMRect(0, 100, 400, 200) : new DOMRect(0, tabTop, 80, 36);
  });
  const revealed = vi.fn();
  vi.spyOn(HTMLElement.prototype, "scrollIntoView").mockImplementation(revealed);
  // The browser scrolls a box to the top as it focuses a tab in a sticky row inside it, unless told not to.
  const calls: (FocusOptions | undefined)[] = [];
  const focus = HTMLElement.prototype.focus;
  vi.spyOn(HTMLElement.prototype, "focus").mockImplementation(function (this: HTMLElement, options?: FocusOptions) {
    calls.push(options);
    if (!options?.preventScroll) body.scrollTop = 0;
    focus.call(this, options);
  });
  await act(async () => tab("General").focus({ preventScroll: true }));

  body.scrollTop = 300;
  calls.length = 0;
  await press(tab("General"), "ArrowRight");
  assert.equal(focused(), "DNS");
  assert.ok(calls.length > 0 && calls.every((options) => options?.preventScroll === true));
  assert.equal(body.scrollTop, 300);
  assert.equal(revealed.mock.calls.length, 0, "a tab in sight stays where it is");

  // A tab above the box's top edge is in the window but out of sight, as under a drawer's fixed header.
  tabTop = 40;
  await press(tab("DNS"), "ArrowRight");
  assert.equal(focused(), "Billing");
  assert.equal(revealed.mock.calls.length, 1);
  assert.deepEqual(revealed.mock.calls[0]!, [{ block: "nearest", inline: "nearest" }]);
  // Once the key is handled, a tab focuses as it always does.
  await new Promise((resolve) => setTimeout(resolve, 120));
  assert.equal(Object.hasOwn(tab("DNS"), "focus"), false);
});

test("arrow keys move between tabs and open them, and wrap around the ends", async () => {
  const onValueChange = vi.fn();
  await mount(tabs({ onValueChange }));
  await act(async () => tab("General").focus());

  assert.equal(await press(tab("General"), "ArrowRight"), true);
  assert.equal(focused(), "DNS");
  assert.equal(tab("DNS").getAttribute("aria-selected"), "true");
  assert.equal(shownPanel()!.textContent, "Four records");
  // Roving tabindex: only the current tab is a tab stop.
  assert.deepEqual(
    [...document.querySelectorAll<HTMLElement>('[role="tab"]')].map(({ tabIndex }) => tabIndex),
    [-1, 0, -1, -1],
  );

  // The disabled tab takes the focus on the way past, and leaves the open panel as it is.
  await press(tab("DNS"), "ArrowRight");
  assert.equal(focused(), "Billing");
  assert.equal(shownPanel()!.textContent, "Four records");
  await press(tab("Billing"), "ArrowRight");
  assert.equal(focused(), "Members");
  await press(tab("Members"), "ArrowRight");
  assert.equal(focused(), "General", "wraps to the first");
  await press(tab("General"), "ArrowLeft");
  assert.equal(focused(), "Members");
  await press(tab("Members"), "Home");
  assert.equal(focused(), "General");
  await press(tab("General"), "End");
  assert.equal(focused(), "Members");
  assert.equal(shownPanel()!.textContent, "Twelve people");
  assert.deepEqual(onValueChange.mock.calls.at(-1)?.slice(0, 1), ["members"]);

  // Keys with a modifier are left alone, for the browser and the page's shortcuts.
  const event = new KeyboardEvent("keydown", { key: "ArrowLeft", altKey: true, bubbles: true, cancelable: true });
  await act(async () => {
    tab("Members").dispatchEvent(event);
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  assert.equal(event.defaultPrevented, false);
  assert.equal(focused(), "Members");
});

test("Tabs with loop={false} stop at the ends", async () => {
  await mount(tabs({ loop: false }));
  await act(async () => tab("Members").focus());
  await press(tab("Members"), "ArrowRight");
  assert.equal(focused(), "Members", "does not wrap");
  await press(tab("Members"), "Home");
  await press(tab("General"), "ArrowLeft");
  assert.equal(focused(), "General", "does not wrap");
});

test("manual Tabs move focus with the arrows and open on a click only", async () => {
  await mount(tabs({ activation: "manual" }));
  await act(async () => tab("General").focus());
  await press(tab("General"), "ArrowRight");
  assert.equal(focused(), "DNS");
  assert.equal(shownPanel()!.textContent, "Verified");
  // Enter and Space reach a tab as a click.
  await click(tab("DNS"));
  assert.equal(shownPanel()!.textContent, "Four records");
});

const accordion = (props: React.ComponentProps<typeof Accordion>) => (
  <Accordion {...props}>
    <AccordionItem value="forwarding">
      <AccordionTrigger>Forwarding</AccordionTrigger>
      <AccordionContent>Two other mailboxes</AccordionContent>
    </AccordionItem>
    <AccordionItem value="reply" disabled>
      <AccordionTrigger heading="h4">Automatic reply</AccordionTrigger>
      <AccordionContent>Off</AccordionContent>
    </AccordionItem>
    <AccordionItem value="filters">
      <AccordionTrigger>Filters</AccordionTrigger>
      <AccordionContent>Three rules</AccordionContent>
    </AccordionItem>
  </Accordion>
);
const header = (name: string) =>
  [...document.querySelectorAll<HTMLButtonElement>('[data-slot="accordion-trigger"]')].find(
    (element) => element.textContent === name,
  )!;
const expanded = () =>
  [...document.querySelectorAll('[data-slot="accordion-trigger"][aria-expanded="true"]')].map(
    ({ textContent }) => textContent,
  );

test("an Accordion's headers are headings with buttons that name the regions they open", async () => {
  await mount(accordion({ defaultValue: ["forwarding"] }));
  assert.equal(header("Forwarding").parentElement!.tagName, "H3");
  assert.equal(header("Automatic reply").parentElement!.tagName, "H4", "the level the page asks for");
  assert.equal(header("Forwarding").tagName, "BUTTON");
  assert.deepEqual(expanded(), ["Forwarding"]);

  const region = document.querySelector('[role="region"]:not([hidden])')!;
  assert.equal(region.textContent, "Two other mailboxes");
  assert.equal(header("Forwarding").getAttribute("aria-controls"), region.id);
  assert.equal(region.getAttribute("aria-labelledby"), header("Forwarding").id);
  assert.equal(header("Filters").getAttribute("aria-expanded"), "false");
  assert.equal(header("Automatic reply").getAttribute("aria-disabled"), "true");
  // A closed panel is not in the page at all.
  assert.equal(document.querySelectorAll('[role="region"]').length, 1);
});

test("a single Accordion keeps one section open, and closes it again only when collapsible", async () => {
  const { rerender } = await mount(accordion({ defaultValue: ["forwarding"] }));
  await click(header("Filters"));
  assert.deepEqual(expanded(), ["Filters"]);
  await click(header("Filters"));
  assert.deepEqual(expanded(), []);

  await rerender(accordion({ collapsible: false, defaultValue: ["filters"] }));
  await mounted.pop()!.unmount();
  await mount(accordion({ collapsible: false, defaultValue: ["filters"] }));
  await click(header("Filters"));
  assert.deepEqual(expanded(), ["Filters"], "one always stays open");
  // The open header of such a group cannot be closed, and says so.
  assert.equal(header("Filters").getAttribute("aria-disabled"), "true");
  await mounted.pop()!.unmount();

  await mount(accordion({ multiple: true, defaultValue: ["forwarding"] }));
  await click(header("Filters"));
  assert.deepEqual(expanded(), ["Forwarding", "Filters"]);
});

test("an Accordion's headers are plain tab stops: the arrow keys are left to the page", async () => {
  await mount(accordion({ multiple: true }));
  await act(async () => header("Forwarding").focus());
  assert.equal(await press(header("Forwarding"), "ArrowDown"), false);
  assert.equal(focused(), "Forwarding");
  assert.equal(header("Forwarding").tabIndex, 0);
  assert.equal(header("Filters").tabIndex, 0);
  // Moving does not open anything.
  assert.deepEqual(expanded(), []);
});

test("a Collapsible's trigger says whether its region is open, and the page can hold the state", async () => {
  const onOpenChange = vi.fn();
  function Advanced() {
    const [open, setOpen] = useState(false);
    return (
      <Collapsible
        open={open}
        onOpenChange={(next) => {
          onOpenChange(next);
          setOpen(next);
        }}
      >
        <CollapsibleTrigger render={<Button variant="ghost" />}>Advanced</CollapsibleTrigger>
        <CollapsibleContent>Port 993</CollapsibleContent>
        <button type="button" onClick={() => setOpen(false)}>
          Reset
        </button>
      </Collapsible>
    );
  }
  await mount(<Advanced />);
  const trigger = [...document.querySelectorAll("button")].find(({ textContent }) => textContent === "Advanced")!;
  const content = () => document.querySelector<HTMLElement>('[data-slot="collapsible-panel"]');
  // A closed panel is not in the page.
  assert.equal(trigger.getAttribute("aria-expanded"), "false");
  assert.equal(content() === null, true);

  await click(trigger);
  assert.equal(trigger.getAttribute("aria-expanded"), "true");
  assert.equal(trigger.getAttribute("aria-controls"), content()!.id);
  assert.equal(content()!.textContent, "Port 993");
  assert.deepEqual(
    onOpenChange.mock.calls.map(([value]) => [value]),
    [[true]],
  );

  // Closed from elsewhere on the page.
  await click([...document.querySelectorAll("button")].find(({ textContent }) => textContent === "Reset")!);
  assert.equal(trigger.getAttribute("aria-expanded"), "false");
});

test("an Avatar shows its picture once loaded, and keeps the initials when it cannot load", async () => {
  const avatar = (src?: string) => (
    <Avatar>
      <AvatarImage src={src} alt="Ada King" />
      <AvatarFallback>AK</AvatarFallback>
    </Avatar>
  );
  // A picture still on its way, as a browser reports it (happy-dom loads nothing, and calls that complete).
  vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockImplementation(() => false);
  const { container, rerender } = await mount(avatar("/ada.png"));
  const image = () => container.querySelector("img");
  const fallback = () => container.querySelector('[data-slot="avatar-fallback"]');
  // On its way: both are there, and only the picture's alt speaks.
  assert.equal(image()!.getAttribute("alt"), "Ada King");
  assert.equal(fallback()!.textContent, "AK");
  assert.equal(fallback()!.getAttribute("aria-hidden"), "true");
  // The component never fetches: the only request is the <img> the page asked for.
  assert.equal(image()!.getAttribute("src"), "/ada.png");

  await act(async () => void image()!.dispatchEvent(new Event("load")));
  assert.ok(image());
  assert.equal(fallback(), null);

  await rerender(avatar("/gone.png"));
  await act(async () => void image()!.dispatchEvent(new Event("error")));
  assert.equal(image(), null);
  assert.equal(fallback()!.textContent, "AK");
  assert.equal(fallback()!.getAttribute("aria-hidden"), null);

  // A new address gets a new try; none at all is just the initials.
  await rerender(avatar("/ada-2.png"));
  assert.equal(image()!.getAttribute("src"), "/ada-2.png");
  await rerender(avatar());
  assert.equal(image(), null);
  assert.equal(fallback()!.getAttribute("aria-hidden"), null);
});

test("an Avatar whose picture failed before React attached keeps the initials", async () => {
  // A server-rendered <img> can finish, either way, before hydration: complete, with no pixels.
  vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockImplementation(() => true);
  vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockImplementation(() => 0);
  const { container } = await mount(
    <Avatar>
      <AvatarImage src="/gone.png" alt="Ada King" />
      <AvatarFallback>AK</AvatarFallback>
    </Avatar>,
  );
  assert.equal(container.querySelector("img") === null, true);
  assert.equal(container.querySelector('[data-slot="avatar-fallback"]')!.textContent, "AK");
});

test("a ScrollArea's viewport is no tab stop while its content fits, and a region when named", async () => {
  const area = (label?: string) => (
    <ScrollArea aria-label={label} className="h-40">
      <p>Inbox</p>
    </ScrollArea>
  );
  const { container, rerender } = await mount(area());
  const viewport = container.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]')!;
  // It becomes one once a resize shows the content overflowing, which happy-dom never reports.
  assert.equal(viewport.getAttribute("tabindex"), "-1", "content that fits adds no tab stop");
  // No name was given, and the component has no words of its own to make one from.
  assert.equal(viewport.getAttribute("role"), null);

  await rerender(area("Folders"));
  assert.equal(viewport.getAttribute("role"), "region");
  assert.equal(viewport.getAttribute("aria-label"), "Folders");
  assert.equal(container.querySelector('[data-slot="scroll-area"]')!.getAttribute("aria-label") === null, true);
});

test("an Avatar given only a srcSet shows that picture", async () => {
  vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockImplementation(() => false);
  const { container } = await mount(
    <Avatar>
      <AvatarImage srcSet="/ada.png 1x, /ada@2x.png 2x" alt="Ada King" />
      <AvatarFallback>AK</AvatarFallback>
    </Avatar>,
  );
  const image = container.querySelector("img");
  assert.equal(image?.getAttribute("srcset"), "/ada.png 1x, /ada@2x.png 2x");
  await act(async () => void image.dispatchEvent(new Event("load")));
  assert.equal(container.querySelector('[data-slot="avatar-fallback"]') === null, true);
});
