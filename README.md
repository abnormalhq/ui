# Abnormal UI

The [shadcn registry](https://ui.shadcn.com/docs/registry) behind the Abnormal website and mail: design tokens, base components and brand pieces, installed as source into each project. The interactive items are built on [UI SDK](https://github.com/vercel-labs/ui).

## Use it

Add the registry to the project's `components.json`, with the project's `~` aliases so the CLI writes each item's imports that way:

```json
{
  "registries": { "@abnormal": "https://ui.abnormalhq.com/r/{name}.json" },
  "aliases": {
    "components": "~/components",
    "ui": "~/components/ui",
    "lib": "~/lib",
    "utils": "~/lib/utils",
    "hooks": "~/hooks"
  }
}
```

Install the theme and import it right after Tailwind, with UI SDK's layer before both, then add components, which bring their own dependencies:

```bash
pnpm dlx shadcn@latest add @abnormal/theme
pnpm dlx shadcn@latest add @abnormal/button @abnormal/dialog
```

```css
@import "@ui-sdk/core/layer.css";
@import "tailwindcss";
@import "./abnormal.css";
```

[Using the registry](docs/usage.md) covers the aliases, UI SDK's parts and states, the light and dark theme, the ink shell and the fonts.

## What's in it

The [component gallery](https://ui.abnormalhq.com/gallery) groups live variants and their copyable TSX with light and dark color swatches, font families and the type scale. Its registry index links to the demo and source for every item.

| Group      | Items                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Foundation | `theme`, `fonts`, `utils`, `template`, `workspace`                                                                                                                                                                                                                                                                                                                                                                                                           |
| Brand      | `brand-mark`, `coast-art`, `marker`                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Controls   | `button`, `button-group`, `input`, `input-group`, `search-input`, `password-input`, `file-button`, `field`, `field-message`, `default-mark`, `tag`, `textarea`, `select`, `native-select`, `checkbox`, `radio-group`, `switch`, `toggle`, `toggle-group`, `slider`, `input-otp`, `combobox`, `command`, `calendar`, `date-picker`, `date-range-picker`, `date-time-picker`, `time-picker`, `toolbar`, `list-toolbar`, `resize-handle`, `label`, `form-reset` |
| Display    | `accordion`, `alert`, `avatar`, `badge`, `banner`, `card`, `code-block`, `collapsible`, `description-list`, `disclosure`, `empty-state`, `expandable-text`, `item-list`, `kbd`, `progress`, `qr-code`, `scroll-area`, `separator`, `skeleton`, `spinner`, `stat`, `chart`, `status-label`, `status-bar`, `table`, `timeline`, `clip-track`, `truncated-text`, `uptime-bar`                                                                                   |
| Navigation | `tabs`, `breadcrumb`, `pagination`, `stepper`, `page-header`, `skip-link`, `nav-tabs`, `facet-list`, `sidebar`, `side-pane`, `toc`                                                                                                                                                                                                                                                                                                                           |
| Overlays   | `alert-dialog`, `confirm-dialog`, `context-menu`, `dialog`, `guarded-dialog`, `dropdown-menu`, `info-hint`, `popover`, `sheet`, `sonner`, `tooltip`                                                                                                                                                                                                                                                                                                          |
| Patterns   | `copy-button`, `link-row`, `theme-picker`, `theme-script`, `selection-bar`, `list-navigation`, `language-picker`, `turnstile`, `json-ld`, `not-found`                                                                                                                                                                                                                                                                                                        |
| Marketing  | `container`, `section-heading`, `text-link`, `icon-tile`, `prose`, `pricing-card`, `bento`                                                                                                                                                                                                                                                                                                                                                                   |

[Components and the family style](docs/components.md) has the type scale, density, the brand marks, dates, forms, theme storage and the workspace compositions.

## Versions and updates

The registry has one version, in `package.json`, and [CHANGELOG.md](CHANGELOG.md) lists what each version added, changed or removed, item by item. A new item or a compatible change is a minor version, a fix is a patch, and a change a project has to adapt to (a renamed or newly required prop, a removed item or token) is a major version once the registry reaches 1.0, and a minor version called out under "Changed" or "Removed" until then.

The registry is served at its latest version only: `https://ui.abnormalhq.com/r/{name}.json` is always the newest item, and there are no per-version URLs. A project pins a version by what it has committed, since every item is installed as source into the project's own repository.

To take an update, read the changelog entries since the project last installed, then reinstall the items it names and review the result as any other diff:

```bash
pnpm dlx shadcn@latest add @abnormal/button @abnormal/dialog --overwrite
git diff
```

`--overwrite` replaces the project's copy, local edits included, so the diff is where those are restored. Name every item an entry mentions in the same command, `theme` and `utils` included when it says an item needs a newer one. An item nobody reinstalls keeps working as it was.

To see what has drifted, a project can call this repository's reusable workflow, which dry-runs every item against the project's `components.json` and fails on each file that differs from the registry's current item, whether it was edited by hand or not reinstalled since a release. Run it on a schedule or by hand, not on each pull request, since every release makes it fail until the project takes it:

```yaml
jobs:
  registry:
    uses: abnormalhq/ui/.github/workflows/registry-drift.yml@main
    with:
      working-directory: . # where components.json is
```

When the project keeps its lint tools in `eslint/` next to `components.json`, the workflow also compares the three files with `shadcn view @abnormal/eslint-plugin`. Both checks resolve items through the project’s `components.json`. The optional `registry` input supplies the list of item names and can point to a separate index. Some shadcn layouts put new copies under `src/eslint/`. Update the files actually loaded by Oxlint in the root directory. To compare local checkouts before publishing the registry, run `pnpm check:family ../abnormalhq ../status ../mail ../nodus ../seedance-workbench`.

## Documentation

| Document                                              | What it covers                                                                                   |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| [Using the registry](docs/usage.md)                   | Setup in a project: `components.json`, aliases, the theme, UI SDK, the ink shell, fonts          |
| [Components and the family style](docs/components.md) | Type, density, marks, dates, form reset, theme storage, templates, `workspace` compositions      |
| [Rules for items](docs/item-rules.md)                 | What an item may import, copy and label rules, client and server modules, theme tokens           |
| [Development](docs/development.md)                    | Toolchain, `pnpm check`, TypeScript 7, tests, the site, trying the registry locally in a project |
| [For agents](docs/agents.md)                          | `robots.txt`, sitemap, `llms.txt`, Markdown pages and content negotiation                        |
| [Deployment](docs/deployment.md)                      | The Worker, the GitHub Actions deploy, the Cloudflare token, rolling back                        |
| [CHANGELOG.md](CHANGELOG.md)                          | What each version added, changed or removed, item by item                                        |

To work on the registry: `pnpm install --frozen-lockfile`, then `pnpm dev` for the site and `pnpm check` before a pull request.
Every push to `main` deploys `ui.abnormalhq.com` once CI has passed.

## License

The code and the registry items are under the [MIT License](LICENSE). The fonts in `public/fonts` (Bricolage Grotesque, Manrope, IBM Plex Mono) keep their own SIL Open Font License, and the Abnormal name and logo are not licensed for reuse.
