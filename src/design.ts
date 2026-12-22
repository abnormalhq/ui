import { galleryTokens } from "~/gallery";

/** Shared by the rendered guide and its Markdown alternate. Colors come from abnormal.css. */
export const principles = [
  {
    title: "Show the next action",
    text: "Start with the sign-in form, current status or work in progress. Keep one solid primary button near the information it acts on. Reserve yellow for the brand mark, search matches and the one action a sheet is about, such as Reply.",
  },
  {
    title: "Use type to show hierarchy",
    text: "Use Manrope for titles, controls and body text, with system fonts for Chinese. Set code and identifiers in IBM Plex Mono. Keep labels and timestamps at 12px or larger.",
  },
  {
    title: "Group related information",
    text: "Keep a list, its toolbar and the current filters together. Separate the list from a reader or inspector with a gutter or a fine border.",
  },
  {
    title: "Adjust density to the task",
    text: 'For long tables, set data-ui-density="compact" on the page or list. This tightens spacing for mouse and trackpad users while preserving touch targets. Keep a comfortable line height for messages and articles.',
  },
  {
    title: "Label each state",
    text: "Pair color with text or an icon. Use green for success, amber for warnings and red for failures. In an uptime history, use neutral marks for healthy days and an outline for gaps so incidents stand out.",
  },
] as const;

// The first row is also the overview's quick reference.
const roles = {
  background: "Main work surface, white in light mode and near-black in dark mode.",
  muted: "Secondary surfaces, including code samples and table headers.",
  border: "Fine dividers between groups, rows and panes.",
  selected: "Selected rows, pressed toggles and the current page of a pager.",
  signal: "Active tab indicators and progress.",
  unread: "Unread dots, always beside bold text or a label.",
  foreground: "Titles, body text and icons.",
  primary: "The main action in a view. Pair it with primary-foreground.",
  "muted-foreground": "Help text, timestamps and secondary details.",
  ink: "An optional navigation background that stays dark in both themes.",
  indigo: "Links in running text and keyboard focus.",
  highlight:
    "Brand yellow for search matches and the one main action of a sheet. Use highlight-foreground for text on this fill.",
  "highlight-muted": "A soft background for search matches. Pair it with foreground.",
};

/** Resolve each name to the same CSS reference and theme values as the component gallery. */
export async function familyPalette() {
  const { colors } = await galleryTokens();
  return Object.entries(roles).map(([name, role]) => {
    const color = colors.find((entry) => entry.name === name);
    if (!color) throw new Error(`Missing theme swatch ${name}`);
    return { ...color, role };
  });
}

export const typography = [
  ["Body", "Manrope · text-base / text-sm · 14px", "Use text-md and leading-prose for long passages."],
  ["Metadata", "text-xs / text-2xs · 12px", "Use for timestamps, counts, tags and captions."],
  ["Page title", "font-heading · text-3xl · 32px", "Use Manrope at weight 600. Compact mode reduces the size to 28px."],
  ["Brand", "font-display · Bricolage Grotesque", "Reserve the display face for the wordmark and brand headings."],
  [
    "Data",
    "font-mono · tabular-nums",
    "Use IBM Plex Mono for code, identifiers and time codes. Align numbers for comparison.",
  ],
] as const;

export const productGuidance = [
  [
    "Website",
    "Show the product",
    "Place a real product view beside a short introduction and one primary action. On a phone, give the preview enough width to read.",
  ],
  [
    "Mail",
    "Make messages easy to read",
    "Use a compact list with a muted selection. Give message text room and keep reply controls close to the message.",
  ],
  [
    "Console",
    "Compare records quickly",
    "Keep filters and bulk actions near the table. Align statuses in a dedicated column and open details on demand.",
  ],
  [
    "Status",
    "Show service health first",
    "Lead with the current state, then show history and recent incidents. Include a legend for degraded service, outages and missing data.",
  ],
  [
    "Developer site",
    "Keep references close",
    "Give code samples a readable width. Keep navigation, search and copy actions within reach on a phone.",
  ],
  [
    "Component library",
    "Pair examples with source",
    "Show a working component with its source. Let readers switch themes and copy the tokens in use.",
  ],
  [
    "Creative tools",
    "Keep the canvas neutral",
    "Offer an import or creation action in an empty preview. Preserve the colors of the work itself.",
  ],
  [
    "Local tools",
    "Identify the active connection",
    "Show the current profile, connection state and relevant controls together. Keep identifiers and selected rows easy to distinguish.",
  ],
] as const;

export const implementationRules = [
  [
    "Light and dark",
    "Use semantic tokens and ThemeScript to respect the saved theme and system preference. A dark navigation column can sit beside a pane that follows the theme.",
  ],
  [
    "Corners and depth",
    "Use 6px corners for chips, 10px for fields, pills for buttons, 20px for panels and 24px for dialogs. Lift the working sheet off the canvas with one soft shadow, and divide what is on it with space and fine rules.",
  ],
  [
    "Narrow screens",
    "Workspace stacks its panes by default. Choose which pane opens first and how users return to the list. Keep controls and content readable at phone widths.",
  ],
  [
    "Input and focus",
    "Give every control an accessible name and visible keyboard focus. Check that a touch target remains easy to tap beside neighboring controls.",
  ],
  [
    "Motion",
    "Use short color changes for hover and press feedback. Keep controls in place and respect reduced motion.",
  ],
] as const;

export async function designMarkdown() {
  const palette = await familyPalette();
  const list = (rows: readonly (readonly string[])[]) =>
    rows.map(([title, ...rest]) => `- **${title}** · ${rest.join(" — ")}`).join("\n");
  return [
    "# Abnormal interface guidelines",
    "Use consistent controls, clear typography and neutral surfaces across Abnormal products. Give priority to the current task and its next action.",
    "## Principles",
    ...principles.map(({ title, text }) => `### ${title}\n\n${text}`),
    "## Palette",
    "Values are shown in light and dark order. Use the named tokens in product code.",
    ...palette.map(({ name, light, dark, role }) => `- \`${name}\` (${light} / ${dark}) ${role}`),
    "## Type",
    list(typography),
    "## Product layouts",
    list(productGuidance),
    "## Implementation",
    list(implementationRules),
    "## Setup",
    "1. Install `@abnormal/theme` and `@abnormal/brand-mark`. Use `@abnormal/workspace` for navigation and panes.",
    "2. Keep `WorkspaceNavigation` and `WorkspacePane` as siblings. Set each pane’s `padding` locally (`none`, `compact` or `comfortable`). The page controls navigation, widths and scrolling.",
    '3. Use `density="compact"` for closely spaced list rows and `selected` for the current row. Set the corresponding `aria-current` or `aria-pressed` attribute on the interactive element.',
    "4. Test real workflows in both themes, on narrow and wide screens, with keyboard and touch.",
    "See the [live examples](https://ui.abnormalhq.com/design), [workspace source](https://ui.abnormalhq.com/components/workspace) and [theme tokens](https://ui.abnormalhq.com/components/theme).",
  ].join("\n\n");
}
