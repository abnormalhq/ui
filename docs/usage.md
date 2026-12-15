# Using the registry

How a project adds the registry, the theme, the fonts and its first components, and how the interactive items behave.

The overview, design guide and item pages offer install commands for pnpm, npm, modern Yarn (with `yarn dlx`) and Bun.
Choose one above any command. Copy uses the visible command, including every item in a multi-item install. The site saves
this choice in local storage when available. The static HTML and Markdown use pnpm by default.

Each item page links to the registry JSON and has direct links to installation and usage. Where a component declares
props in its source, `#props` lists their types, required or optional status and parameter defaults. Conditional props
stay together in TypeScript unions. The Markdown includes the same reference. Check the source for inherited props,
imported aliases, mapped types and runtime behavior.

Add the registry to the project's `components.json`:

```json
{
  "registries": {
    "@abnormal": "https://ui.abnormalhq.com/r/{name}.json"
  }
}
```

Projects import their own code through a `~` alias for the source root, never through `../`. Point tsconfig's `paths` at it (`"~/*": ["./src/*"]`) and give `components.json` the same aliases, so the CLI writes each item's imports that way:

```json
{
  "aliases": {
    "components": "~/components",
    "ui": "~/components/ui",
    "lib": "~/lib",
    "utils": "~/lib/utils",
    "hooks": "~/hooks"
  }
}
```

Items are written with `@/lib/utils` and `@/components/ui/*`, the paths the CLI rewrites to a project's aliases, so an installed copy matches the registry byte for byte. The `eslint-plugin` item's `abnormal/no-parent-imports` keeps `../` out.

Install the theme, and import it once right after Tailwind in the project's CSS entry, with UI SDK's layer before both:

```bash
pnpm dlx shadcn@latest add @abnormal/theme
```

```css
@import "@ui-sdk/core/layer.css";
@import "tailwindcss";
@import "./abnormal.css";
```

The interactive items are built on [UI SDK](https://github.com/vercel-labs/ui) (`@ui-sdk/react` and `@ui-sdk/core`, pinned to one exact beta). `layer.css` declares its `ui-sdk` layer ahead of every other, so anything a project writes wins over its few defaults, and it carries the rules server-rendered markup needs before the page hydrates. Menus, popovers, selects, tooltips and dialogs open in the browser's top layer and render in place: there is no portal and no z-index to manage. A part takes another element through `render` (`<DialogTrigger render={<Button />}>`), and its state is a plain attribute (`data-open`, `data-closed`, `data-checked`, `data-pressed`, `data-selected`, `data-highlighted`, `data-disabled`), styled with Tailwind's `data-open:` and the like. A page with a Content Security Policy that uses nonces sets `<meta property="csp-nonce" nonce="…">` so the style sheets the parts write carry the nonce.

The theme is written on `<html data-theme="light|dark">`, and follows the system preference until a script has written it. The `dark:` variant follows the same rule as the tokens, so a page with JavaScript off still gets matching `dark:` utilities on a dark system.

The ink shell: a product's navigation column, or the frame around its content, can be the brand ink in both themes, with the content a sheet of paper set into it. Put `ink` on that element and everything inside takes the dark values whatever the page's theme; `dark:` utilities still follow the page, not the shell. `bg-ink` is the color of the frame itself. Paper inside the shell is a sibling of the `ink` element, not a descendant of it.

Fonts: projects on `next/font` set `--font-manrope`, `--font-bricolage` and `--font-plex-mono`, and the theme picks them up. Other projects install `@abnormal/fonts`, import `abnormal-fonts.css` after the theme, and copy the woff2 files from `https://ui.abnormalhq.com/fonts/` into `public/fonts/`: a registry item can only carry text. The editorial serif of the public pages (`font-serif`: Newsreader and Noto Serif SC) comes from npm instead: the `fonts` item installs `@fontsource-variable/newsreader` and `@fontsource-variable/noto-serif-sc` and `abnormal-fonts.css` imports them, so the Chinese half downloads only the unicode-range slices a page uses. A `next/font` project that does not import `abnormal-fonts.css` adds the two packages and imports `@fontsource-variable/newsreader/opsz.css` and `@fontsource-variable/noto-serif-sc/wght.css` in its global CSS (or sets `--font-newsreader` and `--font-noto-serif-sc` from `next/font`); without either, `font-serif` falls back to the system serif.

Then install components, which bring their own dependencies:

```bash
pnpm dlx shadcn@latest add @abnormal/button @abnormal/dialog
```
