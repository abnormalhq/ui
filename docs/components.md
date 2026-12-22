# Components and the family style

Notes on the items the [README](../README.md#whats-in-it) lists: type, density, the brand marks, and the rules each group of items follows.

## Item notes

Type runs from `text-2xs` (12px, the same step as `text-xs`) to `text-4xl` (42px) for interfaces, and a display scale on top for marketing pages and the rare large line in a product: `text-display-sm` (34px), `text-display` (40px) and `text-display-lg` (56px), always in the heading face.

Density: the theme reads at a comfortable reading rhythm by default (body 14px, a 4px spacing step, 32px controls). A product people work in for hours over many rows, such as a mail client, an admin console or a desktop app, puts `data-ui-density="compact"` on `<html>` (or on one region). With a mouse or trackpad (touch screens keep the default, so touch targets keep their size), the spacing step drops to 3.5px, so every padding, gap and component height built on it shrinks by an eighth (a 32px button is 28px), the interface type steps down about 1px (body 13px, page title 28px) and line heights close to 1.45. `text-2xs`, the display scale, radii and fixed pixel values stay as they are. Handwritten CSS joins in by writing its lengths as `--spacing(n)` and its sizes as `var(--text-*)`.

Use the yellow nine-square mark and the Bricolage Grotesque wordmark for identity. Use Manrope for headings, labels and controls. Keep code and identifiers in IBM Plex Mono. Use `tabular-nums` for numbers that readers compare across rows. A short search match can take a yellow highlight. Keep decorative marks out of product titles and actions.

Three items open and close content, and each has its case. `disclosure` is a native `<details>`: a list of questions on a page, working without JavaScript and sending none to the page (before this release its plus icon came from `lucide-react`, which brought a client script with it). `accordion` is a group of sections with one open at a time, arrow keys between the headers and state the page can control. `collapsible` is one region wired to any button and to the page's own state.

Dates are text, not `Date` objects: `calendar` and `date-picker` take and return `"2026-11-10"`, the form `<input type="date">` submits, so a day is the same day on the server and in every time zone. A range is two of them, `{ from, to }`: `calendar` with `mode="range"`, and `date-range-picker`, which submits the pair as two form fields. All three take the `locale` from the page and never assume one.

Fields that hold their value in React state (`switch`, `combobox`, `date-picker`, `date-range-picker`, `date-time-picker`, `time-picker`) follow their form like native ones: a reset puts an uncontrolled field back on its default, with or without a `name` and disabled or not, and a reset the page cancels (`event.preventDefault()` in `onReset`) leaves it alone. They share `useFormReset` from `form-reset`, which a project's own field can call too.

The theme needs something to keep the visitor's choice. A page with its own provider (next-themes, a cookie the server reads) passes that to `ThemePicker`; a page without one renders `ThemeScript` once in `<head>`, an inline script that applies the saved or system theme before the first paint and follows the system and other tabs, and gives `ThemePicker` the `[preference, setPreference]` of `useThemePreference`. This site does the latter.

Copy strings with slots, such as a sentence holding two links, are `Template<"terms" | "privacy">` strings from `template`: `fillTemplate` swaps each `{name}` for its part, and the type makes the compiler check that a component passes exactly the slots its copy declares.

Patterns are the pieces the projects kept rewriting: they hold no product state (`ThemePicker` takes the saved preference and hands back the choice; `LinkRow` takes the router's `navigate`), and every word they show comes in as a prop.

## Family style and workspace compositions

Show the task first. Start a sign-in page with its form, an overview with current status and controls, and a website with the product itself. Use the same neutral surfaces at the entrance and inside a workspace. Give the main action a solid `primary` fill. Pair a secondary action with an outline or a plain text link. Mark the current item with ink and weight: `signal` is ink, for the line under a tab and for progress. Gold `unread` dots sit beside bold text. Yellow `highlight` is for the one action a sheet is about, such as Reply. Service health and destructive actions keep their semantic colors and a visible label or icon.

Use 6px corners for chips, 10px for fields, pills for buttons, 14px for menus and list cards, 20px for panels and 24px for dialogs. The canvas is near-white and the working sheet is white: one soft shadow lifts it (`shadow-sheet`), and the open row of a list beside it is a smaller piece of the same paper (`shadow-card`). Group related content with spacing, alignment and fine rules. Hover and press feedback should keep targets in place. Preserve keyboard focus and reduced-motion behavior.

The [family guide](https://ui.abnormalhq.com/design) contains the palette's roles, type hierarchy, density and responsive rules, and working composition examples. Agents can read the same contract at [/md/design.md](https://ui.abnormalhq.com/md/design.md).

`workspace` supplies the ink frame and paper surfaces without adding product state:

```tsx
<Workspace>
  <WorkspaceNavigation className="md:w-52">
    <nav aria-label={messages.navigationLabel}>{navigation}</nav>
  </WorkspaceNavigation>
  <WorkspacePane padding="compact">{list}</WorkspacePane>
  <WorkspacePane render={<article aria-labelledby="message-title" />}>{reader}</WorkspacePane>
</Workspace>
```

The navigation and panes must be siblings: only the navigation carries `ink`, so light paper does not inherit dark tokens. `Workspace` stacks on small screens and hides nothing. The product owns collapse / back behavior, pane widths, height, scroll boundaries and landmarks. For the existing collapsible `Sidebar`, put it inside `WorkspaceNavigation className="p-0"`; do not give the wrapper a fixed width, so the sidebar can collapse normally. Status and marketing pages need not use an ink frame at all.

`WorkspacePane` padding is local (`none`, `compact`, `comfortable`, default `comfortable`). A compact list can sit beside a comfortable reader without shrinking either one's controls. `ItemListRow` separately accepts `density="compact"` (default `comfortable`, unchanged spacing) and `selected` for the muted-highlight row. Supply the matching semantics on the child: `aria-current` for a current link or `aria-pressed` for a toggle button. Use `sidebar-accent` for the current navigation item and `selected` for the selected row.

Install `@abnormal/workspace` and reinstall `@abnormal/item-list` only where these new opt-in pieces are needed, using the [update procedure](../README.md#versions-and-updates). The theme and existing component defaults do not need to change. The site examples use sample data; they do not connect to or replace any product's screens.

## Applying the shared style

Install `@abnormal/theme` for both appearances and `@abnormal/brand-mark` for identity. The optional `@abnormal/coast-art` item remains available for existing artwork. Keep sign-in screens, empty states and page headers focused on the next action. In native clients, preserve platform text sizes, focus and accessibility settings.

After changing the registry, rebuild it and reinstall the affected items. Run `pnpm check:family ../abnormalhq ../mail ../status ../nodus ../doppel ../seedance-workbench` with the local checkouts you have. This read-only check compares installed themes, theme scripts, marks, buttons, sidebars and date and time controls to the registry. It also compares the native Rust palettes with the CSS tokens. The regular test suite checks text and indicator contrast in both appearances without sibling repositories.
