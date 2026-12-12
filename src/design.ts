import { galleryTokens } from "~/gallery";

/** The family contract, shared by the HTML guide and its Markdown alternate. Colors stay in abnormal.css. */
export const principles = [
  {
    title: "The coast at the door",
    text: "An open sky, a pixel scene and one yellow action welcome people in. Let the scene recede as soon as the work begins. Use navy text on warm white by day. At night, separate near-black surfaces with neutral grays.",
  },
  {
    title: "Titles that guide the eye",
    text: "Set public titles in Bricolage Grotesque with system CJK fallbacks. Use Manrope for everyday reading and controls. Set code and time codes in IBM Plex Mono. Keep metadata at 12px or larger.",
  },
  {
    title: "One surface per task",
    text: "Navigation can stay ink in both themes. Put paper panes beside that ink scope, not inside it. Separate a list, reader or inspector with a gutter or hairline rather than a raised card around every section.",
  },
  {
    title: "Density belongs to the task",
    text: 'Use compact spacing for lists and operational metadata, comfortable spacing for reading and decisions. A product people work in for hours opts into data-ui-density="compact" on the root html element: it tightens spacing first and steps interface type down about a pixel, and only for a mouse or trackpad, so touch targets keep their size. Message bodies and long-form copy keep their reading size.',
  },
  {
    title: "Status has its own colors",
    text: "Success stays green, warning stays amber (orange in the dark theme) and failure stays red, always with a word or icon. Where many spans of time are shown at once, as in an uptime strip, only trouble takes a color: a healthy span is a quiet ink tint and a span with no data a hollow frame, so the one bad day stands out. Brand yellow is never a substitute for service health, unread content, keyboard focus or destructive intent.",
  },
] as const;

const swatches = [
  {
    token: "background",
    className: "bg-background",
    role: "Paper: the page and work surfaces; follows the page theme.",
  },
  {
    token: "foreground",
    className: "bg-foreground",
    role: "Ink: text and primary actions; follows the page theme.",
  },
  {
    token: "ink",
    className: "bg-ink",
    role: "The frame, permanently ink; one step darker than the dark page.",
  },
  {
    token: "highlight",
    className: "bg-highlight",
    role: "The one new or actionable thing on a screen, and the 2px mark on a selected row; always use highlight-foreground text.",
  },
  {
    token: "selected",
    className: "bg-selected",
    role: "Selected rows, pressed toggles and the current page of a pager; an ink tint a step deeper than hover. The current navigation item takes the paper (sidebar-accent).",
  },
  {
    token: "highlight-muted",
    className: "bg-highlight-muted",
    role: "Something turned on or matched, such as a search hit; uses foreground text.",
  },
  {
    token: "indigo",
    className: "bg-indigo",
    role: "Supporting: information, links in reading text and the keyboard focus.",
  },
  {
    token: "clay",
    className: "bg-clay",
    role: "Supporting: an editorial accent for marketing pages and illustrations.",
  },
  {
    token: "sage",
    className: "bg-sage",
    role: "Supporting: a calm counterweight for illustrations and bands.",
  },
  {
    token: "border",
    className: "bg-border",
    role: "Quiet hairlines instead of repeated cards and shadows.",
  },
] as const;

/** Resolve both swatches and values from the registry, including aliases such as background. */
export async function familyPalette() {
  const { colors } = await galleryTokens();
  return swatches.map((entry) => {
    const color = colors.find(({ name }) => name === entry.token);
    if (!color) throw new Error(`Missing theme swatch ${entry.token}`);
    return { ...entry, light: color.light, dark: color.dark };
  });
}

export const typography = [
  [
    "Body",
    "Manrope · text-base / text-sm · 14px",
    "Everyday copy and secondary text alike; text-md with leading-prose for long reading.",
  ],
  ["Meta", "text-xs / text-2xs · 12px", "Counts, timestamps, chips and captions; the floor for legible text."],
  [
    "Product title",
    "Manrope · text-3xl · 32px",
    "Manrope at weight 600 with the existing system CJK fallbacks; 28px in compact density.",
  ],
  [
    "Marketing display",
    "font-heading · 34px / 40px / 56px",
    "Bricolage Grotesque at weight 700 with a system fallback for Chinese titles.",
  ],
  [
    "Data",
    "font-mono · tabular-nums",
    "IBM Plex Mono for code, identifiers and time codes, never names or addresses; align comparable numbers.",
  ],
] as const;

export const productGuidance = [
  [
    "Website",
    "A view of the coast",
    "Let the landscape fill the first screen. Keep the headline and actions in live text above the horizon. Use a portrait scene on phones.",
  ],
  [
    "Mail",
    "Quiet reading workspace",
    "Ink navigation and paper list / reading panes. Use muted selection, keep message copy generous, and show contextual tools only where they are needed.",
  ],
  [
    "Console",
    "Compact operational workspace",
    "The same shell vocabulary, but scan-friendly lists, stable status columns and an optional inspector. Do not copy a mail reader just to match its layout.",
  ],
  [
    "Status",
    "Trust before decoration",
    "A paper page without a compulsory ink sidebar. Health, history and incidents take priority. Only problems get color: healthy days are a quiet ink tint, a day with no data is a hollow frame, and amber and red keep their meaning.",
  ],
  [
    "Developer site",
    "Reference, read closely",
    "Use a terminal stamp above the guide. Give code samples a readable width and keep navigation and search within reach on a phone.",
  ],
  [
    "Component library",
    "The rules, shown working",
    "Keep each component next to its source. Show both themes and let readers copy the same tokens they see in use.",
  ],
  [
    "Creative tools",
    "Room for the work",
    "Mark an empty preview or a first-run guide with a small pixel illustration. Clear it as soon as a frame loads. Preserve the colors of the work itself.",
  ],
  [
    "Local tools",
    "A clear route",
    "Use a small route or window illustration at the entrance. Keep identifiers, active rows and connection state distinct in the workspace.",
  ],
] as const;

export const implementationRules = [
  [
    "Light and dark",
    "Use semantic tokens, ThemeScript and the existing theme preference. Never hard-code a light paper fill in an app pane. Only the navigation takes the permanent ink scope.",
  ],
  [
    "Corners and depth",
    "Round chips by 6px, fields by 8px, buttons by 11px and panels by 16px. Keep hard shadows for prominent welcome actions and soft shadows for overlays.",
  ],
  [
    "Narrow screens",
    "Stack or replace panes according to the product flow. Workspace stacks by default and hides nothing; the product owns mobile navigation, back behavior and independent scrolling. Do not shrink a desktop screenshot to fit.",
  ],
  [
    "Input and focus",
    "Keep names, labels, keyboard access and visible focus. The compact density applies only to a fine pointer: it is a desktop information-density option, not permission to make touch targets smaller.",
  ],
  [
    "Motion",
    "Use the existing short transition tokens for state changes. Respect reduced motion and avoid decorative movement in reading or status views.",
  ],
] as const;

export async function designMarkdown() {
  const palette = await familyPalette();
  const list = (rows: readonly (readonly string[])[]) =>
    rows.map(([title, ...rest]) => `- **${title}:** ${rest.join(" — ")}`).join("\n");
  return [
    "# The Abnormal coast",
    "Welcome people with a glimpse of the coast. Pair warm white by day and near-black by night with the same yellow for primary actions.",
    "## Principles",
    ...principles.map(({ title, text }) => `### ${title}\n\n${text}`),
    "## Palette",
    "The values show day and night side by side. Use the named tokens in product code.",
    ...palette.map(({ token, light, dark, role }) => `- \`${token}\` (${light} / ${dark}) ${role}`),
    "## Type",
    list(typography),
    "## Product character",
    list(productGuidance),
    "## Implementation rules",
    list(implementationRules),
    "## Adopt the foundation",
    "1. Install `@abnormal/theme` and `@abnormal/brand-mark`. Use `@abnormal/coast-art` for decorative artwork and `@abnormal/workspace` for the navigation and panes.",
    "2. Keep `WorkspaceNavigation` and `WorkspacePane` as siblings. A pane's `padding` is local (`none`, `compact`, `comfortable`); the page owns dimensions, navigation and scrolling.",
    '3. `ItemListRow` accepts `density="compact"` and `selected`. Selection is visual: the product supplies appropriate `aria-current` or `aria-pressed` semantics, not an unrelated ARIA role.',
    "4. Validate real flows in light and dark, wide and narrow, with keyboard and touch before product rollout. The guide's examples are sample data, not product integrations.",
    "The rendered guide and live composition examples are at https://ui.abnormalhq.com/design. Workspace source and install: https://ui.abnormalhq.com/components/workspace. Existing semantic tokens: https://ui.abnormalhq.com/components/theme.",
  ].join("\n\n");
}
