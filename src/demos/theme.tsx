/* Every token group of abnormal.css, drawn from the variables themselves, so this page always shows what ships. */
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";

const surfaces = [
  ["background", "pageSurface"],
  ["muted", "codeChipsFills"],
  ["popover", "menusDialogsSheets"],
  ["sidebar", "navigationColumn"],
  ["hover", "hoveredRows"],
  ["popover-hover", "popoverRows"],
  ["control", "buttonsInputs"],
  ["border", "hairlines"],
  ["border-strong", "strongHairlines"],
  ["input", "inputBorders"],
  ["input-hover", "inputHoverBorders"],
  ["overlay", "dialogOverlay"],
] as const;

const accents = [
  ["primary", "primaryAction"],
  ["highlight", "chromaticBrand"],
  ["selected", "selectedRows"],
  ["highlight-muted", "turnedOn"],
  ["signal", "dotsProgress"],
  ["unread", "unreadDot"],
  ["focus", "focusOutline"],
] as const;

const supporting = [
  ["indigo", "indigoRole"],
  ["indigo-soft", "indigoSoftRole"],
  ["clay", "clayRole"],
  ["clay-soft", "claySoftRole"],
  ["sage", "sageRole"],
  ["sage-soft", "sageSoftRole"],
] as const;

const statuses = [
  ["success", "enabledSent"],
  ["destructive", "errors"],
  ["warning", "pendingProgress"],
  ["text-secondary", "secondaryText"],
] as const;

const charts = ["chart-1", "chart-2", "chart-3", "chart-4"];
const categories = ["gray", "red", "orange", "yellow", "green", "teal", "blue", "purple"];
const radii = [
  ["rounded-chip", "chipRadius"],
  ["rounded-control", "controlRadius"],
  ["rounded-button", "buttonRadius"],
  ["rounded-mark", "markRadius"],
  ["rounded-panel", "panelRadius"],
  ["rounded-dialog", "dialogRadius"],
] as const;
const shadows = [
  ["shadow-control", "controlShadow"],
  ["shadow-card", "cardShadow"],
  ["shadow-sheet", "sheetShadow"],
  ["shadow-panel", "panelShadow"],
  ["shadow-popover", "popoverShadow"],
] as const;
const sizes = [
  "text-2xs",
  "text-xs",
  "text-sm",
  "text-base",
  "text-md",
  "text-lg",
  "text-xl",
  "text-2xl",
  "text-3xl",
  "text-4xl",
  "text-display-sm",
  "text-display",
  "text-display-lg",
];
const animations = [
  "arrive",
  "leave",
  "fade-in",
  "fade-out",
  "slide-in-right",
  "slide-out-right",
  "slide-in-left",
  "slide-out-left",
  "slide-in-bottom",
  "slide-out-bottom",
  "flash",
  "pop",
  "progress-sweep",
];

export const defaultCopy = {
  pageSurface: "The page is white in light mode and near-black in dark mode.",
  codeChipsFills: "Code, chips and quiet fills.",
  menusDialogsSheets: "Menus, dialogs and sheets.",
  navigationColumn: "The navigation column.",
  hoveredRows: "Hovered rows; opaque so pinned columns cover what scrolls under them.",
  popoverRows: "Hovered rows inside popovers.",
  buttonsInputs: "Buttons and inputs: translucent ink, the same over any surface.",
  hairlines: "Hairlines between things.",
  strongHairlines: "A hovered card or an empty-state outline.",
  inputBorders: "Input borders and the scrollbar.",
  inputHoverBorders: "An input's border on hover.",
  dialogOverlay: "The dim behind a dialog or sheet.",
  primaryAction: "The primary action uses ink in light mode and near-white in dark mode.",
  chromaticBrand: "Yellow for the brand mark, search matches and the one action a sheet is about.",
  selectedRows: "Selected rows, pressed toggles and the current page have a stronger tint than hovered items.",
  turnedOn: "A soft background for search matches.",
  supporting: "Supporting colors",
  deprecatedNames:
    "Older names still work but are deprecated: brand is primary, surface and secondary are muted, secondary-foreground is foreground, info is indigo. The ESLint rule abnormal/no-deprecated-colors reports them and names the one to use.",
  supportingDescription:
    "Use supporting colors for callouts or editorial content. Each has a -soft fill and a matching -ink text color.",
  indigoRole: "Information, links in reading text and the keyboard focus.",
  indigoSoftRole: "An information callout or a cool band.",
  clayRole: "An editorial accent on marketing pages and in illustrations.",
  claySoftRole: "A warm band or a quote.",
  sageRole: "A calm counterweight in illustrations.",
  sageSoftRole: "A quiet band behind a section.",
  dotsProgress: "Ink for active tab indicators and progress.",
  unreadDot: "Gold for unread dots, always beside bold text or a label.",
  focusOutline: "Keyboard focus and the text caret.",
  enabledSent: "Enabled, sent, connected.",
  errors: "Errors and what cannot be undone.",
  pendingProgress: "Pending and in progress.",
  secondaryText: "Help text, timestamps and secondary details.",
  chipRadius: "6px chips",
  controlRadius: "10px inputs",
  buttonRadius: "Pill buttons",
  markRadius: "14px menus and popovers",
  panelRadius: "20px cards and sheets",
  dialogRadius: "24px dialogs",
  controlShadow: "Raised buttons and switch thumbs.",
  cardShadow: "The open row of a list on the canvas.",
  sheetShadow: "The one sheet on the canvas.",
  panelShadow: "Panels: none, layering comes from borders.",
  popoverShadow: "Floating surfaces.",
  surfaces: "Surfaces",
  accents: "Accents",
  status: "Status",
  inkShell: "Ink shell",
  inkShellPrefix: "A navigation column or the frame around the content, in the brand ink in both themes: put ",
  inkShellSuffix:
    " on it and everything inside takes the dark values. The content is a sheet of paper beside it, never inside it.",
  current: "Current",
  anotherPage: "Another page",
  primary: "Primary",
  pageOnPaper: "The page, on paper",
  charts: "Charts",
  chartDescription: "A fixed order; the last two sit below 3:1, so a chart always carries a legend.",
  categories: "Categories",
  categoryDescription:
    "Hues a person tells apart by name: labels, calendars, file types. Each has a dot, a soft fill and ink text for that fill.",
  radii: "Radii",
  shadows: "Shadows",
  type: "Type",
  headingFont: "Manrope for headings and controls",
  interfaceFont: "Body text also uses Manrope, with system fonts for Chinese.",
  codeFont: "IBM Plex Mono for code, identifiers and time codes",
  pangram: "The quick brown fox",
  motion: "Motion",
  trySwitch: "Try the switch",
  previewPopover: "Open popover",
  timing: "Opens in 150 ms and closes in 100 ms. Press Esc to dismiss.",
  close: "Close",
  motionStart: "Enter and exit animations run on ",
  motionMiddle: ", so they never override a centered dialog's ",
  motionEnd: ". With reduced motion, controls switch instantly and loading indicators slow down.",
};

function Swatches({
  title,
  tokens,
  copy,
}: {
  title: string;
  tokens: readonly (readonly [string, string])[];
  copy: typeof defaultCopy;
}) {
  return (
    <div className="grid gap-3">
      <h3 className="text-sm font-medium">{title}</h3>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {tokens.map(([token, note]) => (
          <div key={token} className="grid gap-1.5">
            <div className="h-12 rounded-control border border-border" style={{ background: `var(--${token})` }} />
            <code className="font-mono text-xs">{token}</code>
            <p className="text-xs text-muted-foreground">{copy[note as keyof typeof defaultCopy]}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ThemeDemo({ copy: overrides = {} }: { copy?: Partial<typeof defaultCopy> } = {}) {
  const copy = { ...defaultCopy, ...overrides };
  return (
    <div className="grid w-full gap-10">
      <Swatches title={copy.surfaces} tokens={surfaces} copy={copy} />
      <Swatches title={copy.accents} tokens={accents} copy={copy} />
      <div className="grid gap-3">
        <Swatches title={copy.supporting} tokens={supporting} copy={copy} />
        <p className="text-xs text-muted-foreground">{copy.supportingDescription}</p>
      </div>
      <Swatches title={copy.status} tokens={statuses} copy={copy} />
      <p className="text-xs text-muted-foreground">{copy.deprecatedNames}</p>

      <div className="grid gap-3">
        <h3 className="text-sm font-medium">{copy.inkShell}</h3>
        <p className="text-xs text-muted-foreground">
          {copy.inkShellPrefix}
          <code>ink</code>
          {copy.inkShellSuffix}
        </p>
        <div className="flex h-44 gap-2 rounded-panel bg-ink p-2 pl-0">
          <div className="ink flex w-40 shrink-0 flex-col gap-0.5 px-2 text-sm">
            <span className="rounded-control bg-selected px-3 py-1.5 font-medium text-foreground">{copy.current}</span>
            <span className="rounded-control px-3 py-1.5 text-muted-foreground">{copy.anotherPage}</span>
            <span className="mt-auto rounded-control bg-primary px-3 py-1.5 text-center font-semibold text-primary-foreground">
              {copy.primary}
            </span>
          </div>
          <div className="grid flex-1 place-content-center rounded-panel bg-background text-sm text-muted-foreground">
            {copy.pageOnPaper}
          </div>
        </div>
      </div>

      <div className="grid gap-3">
        <h3 className="text-sm font-medium">{copy.charts}</h3>
        <p className="text-xs text-muted-foreground">{copy.chartDescription}</p>
        <div className="flex h-12 gap-1">
          {charts.map((token) => (
            <div key={token} className="flex-1 rounded-control" style={{ background: `var(--${token})` }}>
              <span className="sr-only">{token}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-3">
        <h3 className="text-sm font-medium">{copy.categories}</h3>
        <p className="text-xs text-muted-foreground">{copy.categoryDescription}</p>
        <div className="flex flex-wrap gap-2">
          {categories.map((hue) => (
            <span
              key={hue}
              className="inline-flex items-center gap-1.5 rounded-chip px-2 py-0.5 text-xs font-medium"
              style={{ background: `var(--category-${hue}-soft)`, color: `var(--category-${hue}-ink)` }}
            >
              <span className="size-2 rounded-full" style={{ background: `var(--category-${hue})` }} />
              {hue}
            </span>
          ))}
        </div>
      </div>

      <div className="grid gap-3">
        <h3 className="text-sm font-medium">{copy.radii}</h3>
        <div className="flex flex-wrap gap-3">
          {radii.map(([radius, note]) => (
            <div
              key={radius}
              className={`grid size-28 place-content-center gap-1 border border-border bg-muted p-2 text-center ${radius}`}
            >
              <code className="font-mono text-xs">{radius.replace("rounded-", "")}</code>
              <span className="text-xs text-muted-foreground">{copy[note as keyof typeof defaultCopy]}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-3">
        <h3 className="text-sm font-medium">{copy.shadows}</h3>
        <div className="flex flex-wrap gap-6 py-2">
          {shadows.map(([shadow, note]) => (
            <div key={shadow} className={`grid w-44 gap-1 rounded-mark border border-border bg-popover p-3 ${shadow}`}>
              <code className="font-mono text-xs">{shadow}</code>
              <span className="text-xs text-muted-foreground">{copy[note as keyof typeof defaultCopy]}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-3">
        <h3 className="text-sm font-medium">{copy.type}</h3>
        <p className="font-heading text-2xl font-bold">{copy.headingFont}</p>
        <p className="font-sans">{copy.interfaceFont}</p>
        <p className="font-mono text-sm">{copy.codeFont}</p>
        <div className="grid gap-1 pt-2">
          {sizes.map((size) => (
            <p
              key={size}
              className={`${size} flex items-baseline gap-3 ${size.startsWith("text-display") ? "font-display font-bold" : ""}`}
            >
              <code className="w-16 shrink-0 font-mono text-xs text-muted-foreground">{size}</code>
              {copy.pangram}
            </p>
          ))}
        </div>
      </div>

      <div className="grid gap-3">
        <h3 className="text-sm font-medium">{copy.motion}</h3>
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-panel border border-border p-4">
          <div className="flex items-center gap-3">
            <Switch id="theme-motion-switch" />
            <Label htmlFor="theme-motion-switch">{copy.trySwitch}</Label>
          </div>
          <Popover>
            <PopoverTrigger render={<Button variant="outline" />}>{copy.previewPopover}</PopoverTrigger>
            <PopoverContent align="end" aria-label={copy.motion} className="grid w-60 max-w-[calc(100vw-2rem)] gap-3">
              <code className="font-mono text-xs">ease-settle</code>
              <p className="text-sm text-muted-foreground">{copy.timing}</p>
              <PopoverClose render={<Button size="sm" className="justify-self-end" />}>{copy.close}</PopoverClose>
            </PopoverContent>
          </Popover>
        </div>
        <p className="text-xs text-muted-foreground">
          {copy.motionStart}
          <code>transform</code>
          {copy.motionMiddle}
          <code>translate</code>
          {copy.motionEnd}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {animations.map((name) => (
            <code key={name} className="rounded-chip bg-muted px-2 py-1 font-mono text-xs">
              animate-{name}
            </code>
          ))}
        </div>
      </div>
    </div>
  );
}
