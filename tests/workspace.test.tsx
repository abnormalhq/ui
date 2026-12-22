import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { ButtonGroup } from "@/components/ui/button-group";
import { AppFrame, AppFrameBody, AppFrameColumn, AppFrameSheet } from "@/components/ui/app-frame";
import { CardList, CardListCard, CardListDot } from "@/components/ui/card-list";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { ItemListRow } from "@/components/ui/item-list";
import { ListToolbarFilter } from "@/components/ui/list-toolbar";
import { Sidebar, SidebarGroup, SidebarItem, SidebarMore, SidebarNav } from "@/components/ui/sidebar";
import { Workspace, WorkspaceNavigation, WorkspacePane } from "@/components/ui/workspace";
import { ReadingPreview } from "~/components/reading-preview";
import { click, render } from "./support/render.tsx";

const englishMessages = JSON.parse(readFileSync("src/i18n/messages/en.json", "utf8"));

test("paper panes are siblings of the ink scope, including when supplying semantic elements", () => {
  const html = renderToStaticMarkup(
    <Workspace>
      <WorkspaceNavigation render={<nav aria-label="Folders" />}>Navigation</WorkspaceNavigation>
      <WorkspacePane render={<article aria-label="Message" />}>Paper</WorkspacePane>
    </Workspace>,
  );
  assert.match(html, /<nav aria-label="Folders"[^>]*class="ink /);
  assert.match(html, /<\/nav><article aria-label="Message"/);
  const paper = html.match(/<article[^>]*>/)![0];
  assert.match(paper, /bg-background text-foreground/);
  assert.doesNotMatch(paper, /class="[^"]*\bink\b/);
  assert.doesNotMatch(html, /<main|h-dvh|overflow-hidden|<script/);
});

test("a selected compact list row keeps the child's element and state semantics", () => {
  const html = renderToStaticMarkup(
    <ItemListRow selected density="compact" render={<button type="button" aria-pressed="true" />}>
      Read message
    </ItemListRow>,
  );
  assert.match(html, /^<button type="button" aria-pressed="true"/);
  assert.match(html, /data-selected="true"/);
  assert.match(html, /data-density="compact"/);
  assert.match(html, /bg-selected/);
  assert.doesNotMatch(html, /aria-selected|selected=""|density="compact"(?=\s*\/?>)/);
  // Existing consumers keep their spacing and do not acquire selection semantics.
  const unchanged = renderToStaticMarkup(<ItemListRow>Unchanged</ItemListRow>);
  assert.match(unchanged, /px-4 py-3/);
  assert.doesNotMatch(unchanged, /data-selected|aria-pressed|aria-current/);
});

test("reading selection updates the controlled pane and keeps exactly one pressed message", async () => {
  const view = await render(
    <NextIntlClientProvider locale="en" timeZone="UTC" messages={{ Previews: englishMessages.Previews }}>
      <ReadingPreview />
    </NextIntlClientProvider>,
  );
  try {
    const rows = [...view.container.querySelectorAll<HTMLButtonElement>("[data-slot='item-list-row']")];
    const reader = document.getElementById(rows[0]!.getAttribute("aria-controls")!);
    assert.equal(reader?.querySelector("h3")?.textContent, "Next week's plan");
    await click(rows[1]!);
    assert.equal(reader?.querySelector("h3")?.textContent, "A quieter workspace");
    assert.match(reader.textContent, /A useful interface does not have to compete/);
    assert.deepEqual(
      rows.map((row) => row.getAttribute("aria-pressed")),
      ["false", "true", "false"],
    );
    assert.deepEqual(
      rows.map((row) => row.hasAttribute("data-selected")),
      [false, true, false],
    );
  } finally {
    await view.unmount();
  }
});

test("the canvas frame keeps the sheet out of the ink scope and clips without scrolling", () => {
  const html = renderToStaticMarkup(
    <AppFrame>
      <AppFrameBody>
        <AppFrameColumn render={<nav aria-label="Folders" />}>Navigation</AppFrameColumn>
        <AppFrameSheet render={<article aria-label="Message" />}>Paper</AppFrameSheet>
      </AppFrameBody>
    </AppFrame>,
  );
  assert.match(html, /^<div data-slot="app-frame" class="[^"]*\bbg-canvas\b/);
  assert.match(html, /<nav aria-label="Folders" data-slot="app-frame-column"/);
  const sheet = html.match(/<article[^>]*>/)![0];
  assert.match(sheet, /bg-background/);
  assert.match(sheet, /shadow-sheet/);
  assert.match(sheet, /overflow-clip/);
  assert.doesNotMatch(html, /\bink\b|overflow-hidden|overflow-auto|h-dvh/);
});

test("a selected card is lifted off the canvas and an unread one lights its dot, without adding semantics", () => {
  const html = renderToStaticMarkup(
    <CardListCard selected unread render={<a href="#one" aria-current="true" />}>
      <CardListDot />
      Lin Shu
    </CardListCard>,
  );
  assert.match(
    html,
    /^<a href="#one" aria-current="true" data-slot="card-list-card" data-selected="true" data-unread="true"/,
  );
  assert.match(html, /\bbg-card shadow-card\b/);
  // The card names its group, or the dot and the bold title inside it would never see data-unread.
  assert.match(html, /class="group\/card /);
  assert.match(html, /group-data-unread\/card:inline-block/);
  const labelled = renderToStaticMarkup(<CardListDot label="Unread" />);
  // The label is visually hidden and shows (to a screen reader) only while the card above it is unread.
  assert.match(labelled, /<span class="sr-only hidden group-data-unread\/card:inline">Unread<\/span>$/);
  assert.doesNotMatch(renderToStaticMarkup(<CardListDot />), /sr-only/);
  assert.match(renderToStaticMarkup(<CardList />), /^<ul role="list"/);
  const plain = renderToStaticMarkup(<CardListCard>Plain</CardListCard>);
  assert.doesNotMatch(plain, /data-selected|data-unread|aria-/);
});

test("a toggle group item takes the page's own corners and pressed surface over its variant's", () => {
  const plain = renderToStaticMarkup(
    <ToggleGroup defaultValue={["a"]}>
      <ToggleGroupItem value="a" className="rounded-full first:rounded-full last:rounded-full">
        A
      </ToggleGroupItem>
    </ToggleGroup>,
  );
  assert.match(plain, /rounded-full first:rounded-full last:rounded-full/);
  const itemClass = (html: string) =>
    [...html.matchAll(/<button[^>]* class="([^"]*)"/g)].map(([, value]) => value).join(" ");
  assert.doesNotMatch(itemClass(plain), /rounded-none|rounded-button|rounded-l-|rounded-r-/);
  // A page's corner class alone replaces the item's whole shape: no outer-corner class of the variant survives on the
  // first or last item to flatten one side of it.
  const corners = renderToStaticMarkup(
    <ToggleGroup defaultValue={["a"]}>
      <ToggleGroupItem value="a" className="rounded-control">
        A
      </ToggleGroupItem>
      <ToggleGroupItem value="b">B</ToggleGroupItem>
    </ToggleGroup>,
  );
  assert.match(itemClass(corners), /rounded-control/);
  assert.doesNotMatch(itemClass(corners), /first:|last:|rounded-none/);
  const segment = renderToStaticMarkup(
    <ToggleGroup variant="outline" defaultValue={["a"]}>
      {/* As with a plain Toggle, a page that recolors the pressed state names its hover too. */}
      <ToggleGroupItem value="a" className="rounded-control data-pressed:bg-control data-pressed:hover:bg-control">
        A
      </ToggleGroupItem>
    </ToggleGroup>,
  );
  assert.match(segment, /rounded-control/);
  assert.match(segment, /data-pressed:bg-control/);
  assert.match(segment, /data-pressed:hover:bg-control/);
  assert.doesNotMatch(segment, /rounded-chip|data-pressed:bg-\[color:var|data-pressed:hover:bg-\[color:var/);
});

test("a toggle group item never shrinks below its label, and the pressed one is raised in the segment color", () => {
  const html = renderToStaticMarkup(
    <ToggleGroup variant="outline" defaultValue={["a"]}>
      <ToggleGroupItem value="a">Traffic</ToggleGroupItem>
      <ToggleGroupItem value="b">Subscription</ToggleGroupItem>
    </ToggleGroup>,
  );
  // Equal parts when the group is wider than its labels, but never narrower than a label: min-w-0 let a fitted group
  // split into equal parts whatever their labels.
  assert.match(html, /\bflex-1\b/);
  assert.match(html, /\bmin-w-max\b/);
  assert.doesNotMatch(html, /\bmin-w-0\b/);
  // The pressed segment uses the segment token, a raised step in dark dialogs too, not the popover color.
  assert.match(html, /data-pressed:bg-\[color:var\(--segment,var\(--popover\)\)\]/);
});

test("a button group is one named group whose buttons share the edge where they meet", () => {
  const html = renderToStaticMarkup(
    <ButtonGroup label="Launch">
      <button type="button">Launch</button>
      <button type="button" aria-label="More ways to launch" />
    </ButtonGroup>,
  );
  assert.match(html, /^<div role="group" aria-label="Launch" data-slot="button-group"/);
  // Every button but the first overlaps its neighbor's border and squares its start corners, and every button but the
  // last its end corners, also through a disabled IconButton's tooltip wrapper.
  assert.match(html, /\[&amp;&gt;\*:not\(:first-child\)\]:-ms-px/);
  assert.match(html, /\[&amp;&gt;\*:not\(:first-child\)\]:rounded-s-none/);
  assert.match(html, /\[&amp;&gt;\[data-slot=tooltip-disabled-trigger\]:not\(:last-child\)&gt;\*\]:rounded-e-none/);
  // Focus outranks hover, so a hovered neighbor never paints over the focus ring.
  assert.match(html, /\*:hover:z-raised/);
  assert.match(html, /\*:focus-visible:z-\[calc\(var\(--z-index-raised\)\+1\)\]/);
});

test("a filter chip shows its field and value, and the add chip has no chevron", () => {
  const chip = renderToStaticMarkup(<ListToolbarFilter label="Status" value="Open" />);
  assert.match(chip, /^<button type="button" data-slot="list-toolbar-filter"/);
  assert.match(chip, />Status<\/span><span class="truncate font-medium">Open<\/span><svg/);
  const add = renderToStaticMarkup(<ListToolbarFilter add label="Add filter" />);
  assert.match(add, /data-add="true"/);
  assert.match(add, /border-dashed/);
  assert.doesNotMatch(add, /<svg/);
});

test("sidebar groups are named by their label and More folds its rows behind aria-expanded", async () => {
  const view = await render(
    <Sidebar>
      <SidebarNav label="Folders">
        <SidebarItem icon={<span />} label="Inbox" />
        <SidebarMore moreLabel="More" lessLabel="Less">
          <SidebarItem icon={<span />} label="Sent" />
        </SidebarMore>
        <SidebarGroup label="Labels">
          <SidebarItem icon={<span />} label="Work" />
        </SidebarGroup>
      </SidebarNav>
    </Sidebar>,
  );
  try {
    const group = view.container.querySelector<HTMLElement>("[data-slot='sidebar-group']")!;
    assert.equal(group.getAttribute("role"), "group");
    assert.equal(document.getElementById(group.getAttribute("aria-labelledby")!)?.textContent, "Labels");
    const more = view.container.querySelector<HTMLElement>("[data-slot='sidebar-more']")!;
    const toggle = view.container.querySelector<HTMLButtonElement>(`[aria-controls='${more.id}']`)!;
    assert.equal(more.hidden, true);
    assert.equal(toggle.getAttribute("aria-expanded"), "false");
    assert.match(toggle.textContent, /More/);
    await click(toggle);
    assert.equal(more.hidden, false);
    assert.equal(toggle.getAttribute("aria-expanded"), "true");
    assert.match(toggle.textContent, /Less/);
  } finally {
    await view.unmount();
  }
});
