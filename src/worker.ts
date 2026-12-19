import { wantsMarkdown } from "~/lib/accept.ts";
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

const worker = {
  async fetch(request: Request, env: Env) {
    const url = new URL(request.url);
    const page = pages.get(url.pathname);
    if (!page) return env.ASSETS.fetch(request);

    const asset = await env.ASSETS.fetch(
      wantsMarkdown(request.headers.get("Accept")) ? new Request(new URL(page.markdown, url), request) : request,
    );
    const response = new Response(asset.body, asset);
    response.headers.set("Link", page.link);
    response.headers.append("Vary", "Accept");
    return response;
  },
};

export default worker;
