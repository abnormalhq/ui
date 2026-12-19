import { parse } from "content-type";
import MIMEType from "whatwg-mimetype";
import registry from "~/registry.json" with { type: "json" };

/**
 * Serves the exported files and renders nothing. Static assets can't vary on a request header, so the
 * pages come through here to pick their Markdown file on `Accept: text/markdown` and to carry `Link`.
 * Everything else, /r and /_next included, never reaches this code (see run_worker_first in wrangler.jsonc).
 */
type Env = { ASSETS: { fetch: typeof fetch } };

const names = registry.items.map(({ name }) => name);

const alternate = (path: string) => `<${path}>; rel="alternate"; type="text/markdown"`;
/** Every page points at the llms.txt index, as the website's pages do. */
const llms = `</llms.txt>; rel="describedby"; type="text/plain"`;

const componentPage = (name: string) => ({
  markdown: `/md/components/${name}.md`,
  link: [alternate(`/md/components/${name}.md`), llms].join(", "),
});

const pages = new Map<string, { markdown: string; link: string }>(
  names.flatMap((name) => {
    const page = componentPage(name);
    return [[`/components/${name}`, page] as const, [`/zh/components/${name}`, page] as const];
  }),
);

const designPage = {
  markdown: "/md/design.md",
  link: [alternate("/md/design.md"), llms].join(", "),
};
pages.set("/design", designPage);
pages.set("/zh/design", designPage);

const galleryPage = {
  markdown: "/md/gallery.md",
  link: [alternate("/md/gallery.md"), llms].join(", "),
};
pages.set("/gallery", galleryPage);
pages.set("/zh/gallery", galleryPage);

const overviewPage = {
  markdown: "/md/index.md",
  link: [
    alternate("/md/index.md"),
    llms,
    `</r/registry.json>; rel="describedby"; type="application/json"`,
    ...names.map((name) => `</components/${name}>; rel="item"; type="text/html"`),
  ].join(", "),
};
pages.set("/", overviewPage);
pages.set("/zh", overviewPage);

type MediaRange = { type: string; params: string[]; q: number };

function parseAccept(accept: string | null): MediaRange[] {
  const ranges: MediaRange[] = [];
  if (!accept) return ranges;
  for (let start = 0; start < accept.length;) {
    // Stop at the next unquoted comma and keep explicit empty values (q= has weight zero).
    const { type, parameters, index } = parse(accept, { comma: true, start });
    const fields = Object.entries(parameters);
    // Order only matters across the q boundary. MIMEType preserves numeric names in wire order,
    // but drops malformed fields such as charset=. Keep the original fields if that would lose one.
    const ordered =
      parameters.q !== undefined && fields.length > 1
        ? MIMEType.parse(accept.slice(start, index))?.parameters
        : undefined;
    const params: string[] = [];
    for (const [name, value] of ordered?.size === fields.length ? ordered : fields) {
      if (name === "q") break; // Later parameters are accept extensions.
      params.push(name + "=" + value.toLowerCase());
    }
    ranges.push({ type, params, q: Number(parameters.q ?? 1) });
    start = index + 1;
  }
  return ranges;
}

/**
 * The weight a range gives our response. Both responses are charset=utf-8, so ranges with other parameters do not
 * match; a range with parameters is more specific than one without (RFC 9110) and wins.
 */
function weightOf(ranges: MediaRange[], type: string): number | undefined {
  const matching = ranges.filter((range) => range.type === type && range.params.every((p) => p === "charset=utf-8"));
  return (matching.find((range) => range.params.length > 0) ?? matching[0])?.q;
}

/**
 * The same rules as the website's negotiation. Markdown is only considered when text/markdown is spelled out, so
 * requests with only wildcards still get HTML. HTML takes the weight of the most specific matching range, a
 * wildcard when nothing names it; on a tie Markdown wins, since browsers never send text/markdown.
 */
function wantsMarkdown(request: Request) {
  const ranges = parseAccept(request.headers.get("Accept"));
  const markdown = weightOf(ranges, "text/markdown") ?? 0;
  const html = weightOf(ranges, "text/html") ?? weightOf(ranges, "text/*") ?? weightOf(ranges, "*/*") ?? 0;
  return markdown > 0 && markdown >= html;
}

const worker = {
  async fetch(request: Request, env: Env) {
    const url = new URL(request.url);
    const page = pages.get(url.pathname);
    if (!page) return env.ASSETS.fetch(request);

    const asset = await env.ASSETS.fetch(
      wantsMarkdown(request) ? new Request(new URL(page.markdown, url), request) : request,
    );
    const response = new Response(asset.body, asset);
    response.headers.set("Link", page.link);
    response.headers.append("Vary", "Accept");
    return response;
  },
};

export default worker;
