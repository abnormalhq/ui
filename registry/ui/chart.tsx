"use client";

import * as React from "react";
import { areaY, bandX, barY, defineChart, dot, group, lineY, ruleY, whenFocused } from "@tanstack/charts";
import { crosshair } from "@tanstack/charts/crosshair";
import { focusGroupX } from "@tanstack/charts/focus";
import { Chart } from "@tanstack/charts/react";
import { scaleBand } from "@tanstack/charts/scales/band";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { tooltip } from "@tanstack/charts/tooltip";
import { cn } from "@/lib/utils";

/**
 * One line or one set of bars: `values` holds a number or `null` for each step of the chart's `times`, in the same
 * order. `color` is a chart token such as `var(--chart-1)`, taken in the fixed order and kept with the series when
 * others are filtered out, so a series never changes color.
 */
type ChartSeries = {
  key: string;
  label: string;
  color: string;
  values: readonly (number | null)[];
};

/** One value of one series at one step, the shape the marks read. */
type ChartRow = { series: string; color: string; time: number; value: number | null };

/*
 * The theme handed to TanStack Charts through the CSS variables it reads: the four categorical chart colors, the card
 * behind focus markers, and the tooltip drawn as the theme's popover. Axis text follows the inherited `color`, the
 * secondary text color, and the grid is drawn in the border color.
 */
const CHART_THEME = {
  "--ts-chart-1": "var(--chart-1)",
  "--ts-chart-2": "var(--chart-2)",
  "--ts-chart-3": "var(--chart-3)",
  "--ts-chart-4": "var(--chart-4)",
  "--ts-chart-focus-fill": "var(--card)",
  "--ts-chart-crosshair-marker-fill": "var(--card)",
  "--ts-chart-crosshair-label-halo": "var(--card)",
  "--ts-chart-tooltip-background": "var(--popover)",
  "--ts-chart-tooltip-color": "var(--popover-foreground)",
  "--ts-chart-tooltip-border": "1px solid var(--border)",
  "--ts-chart-tooltip-border-radius": "var(--radius-control)",
  "--ts-chart-tooltip-shadow": "var(--shadow-popover)",
  "--ts-chart-tooltip-font": "400 var(--text-xs) / 1.5 var(--font-sans)",
  "--ts-chart-tooltip-padding": "0.5rem 0.75rem",
  "--ts-chart-tooltip-active-row-background": "transparent",
  "--ts-chart-tooltip-active-row-shadow": "none",
  "--ts-chart-tooltip-active-row-font-weight": "600",
} as React.CSSProperties;

const GRID = { stroke: "var(--border)", strokeOpacity: 1 };
// Tick labels in the theme's smallest text, at full strength since the host's color is already the secondary text
// color, and thinned so that neighbours keep a gap between them on a narrow screen.
const TICK_LABELS = { fontSize: 12, opacity: 1, thin: { minGap: 12 } };

// Every step has an invisible target (see TimeSeriesChart), and focus always lands on it: the pointer and the arrow
// keys then agree on one point per step, where TanStack's grouped focus would let the pointer pick a bar or a line
// point that the arrow keys' order, which keeps the highest point of each step, does not hold, and restart from the
// first step. The step's values follow the target in the focused group.
const STEP_TARGET = "chart-step";
const isStepTarget = (point: { markId: string }) => point.markId === STEP_TARGET;
function targetFirst<TPoint extends { markId: string }>(points: readonly TPoint[]): TPoint[] {
  const target = points.find(isStepTarget);
  return target ? [target, ...points.filter((point) => point !== target)] : [...points];
}
// The pointer over a value's dot focuses that value's step, even where the dot reaches past the halfway mark to the
// step before it on a dense chart; elsewhere it focuses the nearest step. The radius is the dot's painted edge, ring
// included. The step's target still anchors the group: a dot and a target share the same empty group, a group keeps
// one point of each, and the arrow keys know only targets.
const VALUE_DOT = "chart-value-dot";
const VALUE_HIT_RADIUS = 5;
function valueUnder<TPoint extends { markId: string; x: number; y: number }>(
  points: readonly TPoint[],
  x: number,
  y: number,
): TPoint | undefined {
  let nearest: TPoint | undefined;
  let distance = VALUE_HIT_RADIUS;
  for (const point of points) {
    if (!point.markId.startsWith(VALUE_DOT)) continue;
    const next = Math.hypot(point.x - x, point.y - y);
    if (next > distance) continue;
    nearest = point;
    distance = next;
  }
  return nearest;
}
const STEP_FOCUS: typeof focusGroupX = {
  resolve: (points, context) => {
    const value = valueUnder(points, context.x, context.y);
    if (!value) return targetFirst(focusGroupX.resolve(points, context));
    const target = points.find((point) => isStepTarget(point) && point.xValue === value.xValue);
    return targetFirst(focusGroupX.group(points, { point: target ?? value }));
  },
  group: (points, context) => targetFirst(focusGroupX.group(points, context)),
  navigation: (points) => focusGroupX.navigation(points.filter(isStepTarget)),
};

/** The value axis's top: the largest single value, or the largest sum of one step when the bars are stacked. */
function seriesPeak(series: readonly ChartSeries[], count: number, stacked: boolean): number {
  let peak = 0;
  for (let index = 0; index < count; index++) {
    if (stacked)
      peak = Math.max(
        peak,
        series.reduce((sum, item) => sum + Math.max(0, item.values[index] ?? 0), 0),
      );
    else for (const item of series) peak = Math.max(peak, item.values[index] ?? 0);
  }
  return peak;
}

/**
 * Round ticks for the value axis from 0 to just above `peak`: steps of 1, 2, 2.5 or 5 × 10ⁿ, about four of them. A
 * caller passes its own to TimeSeriesChart's `yTicks` when the values want other steps, such as whole megabytes.
 */
function niceTicks(peak: number, count = 4): number[] {
  if (!(peak > 0)) return [0, 1];
  const rough = peak / count;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const normalized = rough / magnitude;
  const step =
    (normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10) * magnitude;
  const ticks = [0];
  while ((ticks[ticks.length - 1] ?? 0) < peak) ticks.push(Number((ticks.length * step).toPrecision(12)));
  return ticks;
}

/**
 * The series' names above a chart of two or more: a short line for each in a line chart, a square in a bar chart.
 * `extra` adds a few words after a name, such as the series' total.
 */
function ChartLegend({
  series,
  kind = "lines",
  extra,
  className,
  ...props
}: Omit<React.ComponentProps<"ul">, "children"> & {
  series: readonly ChartSeries[];
  kind?: "lines" | "bars";
  extra?: (series: ChartSeries) => React.ReactNode;
}) {
  return (
    <ul
      data-slot="chart-legend"
      className={cn("flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground", className)}
      {...props}
    >
      {series.map((item, index) => (
        <li key={`${index}:${item.key}`} className="flex items-center gap-1.5">
          <span
            aria-hidden
            className={kind === "bars" ? "size-2.5 rounded-xs" : "h-0.5 w-3 rounded-full"}
            style={{ background: item.color }}
          />
          <span className="text-foreground">{item.label}</span>
          {extra && <span className="tabular-nums">{extra(item)}</span>}
        </li>
      ))}
    </ul>
  );
}

/**
 * Values over time, drawn with TanStack Charts: lines (with the area under a lone line when `area` is set) or bars,
 * stacked when `stacked` is set. A null value leaves a gap. Pointing at the chart, or focusing it and using the arrow
 * keys, Home and End, moves a crosshair from step to step, and a tooltip in the theme's popover lists every series at
 * that step, a dash where one has no value. It renders on the server at `initialWidth` and then follows its box.
 *
 * `times` are the steps in order, in whatever unit the formatters read (milliseconds, Unix seconds), evenly spaced for
 * bars. The chart writes no words of its own: the axis labels, tooltip values and the line shown with no data all come
 * from the caller, so they follow the page's language and time zone.
 */
function TimeSeriesChart({
  label,
  description,
  times,
  series,
  kind = "lines",
  stacked = false,
  area = false,
  height = 200,
  initialWidth,
  yTicks,
  xTicks,
  formatValue,
  formatTick,
  formatTime,
  formatStep,
  empty,
  className,
}: {
  /** The chart's accessible name, such as "Messages sent per hour". */
  label: string;
  /** A sentence that adds to the name for screen readers. */
  description?: string;
  times: readonly number[];
  series: readonly ChartSeries[];
  kind?: "lines" | "bars";
  stacked?: boolean;
  /** Fill the area under the line when there is a single series. */
  area?: boolean;
  height?: number;
  /** The width rendered on the server, before the chart measures its box. */
  initialWidth?: number;
  /** The value axis's ticks, from 0 up; the last one is its top. Round steps from niceTicks when left out. */
  yTicks?: readonly number[];
  /**
   * The times to label on the time axis, spaced automatically when left out. Each is one of `times` in a bar chart, whose
   * axis has a slot for each step and none between them; a line chart also labels a time between two steps.
   */
  xTicks?: readonly number[];
  /** A value in the tooltip, such as "1,204" or "38 ms". */
  formatValue: (value: number) => string;
  /** A tick of the value axis, when it should read differently from formatValue, such as with no decimals. */
  formatTick?: (value: number) => string;
  /** A tick of the time axis, such as "09:00" or "11-14". */
  formatTime: (time: number) => string;
  /** The tooltip's heading for a step, such as "11-14 09:00–10:00". formatTime when left out. */
  formatStep?: (time: number) => string;
  /** What to show over the chart when no series has a value, such as "No data in this range". */
  empty?: React.ReactNode;
  className?: string;
}) {
  const count = times.length;
  const hasData = series.some((item) => item.values.some((value) => value !== null));
  const ticks = React.useMemo(
    () => yTicks ?? niceTicks(seriesPeak(series, count, kind === "bars" && stacked)),
    [yTicks, series, count, kind, stacked],
  );

  const definition = React.useMemo(() => {
    // Rows name their series by position, so two series that share a key still draw as two.
    const rows: ChartRow[] = series.flatMap((item, position) =>
      times.map((time, index) => ({
        series: String(position),
        color: item.color,
        time,
        value: item.values[index] ?? null,
      })),
    );
    // A target the height of the plot at every step, painted under the data and never seen, so the pointer and the
    // arrow keys also stop at a step where no series has a value: a gap in a line, or a step of zero bars.
    const targets = bandX(
      times.map((time) => ({ time })),
      { id: STEP_TARGET, x: "time", key: (row) => String(row.time), fill: "transparent", fillOpacity: 0 },
    );
    const step = new Map(times.map((time, index) => [time, index]));
    const top = ticks[ticks.length - 1] ?? 1;
    const tick = formatTick ?? formatValue;
    const heading = formatStep ?? formatTime;
    const y = {
      scale: scaleLinear().domain([0, top]),
      grid: GRID,
      axis: { line: false, ticks: { values: ticks, size: 0, format: tick }, tickLabels: TICK_LABELS },
    };
    const xAxis = {
      line: false,
      tickLabels: TICK_LABELS,
      ticks: xTicks ? { values: xTicks, size: 0, format: formatTime } : { size: 0, format: formatTime },
    };
    const content = (points: readonly { xValue: unknown }[], context: { primaryPoint?: { xValue: unknown } }) => {
      const at = Number((context.primaryPoint ?? points[0])?.xValue);
      const index = step.get(at) ?? -1;
      return {
        title: heading(at),
        rows: series.map((item) => {
          const value = item.values[index];
          return { label: item.label, value: value == null ? "—" : formatValue(value), color: item.color };
        }),
      };
    };
    const interaction = {
      focus: STEP_FOCUS,
      maxFocusDistance: Number.POSITIVE_INFINITY,
      // The built-in ring marks one point, which may be an empty step's target; lines ring every value of the focused
      // step themselves, and bars have the band behind them instead.
      focusRing: false,
      // A click or Enter would otherwise pin the tooltip, and a pinned reading stays put as the pointer moves on.
      tooltip: {
        use: tooltip,
        content,
        anchor: "group-center" as const,
        placement: ["right", "left"] as const,
        sticky: false,
      },
    };

    if (kind === "bars") {
      // A missing or zero value draws no bar, rather than a sliver on the axis.
      const bars = rows.filter((row) => row.value);
      return defineChart({
        // The band behind the hovered step comes before every other mark, so it is painted under the bars.
        marks: [
          crosshair({ x: { band: true }, y: false }),
          targets,
          barY(bars, {
            x: "time",
            y: "value",
            z: "series",
            key: (row) => `${row.series}:${row.time}`,
            fill: (row) => row.color,
            maxThickness: 24,
            radius: { end: 4 },
            ...(stacked ? {} : { layout: group() }),
          }),
        ],
        scales: {
          x: {
            scale: scaleBand<number>()
              .domain([...times])
              .padding(0.1),
            axis: xAxis,
          },
          y,
        },
        ...interaction,
      });
    }

    const lone = series.length === 1;
    // A value with no neighbour draws nothing as a line, so it gets a dot, as does each line's latest value.
    const ends = series.map((item, position) => {
      const last = item.values.findLastIndex((value) => value !== null);
      const rows = item.values.flatMap((value, index) =>
        value !== null && (index === last || (item.values[index - 1] == null && item.values[index + 1] == null))
          ? [{ time: times[index] ?? 0, value }]
          : [],
      );
      return dot(rows, {
        id: `${VALUE_DOT}-${position}`,
        x: "time",
        y: "value",
        fill: item.color,
        stroke: "var(--card)",
        strokeWidth: 2,
        r: 4,
      });
    });
    // A ring on each series' value at the focused step.
    const rings = series.map((item) =>
      whenFocused(
        dot(
          item.values.flatMap((value, index) => (value === null ? [] : [{ time: times[index] ?? 0, value }])),
          { x: "time", y: "value", fill: "var(--card)", stroke: item.color, strokeWidth: 2, r: 4 },
        ),
        { match: "x" },
      ),
    );
    const marks = [
      targets,
      ...(area && lone
        ? [
            areaY(rows, {
              x: "time",
              y2: "value",
              y1: 0,
              z: "series",
              fill: (row: ChartRow) => row.color,
              fillOpacity: 0.1,
            }),
          ]
        : []),
      lineY(rows, {
        x: "time",
        y: "value",
        z: "series",
        key: (row) => `${row.series}:${row.time}`,
        stroke: (row) => row.color,
        strokeWidth: 2,
      }),
      ...ends,
      crosshair({ x: true, y: false }),
      ...rings,
    ];
    // A label centred on a tick at either end of the line would run past the plot and under the value axis's labels,
    // so those lean inward.
    const first = times[0] ?? 0;
    const last = times[count - 1] ?? 1;
    const edge = (last - first) * 0.04;
    const lineAxis = {
      ...xAxis,
      tickLabels: {
        ...TICK_LABELS,
        anchor: ({ value }: { value: number }) =>
          value - first <= edge ? ("start" as const) : last - value <= edge ? ("end" as const) : ("middle" as const),
      },
    };
    return defineChart({
      marks,
      scales: {
        x: { scale: scaleLinear().domain([first, last]), axis: lineAxis },
        y,
      },
      ...interaction,
    });
  }, [series, times, count, kind, stacked, area, ticks, xTicks, formatValue, formatTick, formatTime, formatStep]);

  // TanStack Charts closes only a pinned tooltip on Escape, so the one that follows the arrow keys is closed here. The
  // listener runs on the window as the key goes down, ahead of a dialog's own listener on the document, so Escape closes
  // the reading first and the dialog only once no step is focused.
  const box = React.useRef<HTMLDivElement>(null);
  const clearFocus = React.useRef<(() => void) | null>(null);
  const focused = React.useRef(false);
  React.useEffect(() => {
    const view = box.current?.ownerDocument.defaultView;
    if (!view) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !focused.current || !clearFocus.current) return;
      if (!(event.target instanceof Node) || !box.current?.contains(event.target)) return;
      event.preventDefault();
      event.stopPropagation();
      clearFocus.current();
    };
    view.addEventListener("keydown", onKeyDown, true);
    return () => view.removeEventListener("keydown", onKeyDown, true);
  }, []);

  return (
    <div
      ref={box}
      data-slot="chart"
      className={cn("relative min-w-0 text-2xs text-muted-foreground tabular-nums", className)}
    >
      <Chart
        definition={definition}
        onRender={(context) => {
          clearFocus.current = () => context.interaction.setControlledFocus(null);
        }}
        onFocusChange={(point) => {
          focused.current = point !== null;
        }}
        ariaLabel={label}
        ariaDescription={description}
        height={height}
        initialWidth={initialWidth}
        className="[&_svg]:rounded-control"
        style={CHART_THEME}
      />
      {!hasData && empty && (
        <p className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-sm text-muted-foreground">
          {empty}
        </p>
      )}
    </div>
  );
}

/**
 * A small line of values over time with no axes, beside the numbers it pictures in a table or a row, so it is hidden
 * from screen readers. A lone value or two get dots, since they make no line. `alerts` are the times to mark with a
 * dot on the floor in the destructive color, such as steps where most checks failed.
 */
function Sparkline({
  label,
  times,
  values,
  from,
  to,
  color = "var(--chart-1)",
  alerts = [],
  width = 112,
  height = 24,
  className,
}: {
  /** What it pictures, such as "Delay over the last 24 hours": the name the chart's SVG carries, though it is hidden. */
  label: string;
  times: readonly number[];
  values: readonly (number | null)[];
  /** The start and end of the time axis, when the range is wider than the values. */
  from?: number;
  to?: number;
  color?: string;
  alerts?: readonly number[];
  width?: number;
  height?: number;
  className?: string;
}) {
  const definition = React.useMemo(() => {
    const rows = times.map((time, index) => ({ time, value: values[index] ?? null }));
    const valued = rows.filter((row) => row.value !== null);
    const peak = Math.max(1, ...valued.map((row) => row.value ?? 0));
    return defineChart({
      marks: [
        ruleY([0], { stroke: "var(--border)" }),
        lineY(rows, { x: "time", y: "value", stroke: color, strokeWidth: 1.5 }),
        ...(valued.length < 3 ? [dot(valued, { x: "time", y: "value", fill: color, r: 2 })] : []),
        dot(
          alerts.map((time) => ({ time, value: 0 })),
          { x: "time", y: "value", fill: "var(--destructive)", r: 2 },
        ),
      ],
      scales: {
        x: { scale: scaleLinear().domain([from ?? times[0] ?? 0, to ?? times[times.length - 1] ?? 1]), axis: false },
        y: { scale: scaleLinear().domain([0, peak]), axis: false },
      },
      margin: { top: 3, right: 2, bottom: 2, left: 2 },
      keyboard: false,
      pointer: false,
    });
  }, [times, values, from, to, color, alerts]);
  return (
    <div aria-hidden data-slot="sparkline" className={cn("shrink-0", className)}>
      <Chart definition={definition} ariaLabel={label} width={width} height={height} tabIndex={-1} />
    </div>
  );
}

export { ChartLegend, Sparkline, TimeSeriesChart, type ChartSeries };
