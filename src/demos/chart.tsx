"use client";

import { ChartLegend, Sparkline, TimeSeriesChart, type ChartSeries } from "@/components/ui/chart";

// A day of mail in hourly steps, from 00:00: sent and received follow office hours, and the gateway's delay has a gap
// where it was not measured.
const HOUR = 3_600_000;
const times = Array.from({ length: 24 }, (_, hour) => hour * HOUR);
const sent = [4, 2, 1, 1, 0, 2, 6, 18, 42, 61, 58, 49, 37, 44, 56, 63, 52, 40, 22, 14, 9, 7, 5, 3];
const received = [9, 6, 4, 3, 3, 5, 12, 31, 66, 84, 79, 70, 58, 62, 75, 88, 73, 55, 34, 22, 17, 13, 11, 8];
const delay = [
  ...[180, 172, 168, null, null, 190, 214, 260, 342, 388, 351, 320],
  ...[298, 305, 336, 372, 340, 301, 262, 230, 211, 198, 190, 184],
];

export const defaultCopy = {
  sent: "Sent",
  received: "Received",
  volume: "Messages per hour",
  delay: "Gateway delay",
  noData: "No data",
};

const clock = (time: number) => `${String(Math.floor(time / HOUR) % 24).padStart(2, "0")}:00`;
const hourRange = (time: number) => `${clock(time)}–${clock(time + HOUR)}`;
const count = (value: number) => Math.round(value).toLocaleString("en-US");
const milliseconds = (value: number) => `${Math.round(value)} ms`;

export default function ChartDemo({ copy: overrides = {} }: { copy?: Partial<typeof defaultCopy> } = {}) {
  const copy = { ...defaultCopy, ...overrides };
  const volume: ChartSeries[] = [
    { key: "sent", label: copy.sent, color: "var(--chart-1)", values: sent },
    { key: "received", label: copy.received, color: "var(--chart-2)", values: received },
  ];
  const latency: ChartSeries[] = [{ key: "delay", label: copy.delay, color: "var(--chart-3)", values: delay }];
  const ticks = times.filter((time) => (time / HOUR) % 6 === 0);
  return (
    <div className="grid w-full gap-8">
      <div className="grid gap-3">
        <p className="text-sm font-medium">{copy.volume}</p>
        <ChartLegend series={volume} kind="bars" />
        <TimeSeriesChart
          label={copy.volume}
          times={times}
          series={volume}
          kind="bars"
          stacked
          xTicks={ticks}
          formatValue={count}
          formatTime={clock}
          formatStep={hourRange}
          empty={copy.noData}
        />
      </div>
      <div className="grid gap-3">
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm font-medium">{copy.delay}</p>
          <Sparkline label={copy.delay} times={times} values={delay} color="var(--chart-3)" />
        </div>
        <TimeSeriesChart
          label={copy.delay}
          times={times}
          series={latency}
          area
          xTicks={ticks}
          formatValue={milliseconds}
          formatTime={clock}
          formatStep={hourRange}
          empty={copy.noData}
        />
      </div>
    </div>
  );
}
