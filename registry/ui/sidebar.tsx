"use client";

import * as React from "react";
import { ChevronDownIcon, ChevronUpIcon, PanelLeftCloseIcon, PanelLeftOpenIcon } from "lucide-react";
import { renderElement, type RenderProp } from "@ui-sdk/react/primitive";
import { useHotkeys, type LetterKey } from "@tanstack/react-hotkeys";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { SidebarContext, useSidebar } from "@/components/ui/use-sidebar";

/** A year, renewed by every change, so the choice outlives a session but not an abandoned browser. */
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

type SidebarStateProps = {
  /** Collapsed to the icon rail. Leave it out and the sidebar keeps its own state, from `defaultCollapsed`. */
  collapsed?: boolean;
  /** The state to start in, such as what the server read from the cookie below. */
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  /**
   * A cookie to write after each change, `collapsed` or `expanded`, for a server that renders `defaultCollapsed` from
   * it so a reload does not open wide and then snap shut. Leave it out to keep the state some other way, or not at all.
   */
  cookieName?: string;
  /** A letter that toggles the sidebar with ⌘ (or Ctrl), such as "b". Not while typing in a field. */
  shortcut?: LetterKey | Lowercase<LetterKey>;
};

/**
 * Holds the collapsed state for a sidebar and everything that reads it. Sidebar brings its own; wrap a layout in this
 * instead when something outside the sidebar needs the state, such as a toggle in the page header, or when the column
 * is the project's own element (a mail rail, the copy in a drawer, which passes `collapsed={false}`).
 */
function SidebarProvider({
  collapsed: collapsedProp,
  defaultCollapsed = false,
  onCollapsedChange,
  cookieName,
  shortcut,
  children,
}: SidebarStateProps & { children?: React.ReactNode }) {
  const [innerCollapsed, setInnerCollapsed] = React.useState(defaultCollapsed);
  const collapsed = collapsedProp ?? innerCollapsed;
  const latest = React.useRef({ collapsed, collapsedProp, onCollapsedChange, cookieName });
  React.useEffect(() => {
    latest.current = { collapsed, collapsedProp, onCollapsedChange, cookieName };
  });

  const setCollapsed = React.useCallback((next: boolean) => {
    const {
      collapsed: current,
      collapsedProp: controlled,
      onCollapsedChange: report,
      cookieName: cookie,
    } = latest.current;
    if (next === current) return;
    if (controlled === undefined) setInnerCollapsed(next);
    if (cookie) {
      document.cookie = `${cookie}=${next ? "collapsed" : "expanded"}; path=/; max-age=${COOKIE_MAX_AGE}; samesite=lax`;
    }
    report?.(next);
  }, []);
  const toggle = React.useCallback(() => setCollapsed(!latest.current.collapsed), [setCollapsed]);

  // ⌘ and Ctrl both toggle on every platform, as aria-keyshortcuts on SidebarToggle announces. A letter in a field is
  // left to the field (bold in an editor), and a key another handler already took is left to it.
  const key = shortcut?.toUpperCase() as LetterKey | undefined;
  const options = { ignoreInputs: true, ignoreDefaultPrevented: true, stopPropagation: false } as const;
  useHotkeys(
    key
      ? [
          { hotkey: `Meta+${key}`, callback: toggle, options },
          { hotkey: `Control+${key}`, callback: toggle, options },
        ]
      : [],
  );

  const state = React.useMemo(
    () => ({ collapsed, setCollapsed, toggle, shortcut }),
    [collapsed, setCollapsed, toggle, shortcut],
  );
  return <SidebarContext.Provider value={state}>{children}</SidebarContext.Provider>;
}

// How long the column's width takes to move between the rail and the full column.
const MOTION_DURATION = 200;

// The column as it is drawn, and the width of each element beside it: where a motion starts.
type ColumnDrawn = {
  width: number;
  paddingLeft: string;
  paddingRight: string;
  beside: Map<HTMLElement, number>;
};

// The element that takes the column's place in its row: the column, or the wrapper holding it alone (a
// WorkspaceNavigation around a Sidebar), whose siblings are the page.
function columnSlot(column: HTMLElement): HTMLElement {
  let slot = column;
  while (slot.parentElement && slot.parentElement !== document.body && slot.parentElement.childElementCount === 1) {
    slot = slot.parentElement;
  }
  return slot;
}

function drawnColumn(column: HTMLElement): ColumnDrawn {
  const slot = columnSlot(column);
  const beside = [...(slot.parentElement?.children ?? [])].filter(
    (child): child is HTMLElement => child !== slot && child instanceof HTMLElement,
  );
  const style = getComputedStyle(column);
  return {
    width: column.getBoundingClientRect().width,
    paddingLeft: style.paddingLeft,
    paddingRight: style.paddingRight,
    beside: new Map(beside.map((element) => [element, element.getBoundingClientRect().width])),
  };
}

// Takes note of an element's inline declarations of these properties, and returns what puts them back as they were.
function holdStyle(element: HTMLElement, properties: string[]): () => void {
  const held = properties.map(
    (property) =>
      [property, element.style.getPropertyValue(property), element.style.getPropertyPriority(property)] as const,
  );
  return () => {
    for (const [property, value, priority] of held) {
      if (value) element.style.setProperty(property, value, priority);
      else element.style.removeProperty(property);
    }
  };
}

// Moves the column's width when it folds to the rail or opens, without making the page beside it lay itself out on
// every frame. A CSS transition of the width would give the page a new width each frame: a long table there is then
// laid out and painted again on every frame, and columns that fold away under container queries come and go part way
// through, which stutters. Instead the page keeps the width it had while the column's width moves, sliding on a layer
// of its own, and takes its new width once, when the motion ends. Its far edge, past the window while the column
// opens, is clipped rather than scrolled to. The first render and a person who asks for reduced motion get no motion.
//
// A class, for getSnapshotBeforeUpdate: it reads the column as it is drawn before React gives it its new classes,
// which no effect of the column's own can do. It renders nothing.
class ColumnMotion extends React.Component<{ column: React.RefObject<HTMLElement | null>; collapsed: boolean }> {
  private release: (() => void) | null = null;
  private motion: Animation | null = null;

  override getSnapshotBeforeUpdate(previous: Readonly<{ collapsed: boolean }>): ColumnDrawn | null {
    const element = this.props.column.current;
    if (previous.collapsed === this.props.collapsed || !element || typeof element.animate !== "function") return null;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return null;
    // Toggled again before the motion ended: the next one starts from where this one has got to.
    return drawnColumn(element);
  }

  override componentDidUpdate(_previous: unknown, _state: unknown, from: ColumnDrawn | null) {
    const element = this.props.column.current;
    if (!from || !element) return;
    this.stop();
    // The page keeps the width it had, so the column's new width is read without laying the page out again.
    const row = columnSlot(element).parentElement;
    const beside = [...from.beside].filter(([sibling]) => sibling.parentElement === row);
    // What the page set inline is put back afterwards, rather than removed.
    const restore = [
      ...beside.map(([sibling]) => holdStyle(sibling, ["flex-grow", "flex-shrink", "flex-basis", "will-change"])),
      ...(row ? [holdStyle(row, ["overflow-x"])] : []),
    ];
    for (const [sibling, width] of beside) {
      sibling.style.setProperty("flex", `0 0 ${width}px`);
      sibling.style.setProperty("will-change", "transform");
    }
    const style = getComputedStyle(element);
    const to = {
      width: element.getBoundingClientRect().width,
      paddingLeft: style.paddingLeft,
      paddingRight: style.paddingRight,
    };
    const release = () => {
      for (const put of restore) put();
      if (this.release === release) this.release = null;
    };
    // Not drawn (a narrow screen that hides the column): nothing to move.
    if (from.width === to.width) return release();
    row?.style.setProperty("overflow-x", "clip");
    this.release = release;
    this.motion = element.animate(
      [
        { width: `${from.width}px`, paddingLeft: from.paddingLeft, paddingRight: from.paddingRight },
        { width: `${to.width}px`, paddingLeft: to.paddingLeft, paddingRight: to.paddingRight },
      ],
      { duration: MOTION_DURATION, easing: "ease-out" },
    );
    this.motion.addEventListener("finish", release);
  }

  override componentWillUnmount() {
    this.stop();
  }

  private stop() {
    this.motion?.cancel();
    this.motion = null;
    this.release?.();
  }

  override render() {
    return null;
  }
}

function SidebarColumn({ className, ref, children, ...props }: React.ComponentProps<"aside">) {
  const { collapsed } = useSidebar();
  const column = React.useRef<HTMLElement | null>(null);
  // Returns a cleanup, so React calls it on detach instead of calling the ref with null: a caller's callback ref then
  // gets its own cleanup run if it returned one, and null otherwise, as it would on the <aside> itself.
  const setRef = React.useCallback(
    (node: HTMLElement) => {
      column.current = node;
      const cleanup = typeof ref === "function" ? ref(node) : undefined;
      if (ref && typeof ref !== "function") ref.current = node;
      return () => {
        column.current = null;
        if (typeof cleanup === "function") cleanup();
        else if (typeof ref === "function") ref(null);
        else if (ref) ref.current = null;
      };
    },
    [ref],
  );
  return (
    <aside
      ref={setRef}
      data-slot="sidebar"
      data-collapsed={collapsed ? "" : undefined}
      className={cn(
        "flex h-full shrink-0 flex-col overflow-hidden bg-sidebar py-4 whitespace-nowrap text-sidebar-foreground",
        collapsed ? "w-16 px-3" : "w-62 px-4",
        className,
      )}
      {...props}
    >
      {children}
      <ColumnMotion column={column} collapsed={collapsed} />
    </aside>
  );
}

/**
 * The column of an app: a header (the brand, an account switcher), navigation and a footer row of icon buttons. It
 * collapses to a 64px icon rail, where each row keeps only its icon and shows its name in a tooltip, and expands to
 * 248px rows. The page gives it a height and a place, such as `sticky top-0 h-dvh`, and `ink` for the brand shell.
 * The state is the sidebar's own unless the page controls it (`collapsed`, `onCollapsedChange`). To keep it across
 * reloads, read a cookie on the server into `defaultCollapsed` and name it in `cookieName`, which the sidebar writes
 * after each change; or store it any other way from `onCollapsedChange`. `shortcut` adds ⌘ or Ctrl and a letter.
 * Rows and menus inside read the state with useSidebar (use-sidebar.ts), so a project's own row can shrink with it.
 * Under a SidebarProvider the sidebar uses that provider's state, and its own state props are ignored.
 * Its width moves as it folds and opens, while the page beside it in the same flex row (or beside the wrapper that holds
 * it alone) keeps its width and slides, taking its new width once the motion ends: a long table there is laid out
 * once, not on every frame.
 */
function Sidebar({
  collapsed,
  defaultCollapsed,
  onCollapsedChange,
  cookieName,
  shortcut,
  ...props
}: SidebarStateProps & React.ComponentProps<"aside">) {
  const provided = React.useContext(SidebarContext);
  if (provided) return <SidebarColumn {...props} />;
  return (
    <SidebarProvider
      collapsed={collapsed}
      defaultCollapsed={defaultCollapsed}
      onCollapsedChange={onCollapsedChange}
      cookieName={cookieName}
      shortcut={shortcut}
    >
      <SidebarColumn {...props} />
    </SidebarProvider>
  );
}

/** The top of the column: the brand, an account or workspace switcher. Centred on the rail. */
function SidebarHeader({ className, ...props }: React.ComponentProps<"div">) {
  const { collapsed } = useSidebar();
  return (
    <div
      data-slot="sidebar-header"
      className={cn("flex shrink-0 flex-col gap-2 pb-4", collapsed && "items-center", className)}
      {...props}
    />
  );
}

/**
 * A navigation landmark of rows, named by `label` ("Main", "Folders") in the page's language. It scrolls on its own
 * when the rows outgrow the column, so the header and footer stay put.
 */
function SidebarNav({
  label,
  className,
  ...props
}: Omit<React.ComponentProps<"nav">, "aria-label"> & {
  /** The landmark's name. */
  label: string;
}) {
  const { collapsed } = useSidebar();
  return (
    <nav
      data-slot="sidebar-nav"
      aria-label={label}
      className={cn(
        "-mx-1 flex min-h-0 flex-col gap-0.5 overflow-x-hidden overflow-y-auto px-1",
        collapsed && "items-center",
        className,
      )}
      {...props}
    />
  );
}

/**
 * The product or module the sidebar belongs to, at the top of the column, as a button that opens the way to the others:
 * pass it as the trigger of a DropdownMenu (`<DropdownMenuTrigger render={<SidebarSwitcher … />} />`)
 * whose items carry ⌃1, ⌃2 and so on. `icon` is the module's tile or the brand mark; on the rail only the icon shows and
 * `label` stays its accessible name.
 */
function SidebarSwitcher({
  icon,
  label,
  className,
  ...props
}: Omit<React.ComponentProps<"button">, "children"> & {
  /** The module's tile or mark, about 18px; hidden from assistive technology, which reads `label`. */
  icon: React.ReactNode;
  /** The module's name, such as "Mail". */
  label: string;
}) {
  const { collapsed } = useSidebar();
  return (
    <button
      type="button"
      data-slot="sidebar-switcher"
      className={cn(
        "flex h-8 min-w-0 shrink-0 items-center gap-2 rounded-control text-left text-base font-semibold transition-colors duration-100 hover:bg-control focus-visible:-outline-offset-2 aria-expanded:bg-control motion-reduce:transition-none [&_svg]:pointer-events-none [&_svg]:shrink-0",
        collapsed ? "size-9 justify-center px-0" : "w-full px-2",
        className,
      )}
      {...props}
    >
      <span aria-hidden="true" data-slot="sidebar-switcher-icon" className="inline-flex shrink-0">
        {icon}
      </span>
      <span className={collapsed ? "sr-only" : "min-w-0 flex-1 truncate"}>{label}</span>
      {!collapsed && <ChevronDownIcon aria-hidden="true" className="size-3.5 text-muted-foreground" />}
    </button>
  );
}

/**
 * A named set of rows inside SidebarNav: the shared mailboxes, the labels, the operations pages. The name is a small
 * label above the rows, and it names the group; on the rail the name gives way to a short hairline.
 */
function SidebarGroup({
  label,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<"div">, "aria-labelledby"> & {
  /** The group's name, in the page's language. */
  label: string;
}) {
  const { collapsed } = useSidebar();
  const id = React.useId();
  return (
    <div
      role="group"
      aria-labelledby={id}
      data-slot="sidebar-group"
      className={cn("flex flex-col gap-0.5 pt-3", collapsed && "items-center", className)}
      {...props}
    >
      <span
        id={id}
        data-slot="sidebar-group-label"
        className={collapsed ? "sr-only" : "truncate px-3 pb-1 text-2xs font-medium text-muted-foreground select-none"}
      >
        {label}
      </span>
      {collapsed && <hr aria-hidden="true" className="mb-1 w-6 shrink-0 border-sidebar-border" />}
      {children}
    </div>
  );
}

/**
 * The rows used less, folded under a "More" row that turns into "Less" once open and shows them below it, so the
 * column shows what is used every day and one row for the rest. The rows stay in the page while folded, hidden, and
 * the toggle says whether they are shown (aria-expanded). The state is the group's own, from `defaultOpen`, unless the
 * page passes `open`.
 */
function SidebarMore({
  moreLabel,
  lessLabel,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  children,
}: {
  /** The toggle's name while folded, such as "More". */
  moreLabel: string;
  /** The toggle's name while open, such as "Less". */
  lessLabel: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: React.ReactNode;
}) {
  const [innerOpen, setInnerOpen] = React.useState(defaultOpen);
  const open = openProp ?? innerOpen;
  const id = React.useId();
  return (
    <>
      <SidebarItem
        icon={open ? <ChevronUpIcon /> : <ChevronDownIcon />}
        label={open ? lessLabel : moreLabel}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => {
          if (openProp === undefined) setInnerOpen(!open);
          onOpenChange?.(!open);
        }}
      />
      <div id={id} data-slot="sidebar-more" hidden={!open} className="contents">
        {children}
      </div>
    </>
  );
}

/** A hairline between two groups of rows; shorter on the rail. */
function SidebarSeparator({ className, ...props }: React.ComponentProps<"hr">) {
  const { collapsed } = useSidebar();
  return (
    <hr
      data-slot="sidebar-separator"
      aria-hidden="true"
      className={cn("my-2 shrink-0 border-sidebar-border", collapsed ? "mx-auto w-6" : "mx-3", className)}
      {...props}
    />
  );
}

/** The bottom row of icon buttons (theme, language, the toggle); a column on the rail. */
function SidebarFooter({ className, ...props }: React.ComponentProps<"div">) {
  const { collapsed } = useSidebar();
  return (
    <div
      data-slot="sidebar-footer"
      className={cn("mt-auto flex shrink-0 items-center gap-1 pt-3", collapsed && "flex-col", className)}
      {...props}
    />
  );
}

/**
 * One row: a name, and at the end a count or a dot. The row is words alone; its icon stands in for the name on the
 * rail, unless `showIcon` keeps it beside the name, for a picture that tells rows apart: a label's color, an account's
 * avatar. `current` marks the page being shown (aria-current="page") in bold ink, with no fill behind it. A button unless `render`
 * gives another element, such as the router's link: `<SidebarItem render={<Link href="/inbox" />} icon={…} label="Inbox" />`.
 * `count` is a quiet number, or any short text such as "3/10"; with `attention` it is set in bold ink,
 * for something waiting on the person (unread, pending). `countLabel` is how it is read ("12 unread"), in place of the
 * bare number. `dot` marks the row without a number. On the rail the row is its icon, the name and count move to a
 * tooltip and stay in its accessible name, and `attention` or `dot` shows as a dot on the icon.
 * `hint` follows the name in that tooltip, such as a `<kbd>` with the shortcut that opens the page. With a hint the
 * expanded row has a tooltip too, holding the hint alone, since the row already shows its name; give the row
 * `aria-keyshortcuts` for the shortcut, as the caps are decorative.
 */
function SidebarItem({
  icon,
  showIcon = false,
  label,
  count,
  countLabel,
  attention = false,
  dot = false,
  current = false,
  render,
  hint,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<"button">, "children"> & {
  /** The row's icon, shown on the rail; it is hidden from assistive technology, which reads `label`. */
  icon: React.ReactNode;
  /** Keeps the icon beside the name while the sidebar is expanded. */
  showIcon?: boolean;
  /** The row's name: the row itself, and on the rail the tooltip. */
  label: string;
  count?: React.ReactNode;
  /** How the count is read, such as "12 unread"; without it the count is read as shown. */
  countLabel?: string;
  /** The count, or the dot, asks for the person's attention. */
  attention?: boolean;
  /** A dot at the end, or on the icon on the rail, for something new without a number. */
  dot?: boolean;
  current?: boolean;
  /** The element that becomes the row, such as a link. */
  render?: RenderProp;
  /** Shown after the name in the tooltip, such as the shortcut; with one the expanded row shows it in a tooltip too. */
  hint?: React.ReactNode;
  /** More of the row after the count and dot, such as a status light the project places itself or a visually hidden word. */
  children?: React.ReactNode;
}) {
  const { collapsed } = useSidebar();
  // Open for the layout it opened in: folding or unfolding under an open tooltip closes it, so the other layout does
  // not show it until the row is hovered or focused again.
  const [openIn, setOpenIn] = React.useState<boolean | null>(null);
  const [layout, setLayout] = React.useState(collapsed);
  if (layout !== collapsed) {
    // Forgotten as the layout changes, so changing back does not bring it back either.
    setLayout(collapsed);
    setOpenIn(null);
  }
  const hasHint = hint !== undefined && hint !== null && hint !== false && hint !== "";
  // The expanded row already shows its name, so it has a tooltip only for a hint.
  const tooltipShown = collapsed || hasHint;
  const hasCount = count !== undefined && count !== null && count !== false;
  const marked = collapsed ? attention || dot : dot && !hasCount;

  const row = renderElement(
    "button",
    {
      "data-slot": "sidebar-item",
      "data-current": current ? "" : undefined,
      "aria-current": current ? "page" : undefined,
      // null rather than undefined, so the tooltip trigger's type="button" does not land on a link given as `render`.
      type: render === undefined ? "button" : null,
      // Nor its description while the tooltip is off: an expanded row without a hint has nothing to describe it.
      "aria-describedby": tooltipShown ? undefined : null,
      className: cn(
        "group/sidebar-item relative flex h-8 shrink-0 items-center gap-2 rounded-control text-left text-base text-muted-foreground hover:bg-control hover:text-foreground focus-visible:-outline-offset-2 disabled:pointer-events-none disabled:opacity-50 data-current:font-semibold data-current:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        collapsed
          ? "size-9 justify-center px-0 data-current:bg-sidebar-accent data-current:shadow-control data-current:hover:bg-sidebar-accent"
          : "w-full px-3",
        attention && "text-foreground",
        className,
      ),
      ...props,
      children: (
        <>
          {(collapsed || showIcon) && (
            <span aria-hidden="true" data-slot="sidebar-item-icon" className="inline-flex shrink-0">
              {icon}
            </span>
          )}
          <span data-slot="sidebar-item-label" className={collapsed ? "sr-only" : "min-w-0 flex-1 truncate"}>
            {label}
          </span>
          {hasCount && (
            <span
              data-slot="sidebar-item-count"
              data-attention={attention || undefined}
              aria-hidden={countLabel !== undefined ? true : undefined}
              className={cn(
                collapsed
                  ? countLabel !== undefined
                    ? "hidden"
                    : "sr-only"
                  : attention
                    ? "text-xs font-semibold text-foreground tabular-nums"
                    : "text-xs text-muted-foreground tabular-nums",
              )}
            >
              {count}
            </span>
          )}
          {countLabel !== undefined && hasCount && <span className="sr-only">{countLabel}</span>}
          {marked && (
            <span
              aria-hidden="true"
              data-slot="sidebar-item-dot"
              className={cn(
                "size-1.5 shrink-0 rounded-full bg-unread",
                collapsed &&
                  "absolute top-1.5 right-1.5 size-2 ring-2 ring-sidebar group-data-current/sidebar-item:ring-sidebar-accent",
              )}
            />
          )}
          {children}
        </>
      ),
    },
    render,
  );

  return (
    // The expanded row already shows its name, so its tooltip only opens for a hint.
    <Tooltip
      disabled={!tooltipShown}
      type="description"
      open={tooltipShown && openIn === collapsed}
      onOpenChange={(next) => setOpenIn(next ? collapsed : null)}
    >
      <TooltipTrigger render={row} />
      <TooltipContent side="right" className={hasHint ? "flex items-center gap-2" : undefined}>
        {collapsed && (
          <span>
            {label}
            {hasCount && <span className="ml-1.5 text-muted-foreground tabular-nums">{countLabel ?? count}</span>}
          </span>
        )}
        {hint}
      </TooltipContent>
    </Tooltip>
  );
}

/**
 * The button that collapses and expands the sidebar, with the panel icon for what it will do. Its name is what it
 * will do (`collapseLabel` or `expandLabel`), shown in a tooltip with `hint` beside it, such as a `<kbd>` with the
 * shortcut. When the sidebar has a shortcut, aria-keyshortcuts announces it.
 */
function SidebarToggle({
  expandLabel,
  collapseLabel,
  hint,
  className,
  onClick,
  variant = "ghost",
  size = "icon",
  ...props
}: Omit<React.ComponentProps<typeof Button>, "children" | "aria-label" | "render"> & {
  /** The name while collapsed, such as "Expand sidebar". */
  expandLabel: string;
  /** The name while expanded, such as "Collapse sidebar". */
  collapseLabel: string;
  /** Shown after the name in the tooltip, such as the shortcut. */
  hint?: React.ReactNode;
}) {
  const { collapsed, toggle, shortcut } = useSidebar();
  const label = collapsed ? expandLabel : collapseLabel;
  const key = shortcut?.toUpperCase();
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            data-slot="sidebar-toggle"
            variant={variant}
            size={size}
            aria-label={label}
            aria-keyshortcuts={key ? `Meta+${key} Control+${key}` : undefined}
            className={cn("shrink-0", className)}
            onClick={(event) => {
              onClick?.(event);
              if (!event.defaultPrevented) toggle();
            }}
            {...props}
          />
        }
      >
        {collapsed ? <PanelLeftOpenIcon /> : <PanelLeftCloseIcon />}
      </TooltipTrigger>
      <TooltipContent side="right" className="flex items-center gap-2">
        {label}
        {hint}
      </TooltipContent>
    </Tooltip>
  );
}

export {
  Sidebar,
  SidebarProvider,
  SidebarHeader,
  SidebarSwitcher,
  SidebarNav,
  SidebarGroup,
  SidebarMore,
  SidebarSeparator,
  SidebarFooter,
  SidebarItem,
  SidebarToggle,
};
