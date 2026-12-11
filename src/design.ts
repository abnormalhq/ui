/** The family contract, shared by the HTML guide and its Markdown alternate. Colors stay in abnormal.css. */
export const principles = [
  {
    title: "Paper, ink, one highlighter",
    text: "Keep the warm paper and ink palette. Selection is ink: a selected row takes a quiet ink tint, and the current navigation item the paper on the canvas. Yellow appears about once a screen, for the one new or actionable thing and the 2px mark on the selected row. Indigo, clay and sage support it for meaning and storytelling. Primary actions remain ink on paper, or paper on ink.",
  },
  {
    title: "Few sizes, far apart",
    text: "Text is 14px (13px compact) and meta text 12px; a lead or card title is 16px and titles are 20, 24 and 32px. Tell secondary text apart by color and place, not by a size one pixel smaller. Headings in a product are Manrope; the titles of the public pages (website, developer site, status page) are the editorial serif, Newsreader with Noto Serif SC; Bricolage Grotesque is kept for the wordmark; monospace is for code, identifiers and time codes only.",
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
    title: "Status is not branding",
    text: "Success stays green, warning stays amber (orange in the dark theme) and failure stays red, always with a word or icon. Where many spans of time are shown at once, as in an uptime strip, only trouble takes a color: a healthy span is a quiet ink tint and a span with no data a hollow frame, so the one bad day stands out. Brand yellow is never a substitute for service health, unread content, keyboard focus or destructive intent.",
  },
] as const;

export const palette = [
  {
    token: "background",
    value: "#f9f8f5",
    className: "bg-background",
    role: "Paper: the page and work surfaces; follows the page theme.",
  },
  {
    token: "foreground",
    value: "#111111",
    className: "bg-foreground",
    role: "Ink: text and primary actions; follows the page theme.",
  },
  {
    token: "ink",
    value: "#111111",
    className: "bg-ink",
    role: "The frame, permanently ink; one step darker than the dark page.",
  },
  {
    token: "highlight",
    value: "#ffe14d",
    className: "bg-highlight",
    role: "The one new or actionable thing on a screen, and the 2px mark on a selected row; always use highlight-foreground text.",
  },
  {
    token: "selected",
    value: "#eae8e5",
    className: "bg-selected",
    role: "Selected rows, pressed toggles and the current page of a pager; an ink tint a step deeper than hover. The current navigation item takes the paper (sidebar-accent).",
  },
  {
    token: "highlight-muted",
    value: "#fbf0c0",
    className: "bg-highlight-muted",
    role: "Something turned on or matched, such as a search hit; uses foreground text.",
  },
  {
    token: "indigo",
    value: "#12549d",
    className: "bg-indigo",
    role: "Supporting: information, links in reading text and the keyboard focus.",
  },
  {
    token: "clay",
    value: "#b0502a",
    className: "bg-clay",
    role: "Supporting: an editorial accent for marketing pages and illustrations.",
  },
  {
    token: "sage",
    value: "#47735a",
    className: "bg-sage",
    role: "Supporting: a calm counterweight for illustrations and bands.",
  },
  {
    token: "border",
    value: "#dddddd",
    className: "bg-border",
    role: "Quiet hairlines instead of repeated cards and shadows.",
  },
] as const;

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
    "font-serif · 34px / 40px / 56px",
    "Newsreader and Noto Serif SC at weight 500 on public pages (site, developer site, status), not in app panes; Bricolage stays for the wordmark.",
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
    "Expressive, editorial",
    "Keep its current offer and positioning. Use a clear title, a single marked phrase and deliberate product hierarchy; do not turn every section into a dashboard.",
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
    "Guides and the API reference for developers outside the team. Serif page titles like the other public pages, Manrope text at a reading measure, monospace only for code and identifiers; navigation and search must work on a phone too.",
  ],
  [
    "Component library",
    "The rules, shown working",
    "ui.abnormalhq.com shows every item live beside its source. It follows the family rules it publishes (serif titles, one highlighter, quiet hairlines), so a rule on this page is demonstrated by the components rather than only written down.",
  ],
] as const;

export const implementationRules = [
  [
    "Light and dark",
    "Use semantic tokens, ThemeScript and the existing theme preference. Never hard-code a light paper fill in an app pane. Only the navigation takes the permanent ink scope.",
  ],
  [
    "Corners and depth",
    "Use 4px corners for chips, 8px for inputs and popovers, 12px for panels and pills for buttons. Use shadows for overlays and raised buttons, borders for panels.",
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

export function designMarkdown() {
  const list = (rows: readonly (readonly string[])[]) =>
    rows.map(([title, ...rest]) => `- **${title}:** ${rest.join(" — ")}`).join("\n");
  return [
    "# Family style: paper-like tool minimalism",
    "Warm paper, ink structure and a restrained yellow highlighter. Shared vocabulary, not one compulsory product layout. This is an additive foundation; existing colors and component defaults are preserved.",
    "## Principles",
    ...principles.map(({ title, text }) => `### ${title}\n\n${text}`),
    "## Palette",
    "Values below are the existing light-theme reference. The same semantic tokens resolve to dark values when the theme changes.",
    ...palette.map(({ token, value, role }) => `- \`${token}\` (${value}): ${role}`),
    "## Type",
    list(typography),
    "## Product character",
    list(productGuidance),
    "## Implementation rules",
    list(implementationRules),
    "## Adopt the foundation",
    "1. Keep the existing theme and fonts; install `@abnormal/workspace` for ink / paper compositions and reinstall `@abnormal/item-list` to opt into compact rows and muted selection.",
    "2. Keep `WorkspaceNavigation` and `WorkspacePane` as siblings. A pane's `padding` is local (`none`, `compact`, `comfortable`); the page owns dimensions, navigation and scrolling.",
    '3. `ItemListRow` accepts `density="compact"` and `selected`. Selection is visual: the product supplies appropriate `aria-current` or `aria-pressed` semantics, not an unrelated ARIA role.',
    "4. Validate real flows in light and dark, wide and narrow, with keyboard and touch before product rollout. The guide's examples are sample data, not product integrations.",
    "The rendered guide and live composition examples are at https://ui.abnormalhq.com/design. Workspace source and install: https://ui.abnormalhq.com/components/workspace. Existing semantic tokens: https://ui.abnormalhq.com/components/theme.",
  ].join("\n\n");
}
