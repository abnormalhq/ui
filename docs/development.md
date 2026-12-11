# Development

Development pins Node.js 26.14.0 in `.node-version` and pnpm 12.26.0 in `packageManager`. `engines.node` remains the declared compatibility floor (`>=22.22.1`), not the development pin. `tests/toolchain.test.ts` validates dependency engine declarations; this rollout was exercised on Node 26.14.0.

Node 26 does not bundle Corepack. Install stable Corepack 0.36.0 into the selected Node installation, then use it to install the manager declared by `packageManager`.

```bash
nvm install 26.14.0
nvm use 26.14.0
npm install --global corepack@0.36.0
corepack enable
corepack install
pnpm --version # 12.26.0
pnpm install --frozen-lockfile
```

```bash
pnpm check
```

`pnpm check` runs Oxlint, the type check and the tests. `oxlint.config.ts` sets the rules the projects run on their installed copies: it extends `registry/lib/oxlint-next.mjs` (the ones `eslint-config-next` core-web-vitals and TypeScript turn on, so React's hooks and compiler rules and jsx-a11y), which the `eslint-plugin` item installs as `eslint/oxlint-next.mjs` for the projects to extend too, plus a few type-aware rules through `oxlint-tsgolint`, so a problem in an item fails here before a project reinstalls it. The `eslint-plugin` item's rules run in it as a JS plugin, and its CSS rule through `registry/lib/lint-css.mjs`, since Oxlint reads no CSS; the plugin's tests still drive ESLint's `Linter`, the API the rules are written against, and one test runs them through Oxlint. Oxfmt formats the repository (`pnpm format`, `pnpm format:check`). Commits run lint-staged (Oxlint and Oxfmt on the staged files) and commitlint, as in the website and mail, and Dependabot proposes dependency updates weekly.

GitHub's [supported-ecosystem documentation](https://docs.github.com/en/code-security/reference/supply-chain-security/supported-ecosystems-and-repositories) warns that pnpm 12's default two-document lockfile prevents dependency-graph alerts and security updates (version PRs still work). The [pnpm lockfile documentation](https://pnpm.io/lockfile) describes `pmOnFail: ignore` as the one-document option. In `pnpm-workspace.yaml` it keeps this lockfile to one document. It disables pnpm's manager self-bootstrap, so Corepack selects the manifest pin locally and `pnpm/action-setup` reads the same pin in CI.

Type checking uses TypeScript 7 (`typescript`), like the projects: `pnpm typecheck` runs its `tsc`, and `next build` type-checks through the same TypeScript 7 CLI, so items are checked by the same compiler here and in every project. TypeScript 7 has no stable JavaScript API yet, so the code that parses or compiles TypeScript itself (`src/notes.ts`, `tests/registry.test.ts`) imports `@typescript/typescript6`, the TypeScript 6 API compatibility package ([Microsoft's dual-package guidance](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/#running-side-by-side-with-typescript-6-0)). Dependabot ignores TypeScript major updates. `tsconfig.json` sets `useDefineForClassFields` to `true` explicitly, as the projects do: tsc and the tests already give class fields define semantics for ES2022, but Next.js's SWC reads only an explicit value and compiles them as assignments otherwise.

`pnpm test` builds the registry and the site, then runs Vitest (`vitest.config.mts`), which resolves tsconfig's path aliases (the registry's `@/` paths and the site's `~/`) and compiles `.tsx` the way a project would. Besides the static checks, `tests/server-render.test.tsx` renders items with no DOM, as a Server Component page would, and `tests/components*.test.tsx` mount the stateful ones in happy-dom, click them and press their keys (`components-layout` for tabs, accordions and the like, `components-pickers` for the fields that choose a value). `tests/types.check.tsx` is only type-checked: it pins props that must stay required, such as `closeLabel`, a landmark's `label`, a calendar's `locale` and the `thumbLabels` of a range slider.

The site at `ui.abnormalhq.com` is a Next.js app in `src/`. It renders each item from `registry/` directly, so a change shows up as soon as you save it. Every item needs a demo in `src/demos/<name>.tsx` and a place in `src/groups.ts`; `tests/site.test.ts` enforces both, and each demo's source is also the usage example on its page. The page also reads the item's source: the block comments at the top level become its design notes, and the `variants` of each `cva()` call become its variants table (`src/notes.ts`), so the reasoning in a comment reaches the page and the Markdown without being written twice.

```bash
pnpm dev
```

`pnpm build:registry` writes each item to `public/r/` (ignored by git). To try a change in a project before publishing, run the registry locally and point the project's `components.json` at it:

```bash
pnpm serve
```

```json
{ "registries": { "@abnormal": "http://localhost:4341/r/{name}.json" } }
```
