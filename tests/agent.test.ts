import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "vitest";
import { galleryTokensFromCss } from "~/gallery.ts";
import worker from "~/worker.ts";

const registry: { items: { name: string; title: string; files: { path: string }[] }[] } = JSON.parse(
  readFileSync("registry.json", "utf8"),
);
const names = registry.items.map(({ name }) => name);
const site = "https://ui.abnormalhq.com";

test("robots.txt allows crawling, declares content signals and points at the sitemap", () => {
  const robots = readFileSync("out/robots.txt", "utf8");
  assert.match(robots, /^User-agent: \*$/m);
  assert.match(robots, /^Allow: \/$/m);
  assert.match(robots, /^Content-Signal: search=yes, ai-input=yes, ai-train=no$/m);
  assert.ok(robots.split(/\r?\n/).includes(`Sitemap: ${site}/sitemap.xml`));
});

test("the sitemap lists the overview, family guide, gallery and every component page", () => {
  const urls = [...readFileSync("out/sitemap.xml", "utf8").matchAll(/<loc>(.+?)<\/loc>/g)].map((match) => match[1]);
  const paths = ["", "/design", "/gallery", ...names.map((name) => `/components/${name}`)];
  assert.deepEqual(
    urls.toSorted(),
    [...paths.map((path) => `${site}${path}`), ...paths.map((path) => `${site}/zh${path}`)].toSorted(),
  );
  const sitemap = readFileSync("out/sitemap.xml", "utf8");
  assert.ok(sitemap.includes(`hreflang="zh-CN" href="${site}/zh/design"`));
  assert.ok(sitemap.includes(`hreflang="en" href="${site}/design"`));
});

test("the pages in the sitemap can be indexed", () => {
  for (const file of ["index", "design", "gallery", ...names.map((name) => `components/${name}`)]) {
    assert.doesNotMatch(readFileSync(`out/${file}.html`, "utf8"), /<meta name="robots"/, file);
  }
  for (const file of ["zh", "zh/design", "zh/gallery", ...names.map((name) => `zh/components/${name}`)]) {
    assert.doesNotMatch(readFileSync(`out/${file}.html`, "utf8"), /<meta name="robots"/, file);
  }
});

test("the overview Markdown links every item's Markdown and the registry", () => {
  const markdown = readFileSync("out/md/index.md", "utf8");
  assert.ok(markdown.startsWith("# Abnormal UI\n"));
  assert.ok(markdown.includes(`${site}/r/registry.json`));
  for (const name of names) assert.ok(markdown.includes(`(${site}/md/components/${name}.md)`), name);
});

test("llms.txt follows the format and links every item's Markdown, the registry and the overview", () => {
  const text = readFileSync("out/llms.txt", "utf8");
  assert.match(text, /^# Abnormal UI\n\n> /);
  assert.ok(text.includes(`(${site}/r/registry.json)`));
  assert.ok(text.includes(`(${site}/md/index.md)`));
  for (const name of names) assert.ok(text.includes(`(${site}/md/components/${name}.md)`), name);
});

test("each item's Markdown has its install command and its demo's source", () => {
  for (const { name, title } of registry.items) {
    const markdown = readFileSync(`out/md/components/${name}.md`, "utf8");
    assert.ok(markdown.startsWith(`# ${title}\n`), name);
    assert.ok(markdown.includes(`pnpm dlx shadcn@latest add @abnormal/${name}`), name);
    assert.ok(markdown.includes(readFileSync(`src/demos/${name}.tsx`, "utf8").trimEnd()), name);
    assert.equal(markdown.split("```").length % 2, 1, `${name} has unbalanced code fences`);
  }
});

test("each item's Markdown carries the source of every file it installs", () => {
  for (const { name, files } of registry.items) {
    const markdown = readFileSync(`out/md/components/${name}.md`, "utf8");
    for (const { path } of files)
      assert.ok(markdown.includes(readFileSync(path, "utf8").trimEnd()), `${name}: ${path}`);
  }
  // table brings table-row.ts, so its Markdown needs a heading per file.
  const table = readFileSync("out/md/components/table.md", "utf8");
  assert.ok(table.includes("## Source: table.tsx\n") && table.includes("## Source: table-row.ts\n"));
});

/** Runs the Worker against a stand-in for the assets binding that echoes the path it was asked for. */
async function request(path: string, accept?: string) {
  const asked: string[] = [];
  const ASSETS = {
    fetch: (async (input: Request) => {
      asked.push(new URL(input.url).pathname);
      return new Response("asset", { headers: { Vary: "Accept-Encoding" } });
    }) as typeof fetch,
  };
  const headers = accept ? { Accept: accept } : undefined;
  const response = await worker.fetch(new Request(`${site}${path}`, { headers }), { ASSETS });
  return { asked: asked[0], response };
}

test("the family guide has a discoverable Markdown alternate with the shared adoption contract", async () => {
  const html = readFileSync("out/design.html", "utf8");
  const markdown = readFileSync("out/md/design.md", "utf8");
  assert.match(html, /Interface guidelines/);
  assert.match(markdown, /@abnormal\/brand-mark/);
  assert.doesNotMatch(markdown, /@abnormal\/coast-art/);
  assert.match(markdown, /WorkspaceNavigation.*WorkspacePane/);
  assert.match(markdown, /density="compact"/);
  for (const file of ["out/md/index.md", "out/llms.txt"]) {
    assert.ok(readFileSync(file, "utf8").includes(`${site}/md/design.md`), file);
  }
  const response = await request("/design", "text/markdown");
  assert.equal(response.asked, "/md/design.md");
  assert.match(response.response.headers.get("Link")!, /\/md\/design\.md/);
});

const browser = "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8";

test("the gallery exports live examples and the active registry's token values", async () => {
  const html = readFileSync("out/gallery.html", "utf8");
  const markdown = readFileSync("out/md/gallery.md", "utf8");
  assert.match(html, /data-slot="button"/);
  for (const name of names) assert.ok(html.includes(`href="/components/${name}"`), name);
  // Background follows a semantic alias. Highlight inherits its light value in dark mode.
  for (const row of ["| `var(--background)` | #ffffff | #101010 |", "| `var(--highlight)` | #ffdf4a | #ffdf4a |"]) {
    assert.ok(markdown.includes(row), row);
  }
  assert.match(markdown, /`text-display-lg` — 3\.5rem \(56px\) \/ 1.2/);
  const response = await request("/gallery", "text/markdown");
  assert.equal(response.asked, "/md/gallery.md");
});

test("gallery CSS extraction parses top-level declarations independent of formatting", () => {
  const css = `
    /* braces } and semicolons ; in comments do not end a rule */
    :root {
      --paper: "warm; paper";
      --surface: var(--paper);
    }
    :root[data-theme="dark"] { --surface: #141412; }
    .ink { --surface: #bad; }
    @media (prefers-color-scheme: dark) {
      :root { --surface: #bad; }
      @theme inline { --color-hidden: var(--surface); }
    }
    @theme inline {
      /* a comment with { } ; */
      --color-surface: var(--surface);
      --text-body--line-height: 1.5;
      --text-body: 14px;
      --text-compact: "12px; compact";
      --text-compact--line-height: 1.25;
      @supports (display: grid) { --text-nested: 10px; }
    }
  `;

  assert.deepEqual(galleryTokensFromCss(css), {
    colors: [
      {
        name: "surface",
        reference: "var(--surface)",
        light: '"warm; paper"',
        dark: "#141412",
      },
    ],
    sizes: [
      { name: "text-body", size: "14px", leading: "1.5" },
      { name: "text-compact", size: '"12px; compact"', leading: "1.25" },
    ],
  });
});

test("gallery CSS extraction reports alias cycles", () => {
  assert.throws(
    () =>
      galleryTokensFromCss(
        ":root { --one: var(--two); --two: var(--one); } @theme inline { --color-cycle: var(--one); }",
      ),
    /Unresolved gallery color: --one/,
  );
});

for (const [accept, served] of [
  ["text/markdown", "/md/index.md"],
  ['text/markdown;q="0', "/"],
  ['text/markdown;charset="utf-16', "/"],
  ["text/markdown;q=1;0=", "/md/index.md"],
  ['text/markdown;q=1;0=""', "/md/index.md"],
  ['text/markdown;0="";q=1', "/"],
  ['text/markdown;q=0.5, text/html;q=1;5=""', "/"],
  ["text/markdown;q=abc, text/markdown;q=0.5", "/md/index.md"],
  ["text/markdown;q=2, text/html;q=0.5", "/"],
  ["text/markdown;q=0.5, text/html;q=2, */*;q=0.1", "/md/index.md"],
  ["text/markdown;q=1.001", "/"],
  ["text/markdown;q=0.1234", "/"],
  ["text/markdown;q=1e0", "/"],
  ["text/markdown;q=.5, text/html;q=.4", "/md/index.md"],
  ["text/markdown;q=0.001", "/md/index.md"],
  ["text/markdown;q=1.000", "/md/index.md"],
  ['text/markdown;q=0.5, text/html;q="1', "/md/index.md"],
  ['application/json;profile="a,text/markdown', "/"],
  ['text/markdown;charset="UTF\\-8"', "/md/index.md"],
  ["text/markdown;q=", "/"],
  ["text/markdown;charset=", "/"],
  ["text/markdown;charset=;q=1", "/"],
  ["text/markdown;q=1;charset=", "/md/index.md"],
  ["text/markdown;q = 0", "/"],
  ["not-a-media-type", "/"],
  ["not-a-media-type, text/markdown", "/md/index.md"],
  ['application/json;profile="a,text/markdown,b", text/html;q=0.8', "/"],
  ['application/json;profile="a;\\"b,text/markdown,c", text/html', "/"],
  ['text/html;profile="a,b;c", text/markdown;q=0.5', "/md/index.md"],
  ['text/markdown;q=0.2;ext="a,text/html,b", text/html;q=0.1', "/md/index.md"],
  // A numeric name before q constrains the response, but after q it is an extension.
  ["text/markdown;0=foo;q=1", "/"],
  ["text/markdown;q=1;0=foo", "/md/index.md"],
  ['text/markdown;q=0.5, text/html;5="a,b;c";q=1', "/md/index.md"],
  ['text/markdown;q=0.5, text/html;q=1;5="a,b;c"', "/"],
  ["TEXT/MARKDOWN", "/md/index.md"],
  ["text/markdown, text/html, */*", "/md/index.md"],
  ["text/html;q=0.5, text/markdown", "/md/index.md"],
  [browser, "/"],
  ["*/*", "/"],
  ["text/markdown;q=0.5, text/html", "/"],
  // A wildcard speaks for HTML when nothing names it.
  ["text/markdown;q=0.1, */*", "/"],
  ["text/markdown;q=0.5, text/*", "/"],
  ["text/markdown;q=0.5, */*;q=0.5", "/md/index.md"],
  ["text/markdown, */*;q=0.1", "/md/index.md"],
  // The most specific range wins: text/html over text/*, and text/* over */*.
  ["text/markdown;q=0.5, text/html;q=0.1, */*", "/md/index.md"],
  ["text/markdown;q=0.5, text/*;q=0.1, */*", "/md/index.md"],
  // Parameters: ours is charset=utf-8, a q after other parameters still counts, and the rest is accept-ext.
  ["text/markdown;charset=utf-8;q=0.1, */*", "/"],
  ["text/markdown;charset=utf-8, text/markdown;q=0", "/md/index.md"],
  ["text/markdown;charset=iso-8859-1", "/"],
  ["text/markdown;, text/html;q=0.9", "/md/index.md"],
  ["text/markdown;q=0", "/"],
  [undefined, "/"],
] as const) {
  test(`Accept: ${accept} on the overview serves ${served}`, async () => {
    assert.equal((await request("/", accept)).asked, served);
  });
}

test("a component page serves its own Markdown when asked for it", async () => {
  assert.equal((await request("/components/button", "text/markdown")).asked, "/md/components/button.md");
  assert.equal((await request("/components/button", browser)).asked, "/components/button");
  const link = (await request("/components/button")).response.headers.get("Link")!;
  assert.ok(link.includes(`</md/components/button.md>; rel="alternate"; type="text/markdown"`));
  assert.ok(link.includes(`</llms.txt>; rel="describedby"; type="text/plain"`));
});

test("Chinese pages keep their HTML paths and negotiate to the canonical English Markdown", async () => {
  const pages = [
    ["/zh", "/md/index.md"],
    ["/zh/design", "/md/design.md"],
    ["/zh/gallery", "/md/gallery.md"],
    ...names.map((name) => [`/zh/components/${name}`, `/md/components/${name}.md`] as const),
  ] as const;

  for (const [path, markdownPath] of pages) {
    const englishPath = path === "/zh" ? "/" : path.slice("/zh".length);
    const [english, chineseHtml, chineseMarkdown] = await Promise.all([
      request(englishPath),
      request(path, browser),
      request(path, "text/markdown"),
    ]);
    const canonicalLink = english.response.headers.get("Link");

    assert.equal(chineseHtml.asked, path, path);
    assert.equal(chineseMarkdown.asked, markdownPath, path);
    assert.equal(chineseHtml.response.headers.get("Link"), canonicalLink, path);
    assert.equal(chineseMarkdown.response.headers.get("Link"), canonicalLink, path);
    assert.equal(chineseHtml.response.headers.get("Vary"), "Accept-Encoding, Accept", path);
    assert.equal(chineseMarkdown.response.headers.get("Vary"), "Accept-Encoding, Accept", path);
  }
});

test("paths that aren't pages pass through untouched, whatever they accept", async () => {
  for (const path of [
    "/components/nope",
    "/components/button.txt",
    "/components/button/",
    "/zh/components/nope",
    "/zh/components/button.txt",
    "/zh/md/index.md",
    "/source/button.tsx",
    "/r/registry.json",
  ]) {
    const { asked, response } = await request(path, "text/markdown");
    assert.equal(asked, path);
    assert.equal(response.headers.get("Link"), null, path);
  }
});

test("Wrangler sends Chinese HTML pages to the Worker and component flight files to assets", () => {
  const workerFirst = readFileSync("wrangler.jsonc", "utf8").match(/"run_worker_first":\s*\[([\s\S]*?)\]/)?.[1] ?? "";
  for (const pattern of ['"/zh"', '"/zh/design"', '"/zh/gallery"', '"/zh/components/*"', '"!/zh/components/*.txt"']) {
    assert.ok(workerFirst.includes(pattern), pattern);
  }
});

test("pages say they vary on Accept in both representations and keep the asset's Vary", async () => {
  for (const accept of [browser, "text/markdown"]) {
    const { response } = await request("/components/button", accept);
    assert.equal(response.headers.get("Vary"), "Accept-Encoding, Accept");
  }
});

test("the overview's Link header points at the registry, its Markdown and every component page", async () => {
  const link = (await request("/")).response.headers.get("Link")!;
  assert.ok(link.includes(`</r/registry.json>; rel="describedby"; type="application/json"`));
  assert.ok(link.includes(`</md/index.md>; rel="alternate"; type="text/markdown"`));
  assert.ok(link.includes(`</llms.txt>; rel="describedby"; type="text/plain"`));
  for (const name of names) assert.ok(link.includes(`</components/${name}>; rel="item"`), name);
});

test("every path is served with nosniff, and the registry keeps its CORS and cache rules", () => {
  const rules = new Map(
    readFileSync("out/_headers", "utf8")
      .split(/\n(?=\S)/)
      .map((block) => {
        const [path = "", ...headers] = block.split("\n").map((line) => line.trim());
        return [path, headers.filter(Boolean)] as const;
      }),
  );
  assert.deepEqual(rules.get("/*"), ["X-Content-Type-Options: nosniff"]);
  assert.deepEqual(rules.get("/r/*"), ["Access-Control-Allow-Origin: *", "Cache-Control: public, max-age=300"]);
  assert.deepEqual(rules.get("/fonts/*"), ["Cache-Control: public, max-age=31536000, immutable"]);
});
