/*
 * Renders the display items the way a Server Component page would, with no DOM: what a page of a project gets before
 * any client code runs. Most of these items have no "use client" at all, so this is all they ever render.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { encode } from "uqr";
import { Badge, BadgeCount, BadgeDot } from "@/components/ui/badge";
import { Bento, BentoDescription, BentoTile, BentoTitle, BentoVisual } from "@/components/ui/bento";
import { Banner, BannerClose, BannerDot, BannerText } from "@/components/ui/banner";
import {
  ClipTrack,
  ClipTrackClip,
  ClipTrackItem,
  ClipTrackLane,
  ClipTrackPlayhead,
  ClipTrackRuler,
  clipTrackMinWidth,
} from "@/components/ui/clip-track";
import { ProductMark, productFaviconSvg, type Product } from "@/components/ui/brand-mark";
import { ChartLegend, Sparkline, TimeSeriesChart } from "@/components/ui/chart";
import { CodeBlock } from "@/components/ui/code-block";
import { DescriptionDetails, DescriptionItem, DescriptionList } from "@/components/ui/description-list";
import { EmptyState, EmptyStateTitle } from "@/components/ui/empty-state";
import { LoadingState } from "@/components/ui/spinner";
import { ItemListRow } from "@/components/ui/item-list";
import { NotFound, NotFoundTitle } from "@/components/ui/not-found";
import { Kbd, KbdCombo } from "@/components/ui/kbd";
import { PageHeader, PageHeaderActions, PageHeaderBack, PageHeaderTitle } from "@/components/ui/page-header";
import { PricingCard, PricingPrice } from "@/components/ui/pricing-card";
import { QrCode } from "@/components/ui/qr-code";
import { SkipLink } from "@/components/ui/skip-link";
import { Stat, StatDelta, StatGrid } from "@/components/ui/stat";
import { SortableHead, Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Timeline, TimelineItem, TimelineTime } from "@/components/ui/timeline";
import { UptimeBar, UptimeValue, uptimeStatus } from "@/components/ui/uptime-bar";
import { ModifierKeyProvider } from "@/components/ui/modifier-key-provider";
import { useModifierKey } from "@/components/ui/use-modifier-key";

test("a BadgeCount caps at the number it is given and renders nothing for zero", () => {
  assert.match(renderToStaticMarkup(<BadgeCount count={7} />), />7<\/span>$/);
  assert.match(renderToStaticMarkup(<BadgeCount count={1204} max={99} />), />99\+<\/span>$/);
  assert.match(
    renderToStaticMarkup(<BadgeCount count={1204} max={999} format={(n) => n.toLocaleString("de")} />),
    />999\+</,
  );
  assert.equal(renderToStaticMarkup(<BadgeCount count={0} />), "");
  assert.match(renderToStaticMarkup(<BadgeCount count={0} showZero />), />0<\/span>$/);
  // The small size is the count's default; a plain Badge keeps the 24px one.
  assert.match(renderToStaticMarkup(<BadgeCount count={1} />), /data-size="sm"/);
  assert.match(renderToStaticMarkup(<Badge>Admin</Badge>), /data-size="default"[^>]*class="[^"]*h-6/);
  assert.match(renderToStaticMarkup(<Badge size="sm">Admin</Badge>), /class="[^"]*h-5[^"]*text-2xs/);
});

test("a BadgeDot is decoration unless it is given a label", () => {
  assert.match(renderToStaticMarkup(<BadgeDot />), /aria-hidden="true"/);
  const named = renderToStaticMarkup(<BadgeDot label="New replies" />);
  assert.match(named, /role="img"/);
  assert.match(named, /aria-label="New replies"/);
  assert.doesNotMatch(named, /aria-hidden/);
});

test("a TimeSeriesChart renders its SVG on the server: named, with the caller's ticks and words", () => {
  const series = [
    { key: "sent", label: "Sent", color: "var(--chart-1)", values: [3, null, 5, 8] },
    { key: "received", label: "Received", color: "var(--chart-2)", values: [1, 2, null, 4] },
  ];
  const html = renderToStaticMarkup(
    <TimeSeriesChart
      label="Messages per hour"
      times={[0, 1, 2, 3]}
      series={series}
      kind="bars"
      stacked
      xTicks={[0, 2]}
      formatValue={(value) => `${value} msgs`}
      formatTick={(value) => `${value}`}
      formatTime={(time) => `T${time}`}
      initialWidth={480}
    />,
  );
  assert.match(html, /^<div data-slot="chart"/);
  assert.match(html, /<svg[^>]*aria-label="Messages per hour"/);
  assert.match(html, /--ts-chart-1:var\(--chart-1\)/);
  // The time axis labels only the times it was given; the value axis runs in round steps to just above the stacked
  // peak, 12, and to no more.
  assert.match(html, />T0</);
  assert.match(html, />T2</);
  assert.doesNotMatch(html, />T1</);
  assert.match(html, />15</);
  assert.doesNotMatch(html, />20</);
  // No series is empty, so the empty line stays away.
  assert.doesNotMatch(html, /No data/);

  const empty = renderToStaticMarkup(
    <TimeSeriesChart
      label="Delay"
      times={[0, 1]}
      series={[{ key: "delay", label: "Delay", color: "var(--chart-3)", values: [null, null] }]}
      formatValue={String}
      formatTime={String}
      empty="No data"
    />,
  );
  assert.match(empty, />No data<\/p>/);
});

test("a TimeSeriesChart can focus every step, draws series that share a key, and tops its axis above a fractional peak", () => {
  const html = renderToStaticMarkup(
    <TimeSeriesChart
      label="Messages per hour"
      times={[0, 1, 2, 3]}
      series={[
        { key: "same", label: "Sent", color: "var(--chart-1)", values: [3, 0, null, 15.001] },
        { key: "same", label: "Received", color: "var(--chart-2)", values: [1, 0, null, 2] },
      ]}
      kind="bars"
      formatValue={String}
      formatTime={(time) => `T${time}`}
      initialWidth={480}
    />,
  );
  // An invisible target stands at each of the four steps, the two with no bars among them.
  const targets = html.match(/<g[^>]*ts-chart__band-x[^>]*>(.*?)<\/g>/)?.[1] ?? "";
  assert.equal(targets.match(/<rect/g)?.length, 4);
  // Both series draw their bars although their keys are the same: two for each of the two steps with values.
  const bars = html.match(/<g[^>]*ts-chart__bar-y[^>]*>(.*?)<\/g>/)?.[1] ?? "";
  assert.equal(bars.match(/<(rect|path)/g)?.length, 4);
  // A peak just over 15 needs a tick above it.
  assert.match(html, />20</);
});

test("a ChartLegend names each series beside its color; a Sparkline is hidden from screen readers", () => {
  const legend = renderToStaticMarkup(
    <ChartLegend
      series={[{ key: "a", label: "Sent", color: "var(--chart-1)", values: [] }]}
      kind="bars"
      extra={() => "12"}
    />,
  );
  assert.match(legend, /background:var\(--chart-1\)/);
  assert.match(legend, />Sent<\/span><span class="tabular-nums">12<\/span>/);
  const spark = renderToStaticMarkup(<Sparkline label="Delay" times={[0, 1, 2]} values={[4, null, 6]} alerts={[1]} />);
  assert.match(spark, /^<div aria-hidden="true" data-slot="sparkline"/);
  assert.match(spark, /<svg/);
});

test("an UptimeBar is one named image of titled bars, colored by status, with no script", () => {
  const html = renderToStaticMarkup(
    <UptimeBar
      label="Last 4 days"
      buckets={[
        { status: "none" },
        { status: "up", title: "Day 2: all passed" },
        { status: "degraded", title: "Day 3: 3 of 4 passed" },
        { status: "down", title: "Day 4: none passed" },
      ]}
    />,
  );
  assert.match(html, /^<div role="img" aria-label="Last 4 days"/);
  // While the pointer rests on a bar with words, every other bar's hint hides, so a keyboard-focused bar's cannot cover it.
  assert.match(
    html,
    /^<div[^>]*class="[^"]*\[&amp;:has\(&gt;:hover&gt;\[data-slot=uptime-bar-hint\]\)&gt;:not\(:hover\)&gt;\[data-slot=uptime-bar-hint\]\]:invisible/,
  );
  // Four bars, and a hint inside each of the three that have words, drawn with CSS: no title, no script.
  assert.equal([...html.matchAll(/<span data-status=/g)].length, 4);
  assert.doesNotMatch(html, /title=/);
  assert.match(
    html,
    /data-status="degraded" class="[^"]*bg-warning[^"]*"><span data-slot="uptime-bar-hint" class="[^"]*ink[^"]*">Day 3: 3 of 4 passed<\/span>/,
  );
  // The first third opens its hint to the right, the last third to the left, so it never runs past the strip.
  const hints = [...html.matchAll(/data-slot="uptime-bar-hint" class="([^"]*)"/g)].map(([, classes]) => classes ?? "");
  assert.deepEqual(
    hints.map((classes) => ["left-0", "right-0", "left-1/2"].find((place) => classes.split(" ").includes(place))),
    ["left-0", "left-1/2", "right-0"],
  );
  // In a strip of two the last bar is past neither third, so the ends are anchored first.
  const two = renderToStaticMarkup(
    <UptimeBar
      label="Last 2 days"
      buckets={[
        { status: "up", title: "Day 1" },
        { status: "up", title: "Day 2" },
      ]}
    />,
  );
  assert.deepEqual(
    [...two.matchAll(/data-slot="uptime-bar-hint" class="([^"]*)"/g)].map(([, classes]) =>
      ["left-0", "right-0", "left-1/2"].find((place) => (classes ?? "").split(" ").includes(place)),
    ),
    ["left-0", "right-0"],
  );
  assert.match(html, /data-status="down"[^>]*class="[^"]*bg-destructive/);
  // A healthy span is a quiet ink tint unless the page asks for green; a span with no checks is hollow, never a fill.
  assert.match(html, /data-status="up" class="[^"]*bg-foreground\/20/);
  assert.match(html, /data-status="none" class="[^"]*border border-muted-foreground bg-transparent/);
  assert.match(
    renderToStaticMarkup(<UptimeBar label="Today" healthy="success" buckets={[{ status: "up" }]} />),
    /data-status="up" class="[^"]*bg-success/,
  );
  assert.deepEqual(
    [
      [0, 0],
      [5, 5],
      [3, 5],
      [0, 5],
    ].map(([up, total]) => uptimeStatus(up!, total!)),
    ["none", "up", "degraded", "down"],
  );
});

test("a focusable UptimeBar lets the keyboard reach only the spans that went wrong, each named by its words", () => {
  const html = renderToStaticMarkup(
    <UptimeBar
      focusable
      label="Last 4 days"
      buckets={[
        { status: "none", title: "Day 1: no data" },
        { status: "up", title: "Day 2: all passed" },
        { status: "degraded", title: "Day 3: 3 of 4 passed" },
        { status: "down" },
      ]}
    />,
  );
  assert.match(html, /^<div role="group" aria-label="Last 4 days"/);
  const stops = [...html.matchAll(/<span data-status="(\w+)" tabindex="0" role="img" aria-label="([^"]*)"/g)].map(
    ([, status, name]) => `${status}: ${name}`,
  );
  assert.deepEqual(stops, ["none: Day 1: no data", "degraded: Day 3: 3 of 4 passed"]);
  // The healthy day and the day without words stay out of the tab order and out of the accessibility tree.
  assert.equal([...html.matchAll(/<span data-status="\w+" aria-hidden="true"/g)].length, 2);
  // Its hint shows on keyboard focus as on hover, and on any focus (a tap) only where there is no hover.
  assert.match(html, /group-focus-visible\/bucket:visible/);
  assert.match(html, /\[@media\(hover:none\)\]:group-focus\/bucket:visible/);
  // A reachable bar is 44px tall to a finger, and no wider.
  assert.match(html, /pointer-coarse:after:h-11/);
});

test("an UptimeValue takes the color of the uptime, and shows its empty text without one", () => {
  const status = (percent: number | null) =>
    renderToStaticMarkup(
      <UptimeValue percent={percent} empty="—">
        {String(percent)}
      </UptimeValue>,
    ).match(/data-status="([^"]+)"/)?.[1];
  assert.deepEqual([100, 99.5, 98, null].map(status), ["up", "degraded", "down", "none"]);
  assert.match(renderToStaticMarkup(<UptimeValue percent={null} empty="—" />), />—<\/span>$/);
});

test("a QrCode draws uqr's matrix as one path on white, named as an image", () => {
  const html = renderToStaticMarkup(<QrCode value="https://example.com" label="QR code for the link" />);
  const size = encode("https://example.com", { ecc: "M", border: 4 }).size;
  assert.match(
    html,
    new RegExp(`^<svg[^>]*role="img"[^>]*aria-label="QR code for the link"[^>]*viewBox="0 0 ${size} ${size}"`),
  );
  assert.match(html, /<rect[^>]*class="fill-white"/);
  assert.match(html, /<path d="M\d+ \d+h1v1h-1z[^"]*" class="fill-black"/);
});

test("a TableHead is a column header unless it says it heads a row", () => {
  const html = renderToStaticMarkup(
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Plan</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableHead scope="row">Storage</TableHead>
        </TableRow>
      </TableBody>
    </Table>,
  );
  assert.match(html, /<th[^>]*scope="col"[^>]*>Plan<\/th>/);
  assert.match(html, /<th[^>]*scope="row"[^>]*>Storage<\/th>/);
});

test("a SortableHead marks its column's sort and links to the other direction", () => {
  const head = (direction?: "asc" | "desc") =>
    renderToStaticMarkup(
      <Table>
        <TableHeader>
          <TableRow>
            <SortableHead direction={direction} href="?sort=name" title="Sort">
              Name
            </SortableHead>
          </TableRow>
        </TableHeader>
      </Table>,
    );
  assert.match(head("asc"), /<th[^>]*aria-sort="ascending"><a[^>]*href="\?sort=name"[^>]*>Name<svg/);
  // The words on what the click does are the theme's tooltip, not a native title.
  assert.doesNotMatch(head("asc"), /title=/);
  assert.match(head("desc"), /aria-sort="descending"/);
  assert.match(head(), /aria-sort="none"/);
  assert.match(head("asc"), /lucide-arrow-up/);
  assert.match(head(), /lucide-chevrons-up-down/);
  // With the router's link as the render element, the arrow goes inside that link.
  const link = renderToStaticMarkup(
    <SortableHead direction="desc" render={<a href="/list?sort=name" />}>
      Name
    </SortableHead>,
  );
  assert.match(link, /<a[^>]*href="\/list\?sort=name"[^>]*>Name<svg[^>]*lucide-arrow-down/);
});

test("a PricingCard reads the original price out before striking it", () => {
  const html = renderToStaticMarkup(
    <PricingCard name="Team" price="$9" discount="25% off" originalPrice="$12" originalPriceLabel="Original price" />,
  );
  assert.match(html, /25% off/);
  assert.match(html, /<span class="sr-only">Original price <\/span><s>\$12<\/s>/);
  assert.doesNotMatch(renderToStaticMarkup(<PricingCard name="Team" price="$9" />), /pricing-card-discount/);
});

test("a Banner is a status unless told to interrupt, and its close button carries the name it is given", () => {
  const html = renderToStaticMarkup(
    <Banner tone="warning">
      <BannerText>Maintenance on Sunday</BannerText>
      <BannerClose label="Dismiss" />
    </Banner>,
  );
  assert.match(html, /^<div data-slot="banner" data-variant="strip" data-tone="warning" role="status"/);
  // The close button's ×, drawn inline rather than from lucide-react.
  assert.match(html, /<button[^>]*><svg[^>]*aria-hidden="true"[^>]*><path d="M18 6 6 18"/);
  const panel = renderToStaticMarkup(
    <Banner variant="panel" tone="success">
      <BannerText>
        <BannerDot />
        All systems operational
      </BannerText>
    </Banner>,
  );
  assert.match(panel, /class="[^"]*rounded-panel[^"]*bg-success\/8[^"]*border-success\/40/);
  assert.match(panel, /<span data-slot="banner-dot" aria-hidden="true"/);
  assert.match(html, /<button[^>]*aria-label="Dismiss"/);
  assert.doesNotMatch(html, /title=/);
  assert.match(renderToStaticMarkup(<Banner role="alert">Sending is paused</Banner>), /role="alert"/);
});

test("a CodeBlock without a title is a region only when it is named, and puts its code in one code element", () => {
  const plain = renderToStaticMarkup(<CodeBlock>ls</CodeBlock>);
  assert.match(plain, /<pre[^>]*tabindex="0"[^>]*><code>ls<\/code><\/pre>/);
  assert.doesNotMatch(plain, /role="region"|<button/);
  const named = renderToStaticMarkup(<CodeBlock aria-label="Request">ls</CodeBlock>);
  assert.match(named, /<pre[^>]*role="region" aria-label="Request"/);
});

test("a CodeBlock's action takes a column beside untitled code, so a long line never scrolls under it", () => {
  const action = <button type="button">Copy</button>;
  const untitled = renderToStaticMarkup(
    <CodeBlock aria-label="Request" action={action}>
      ls
    </CodeBlock>,
  );
  const classes = (html: string) =>
    (html.match(/^<div data-slot="code-block" class="([^"]*)"/)?.[1] ?? "")
      .replaceAll("&gt;", ">")
      .replaceAll("&amp;", "&")
      .split(" ");
  const root = classes(untitled);
  assert.ok(root.includes("grid") && root.includes("grid-cols-[minmax(0,1fr)_auto]"));
  assert.ok(!root.includes("[&>button]:absolute"));
  assert.match(untitled, /<\/pre><button/);
  assert.doesNotMatch(untitled, /<pre[^>]*class="[^"]*pr-11/);
  // With a title the action sits in the title line's corner, over no code.
  const titled = renderToStaticMarkup(
    <CodeBlock title="Terminal" action={action}>
      ls
    </CodeBlock>,
  );
  const titledRoot = classes(titled);
  assert.ok(titledRoot.includes("[&>button]:absolute") && !titledRoot.includes("grid"));
  // Without an action nothing changes: the code fills the block.
  assert.doesNotMatch(renderToStaticMarkup(<CodeBlock>ls</CodeBlock>), /grid-cols/);
});

test("the page and list pieces render the elements their outline needs", () => {
  const header = renderToStaticMarkup(
    <PageHeader sticky>
      <PageHeaderBack href="/mailboxes">Mailboxes</PageHeaderBack>
      <PageHeaderTitle>hello@example.com</PageHeaderTitle>
    </PageHeader>,
  );
  assert.match(header, /^<header data-slot="page-header" data-sticky="true"[^>]*class="[^"]*sticky top-0/);
  assert.match(header, /<a[^>]*href="\/mailboxes"[^>]*><svg[^>]*aria-hidden="true"[^>]*>.*<\/svg>Mailboxes<\/a>/);
  assert.match(header, /<h1 data-slot="page-header-title"/);

  const empty = renderToStaticMarkup(
    <EmptyState>
      <EmptyStateTitle render={<h1 />}>Page not found</EmptyStateTitle>
    </EmptyState>,
  );
  assert.match(empty, /<h1 data-slot="empty-state-title"/);

  const list = renderToStaticMarkup(
    <DescriptionList>
      <DescriptionItem label="Host">mail.example.com</DescriptionItem>
      <DescriptionItem>
        <DescriptionDetails action={<button type="button">Copy</button>}>key</DescriptionDetails>
      </DescriptionItem>
    </DescriptionList>,
  );
  assert.match(list, /^<dl[^>]*><div[^>]*><dt[^>]*>Host<\/dt><dd[^>]*>mail.example.com<\/dd><\/div>/);
  assert.match(list, /<dd[^>]*><span[^>]*>key<\/span><span data-slot="description-action"[^>]*><button/);

  const stats = renderToStaticMarkup(
    <StatGrid>
      <Stat label="Sent" value="12">
        <StatDelta direction="up" tone="success">
          +2
        </StatDelta>
      </Stat>
    </StatGrid>,
  );
  assert.match(stats, /^<dl[^>]*><div[^>]*><dt[^>]*>Sent<\/dt><dd[^>]*>12<\/dd><dd[^>]*><svg[^>]*aria-hidden="true"/);

  const timeline = renderToStaticMarkup(
    <Timeline aria-label="Updates">
      <TimelineItem tone="success">
        <TimelineTime dateTime="2026-11-14T04:10:00Z">04:10</TimelineTime>
      </TimelineItem>
    </Timeline>,
  );
  assert.match(timeline, /^<ol data-slot="timeline"[^>]*aria-label="Updates"><li[^>]*data-tone="success"/);
  assert.match(timeline, /<time data-slot="timeline-time"[^>]*="2026-11-14T04:10:00Z">04:10<\/time>/);

  assert.match(
    renderToStaticMarkup(<ItemListRow render={<a href="/tickets/1" />}>Ticket</ItemListRow>),
    /^<a href="\/tickets\/1" data-slot="item-list-row"[^>]*>Ticket<\/a>$/,
  );
  assert.match(
    renderToStaticMarkup(
      <KbdCombo>
        <Kbd>⌘</Kbd>
        <Kbd>K</Kbd>
      </KbdCombo>,
    ),
    /^<kbd data-slot="kbd-combo"[^>]*><kbd data-slot="kbd"[^>]*>⌘<\/kbd><kbd/,
  );
  assert.match(renderToStaticMarkup(<SkipLink href="#main">Skip to content</SkipLink>), /focus:translate-y-0/);
});

test("useModifierKey knows no platform on the server", () => {
  let seen: string | null | undefined;
  function Probe() {
    seen = useModifierKey();
    return null;
  }
  renderToStaticMarkup(<Probe />);
  assert.equal(seen, null);
});

test("useModifierKey renders the request's platform on the server under ModifierKeyProvider", () => {
  const seen: (string | null)[] = [];
  function Probe() {
    seen.push(useModifierKey());
    return null;
  }
  const mac =
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
  const windows =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
  renderToStaticMarkup(
    <ModifierKeyProvider userAgent={mac}>
      <Probe />
    </ModifierKeyProvider>,
  );
  renderToStaticMarkup(
    <ModifierKeyProvider userAgent={windows}>
      <Probe />
    </ModifierKeyProvider>,
  );
  renderToStaticMarkup(
    <ModifierKeyProvider userAgent={null}>
      <Probe />
    </ModifierKeyProvider>,
  );
  assert.deepEqual(seen, ["meta", "control", null]);
});

test("PageHeaderActions wrap by default, and keep one scrolling line with scroll, on any element given through render", () => {
  const wrapped = renderToStaticMarkup(
    <PageHeaderActions>
      <button type="button">Export</button>
    </PageHeaderActions>,
  );
  assert.match(wrapped, /^<div data-slot="page-header-actions" class="[^"]*flex-wrap/);
  assert.doesNotMatch(wrapped, /overflow-x-auto|data-scroll/);

  const scrolling = renderToStaticMarkup(
    <PageHeaderActions scroll render={<section aria-label="Actions" />}>
      <button type="button">Export</button>
    </PageHeaderActions>,
  );
  assert.match(scrolling, /^<section [^>]*data-slot="page-header-actions" data-scroll="true" class="[^"]*flex-nowrap/);
  assert.match(scrolling, /overflow-x-auto/);
  assert.doesNotMatch(scrolling, /flex-wrap/);
  assert.match(scrolling, /aria-label="Actions"/);
});

test("a SkipLink casts its shadow only while it has the focus", () => {
  const html = renderToStaticMarkup(<SkipLink href="#main">Skip to content</SkipLink>);
  const classes = html.match(/class="([^"]*)"/)![1]!.split(" ");
  assert.ok(classes.includes("focus:shadow-popover"));
  assert.ok(!classes.includes("shadow-popover"), "no shadow while it waits above the edge");
});

test("a DescriptionList stacks each value under its name, or lines its rows with the values in one column", () => {
  const list = (variant: "default" | "panel" | "stacked" | "lined") =>
    renderToStaticMarkup(
      <DescriptionList variant={variant}>
        <DescriptionItem label="Host">mail.example.com</DescriptionItem>
        <DescriptionItem label="Port">993</DescriptionItem>
      </DescriptionList>,
    );
  const stacked = list("stacked");
  assert.match(stacked, /^<dl data-slot="description-list" data-variant="stacked"/);
  assert.match(
    stacked,
    /<div data-slot="description-item" class="[^"]*group-data-\[variant=stacked\]\/description-list:flex-col/,
  );
  const lined = list("lined");
  assert.match(
    lined,
    /^<dl[^>]*data-variant="lined"[^>]*class="[^"]*grid-cols-\[fit-content\(40%\)_minmax\(0,1fr\)\][^"]*max-sm:grid-cols-1/,
  );
  // The bare list and the panel cap the names' column too, and put each value under its name on a phone.
  for (const variant of ["default", "panel"] as const) {
    assert.match(
      list(variant),
      /^<dl[^>]*class="[^"]*grid-cols-\[fit-content\(40%\)_minmax\(0,1fr\)\][^"]*max-sm:grid-cols-1/,
    );
  }
  assert.match(lined, /group-data-\[variant=lined\]\/description-list:grid-cols-subgrid/);
  assert.match(lined, /group-data-\[variant=lined\]\/description-list:border-t/);
  assert.equal(lined.match(/<dt/g)?.length, 2);
});

test("PricingPrice renders the card's price on its own, and the card renders it unchanged", () => {
  const html = renderToStaticMarkup(
    <PricingPrice
      price="$9"
      period="per mailbox / month"
      discount="25% off"
      originalPrice="$12"
      originalPriceLabel="Original price"
      size="sm"
    />,
  );
  assert.match(html, /^<div data-slot="pricing-price" data-size="sm"/);
  assert.match(html, /<p data-slot="pricing-card-price"[^>]*><span class="[^"]*text-xl[^"]*">\$9<\/span>/);
  assert.match(html, /<span class="sr-only">Original price <\/span><s>\$12<\/s>/);
  assert.doesNotMatch(html, /data-slot="marker"/);
  // The featured price is marked for the page to style, and draws no highlighter band itself.
  const highlighted = renderToStaticMarkup(<PricingPrice price="$9" highlight />);
  assert.match(highlighted, /^<div data-slot="pricing-price" data-size="default" data-highlight="true"/);
  assert.doesNotMatch(highlighted, /data-slot="marker"/);

  const card = renderToStaticMarkup(
    <PricingCard name="Team" price="$9" icon={<svg data-icon="" />} discount="25% off" />,
  );
  assert.match(
    card,
    /<div data-slot="pricing-card-header"[^>]*><div data-slot="pricing-card-icon"[^>]*><svg data-icon=""><\/svg><\/div>/,
  );
  assert.match(
    card,
    /<div data-slot="pricing-price" data-size="default" class="grid gap-3"><p data-slot="pricing-card-price"/,
  );
  assert.match(card, /font-display[^"]*text-section/);
  assert.doesNotMatch(renderToStaticMarkup(<PricingCard name="Team" price="$9" />), /pricing-card-icon/);
});

test("a Bento renders on the server as a list of tiles, a wide tile spanning two columns from sm", () => {
  const html = renderToStaticMarkup(
    <Bento render={<ul role="list" />}>
      <BentoTile wide render={<li />}>
        <BentoTitle>Undo</BentoTitle>
        <BentoDescription>Take it back.</BentoDescription>
        <BentoVisual aria-hidden="true">Sent</BentoVisual>
      </BentoTile>
      <BentoTile render={<li />}>
        <BentoTitle render={<h4 />}>Search</BentoTitle>
      </BentoTile>
    </Bento>,
  );
  assert.match(html, /^<ul role="list" data-slot="bento" class="[^"]*sm:grid-cols-2[^"]*lg:grid-cols-3/);
  assert.match(html, /<li data-slot="bento-tile" data-wide="true" class="[^"]*sm:col-span-2/);
  assert.match(html, /<h3 data-slot="bento-title"[^>]*>Undo<\/h3>/);
  // The visual is a lit panel whose content fades out where the panel cuts it.
  assert.match(
    html,
    /<div data-slot="bento-visual" class="[^"]*bg-lit[^"]*" aria-hidden="true"><div class="[^"]*mask-b-from[^"]*">Sent<\/div><\/div>/,
  );
  assert.match(html, /<li data-slot="bento-tile" class="(?![^"]*col-span)[^"]*"><h4 data-slot="bento-title"/);
  assert.equal(html.match(/<li /g)?.length, 2);
  // Outside a list a tile is an article, and the wall a div.
  assert.match(
    renderToStaticMarkup(
      <Bento>
        <BentoTile>Alone</BentoTile>
      </Bento>,
    ),
    /^<div data-slot="bento"[^>]*><article data-slot="bento-tile" class="[^"]*">Alone<\/article><\/div>$/,
  );
});

test("a ClipTrack shares the lane by length, marks the selected clip and fills a clip's bar by its progress", () => {
  const html = renderToStaticMarkup(
    <ClipTrack aria-label="Shots">
      <ClipTrackRuler total={20} ticks={[0, 10, 20]} format={(time) => `${time}s`} />
      <ClipTrackLane>
        <ClipTrackItem length={5}>
          <ClipTrackClip selected tone="success" render={<button type="button" aria-pressed="true" />}>
            01 Window
          </ClipTrackClip>
        </ClipTrackItem>
        <ClipTrackItem length={15}>
          <ClipTrackClip tone="current" progress={1.4}>
            02 Glass
          </ClipTrackClip>
        </ClipTrackItem>
      </ClipTrackLane>
      <ClipTrackPlayhead position={25} total={20} />
    </ClipTrack>,
  );
  assert.match(html, /^<div role="group" data-slot="clip-track"[^>]*aria-label="Shots"/);
  assert.match(html, /<div aria-hidden="true" data-slot="clip-track-ruler"/);
  assert.match(html, /style="left:50%">10s<\/span>/);
  assert.match(html, /data-edge="end" style="right:0">20s<\/span>/);
  assert.match(html, /<ol role="list" data-slot="clip-track-lane"/);
  // Each clip takes exactly its share of the width, so its edge sits on its start time on the ruler.
  assert.match(html, /<li data-slot="clip-track-item" class="[^"]*" style="flex:5 1 0px">/);
  assert.match(html, /style="flex:15 1 0px"/);
  // render hands the clip's look to the page's button, with the bar inside it.
  assert.match(
    html,
    /<button type="button" aria-pressed="true" data-slot="clip-track-clip" data-selected="true" class="[^"]*border-signal[^"]*">01 Window<span aria-hidden="true" data-slot="clip-track-bar"[^>]*style="transform:scaleX\(1\)"><\/span><\/button>/,
  );
  // Progress past the end is a full bar, and a playhead past the end sits at the end.
  assert.match(
    html,
    /<div data-slot="clip-track-clip" class="[^"]*--clip-bar:var\(--signal\)[^"]*">02 Glass<span[^>]*scaleX\(1\)/,
  );
  assert.match(
    html,
    /<span aria-hidden="true" data-slot="clip-track-playhead" class="[^"]*" style="left:100%"><\/span><\/div>$/,
  );
  assert.doesNotMatch(html, /<script/);
});

test("clipTrackMinWidth keeps the shortest clip 48px wide without bending the time scale", () => {
  assert.equal(clipTrackMinWidth([5, 3, 5, 2, 5]), 480);
  assert.equal(clipTrackMinWidth([1, 60], 40), 2440);
  assert.equal(clipTrackMinWidth([0, 10]), 48);
  assert.equal(clipTrackMinWidth([]), 0);
});

test("a NotFound is a main with the mark first, or the page's own element, and leaves the mark out when asked", () => {
  const plain = renderToStaticMarkup(
    <NotFound>
      <NotFoundTitle>Gone</NotFoundTitle>
    </NotFound>,
  );
  assert.match(plain, /^<main data-slot="not-found"[^>]*><svg[^>]*>.*<\/svg><h1[^>]*>Gone<\/h1><\/main>$/s);

  const own = renderToStaticMarkup(
    <NotFound render={<section aria-label="Lost" />}>
      <NotFoundTitle>Gone</NotFoundTitle>
    </NotFound>,
  );
  assert.doesNotMatch(own, /<main/);
  assert.match(
    own,
    /^<section(?=[^>]*aria-label="Lost")(?=[^>]*data-slot="not-found")[^>]*><svg[^>]*>.*<\/svg><h1[^>]*>Gone<\/h1><\/section>$/s,
  );

  const bare = renderToStaticMarkup(
    <NotFound mark={false} render={<section />}>
      <NotFoundTitle>Gone</NotFoundTitle>
    </NotFound>,
  );
  assert.doesNotMatch(bare, /<svg/);
  assert.match(bare, /^<section data-slot="not-found"[^>]*><h1[^>]*>Gone<\/h1><\/section>$/);
  assert.doesNotMatch(renderToStaticMarkup(<NotFound mark={false} />), /<svg/);
});

test("a product's favicon is its ProductMark on a light tab strip and the glyph alone, nearly full size, on a dark one", () => {
  const products: Product[] = ["mail", "console", "developers", "status", "doppel", "takeone", "nodus"];
  for (const product of products) {
    const svg = productFaviconSvg(product);
    const [, light, dark] = /<g class="light">(.*)<\/g><g class="dark" (.*)<\/g><\/svg>$/.exec(svg) ?? [];
    assert.ok(light && dark, product);
    assert.match(svg, /@media \(prefers-color-scheme:dark\)\{\.light\{display:none\}\.dark\{display:inline\}\}/);
    // The light drawing is the component's own, at its place and weight, cropped to a circle.
    const paths = (markup: string) => [...markup.matchAll(/<path d="([^"]+)"/g)].map((match) => match[1]);
    const group = (markup: string) =>
      /<g transform="([^"]+)" fill="none" stroke-width="([^"]+)"/.exec(markup)?.slice(1);
    const mark = renderToStaticMarkup(<ProductMark product={product} />);
    assert.deepEqual(paths(light), paths(mark), product);
    assert.deepEqual(group(light), group(mark), product);
    assert.match(light, /^<circle cx="24" cy="24" r="24" fill="#141412"\/>/);
    // The dark drawing has no tile, the same paths, and spans 44 of the 48px on its long side, stroke included.
    assert.doesNotMatch(dark, /<circle|<rect/);
    assert.deepEqual(paths(dark), paths(mark), product);
    const placed =
      /^transform="translate\(([-\d.]+) ([-\d.]+)\) scale\(([\d.]+)\)" fill="none" stroke-width="([\d.]+)"/.exec(dark);
    assert.ok(placed, product);
    const [x, y, scale, stroke] = placed.slice(1).map(Number) as [number, number, number, number];
    assert.ok(Math.abs(stroke * scale - 4.4) < 0.01, product);
    assert.ok(scale > 1.9, `${product} is drawn at ${scale}`);
    // Centered: the offsets put the middle of the 20px grid's drawn box at the canvas's center, within rounding.
    assert.ok(x > -1 && y > -1 && x < 6 && y < 6, product);
  }
});

test("a LoadingState is a centered live region with the spinner before its words", () => {
  const block = renderToStaticMarkup(<LoadingState>Loading mailboxes…</LoadingState>);
  assert.match(block, /^<div data-slot="loading-state" data-variant="default" role="status" aria-live="polite"/);
  assert.match(block, /class="[^"]*items-center[^"]*justify-center[^"]*flex-1 flex-col/);
  assert.match(
    block,
    /<span data-slot="spinner" aria-hidden="true"[^>]*><\/span><span[^>]*>Loading mailboxes…<\/span><\/div>$/,
  );

  const row = renderToStaticMarkup(
    <LoadingState variant="compact" className="py-3">
      Searching…
    </LoadingState>,
  );
  assert.match(row, /data-variant="compact"/);
  assert.match(row, /class="[^"]*justify-center[^"]*gap-2 px-4[^"]* py-3"/);
  assert.doesNotMatch(row, /py-6/);
  assert.doesNotMatch(row, /flex-col/);
});
