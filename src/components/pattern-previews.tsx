import { useTranslations } from "next-intl";
import { BrandMark } from "@/components/ui/brand-mark";
import { StatusLabel } from "@/components/ui/status-label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { UptimeBar } from "@/components/ui/uptime-bar";
import { Workspace, WorkspaceNavigation, WorkspacePane } from "@/components/ui/workspace";

export function DataPreview() {
  const t = useTranslations("Previews");
  return (
    <Workspace>
      <WorkspaceNavigation className="md:w-32">
        <div className="flex items-center gap-2 font-semibold">
          <BrandMark className="size-6" /> {t("console")}
        </div>
        <p className="rounded-control bg-sidebar-accent px-2 py-1.5 font-medium text-foreground">{t("jobs")}</p>
        <p className="mt-auto text-xs text-muted-foreground">{t("sampleWorkspace")}</p>
      </WorkspaceNavigation>
      <WorkspacePane padding="compact" className="gap-4">
        <header>
          <h3 className="text-2xl font-semibold">{t("jobs")}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{t("jobsDescription")}</p>
        </header>
        <Table variant="plain" aria-label={t("jobsLabel")}>
          <TableHeader>
            <TableRow>
              <TableHead>{t("job")}</TableHead>
              <TableHead>{t("state")}</TableHead>
              <TableHead>{t("group")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell className="font-medium">{t("mailImport")}</TableCell>
              <TableCell>
                <StatusLabel tone="success" variant="dot">
                  {t("running")}
                </StatusLabel>
              </TableCell>
              <TableCell>{t("work")}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="font-medium">{t("calendarSync")}</TableCell>
              <TableCell>
                <StatusLabel tone="pending" variant="dot">
                  {t("starting")}
                </StatusLabel>
              </TableCell>
              <TableCell>{t("personal")}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="font-medium">{t("archiveExport")}</TableCell>
              <TableCell>
                <StatusLabel tone="muted" variant="dot">
                  {t("stopped")}
                </StatusLabel>
              </TableCell>
              <TableCell>{t("work")}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </WorkspacePane>
    </Workspace>
  );
}

/*
 * A status page needs no workspace shell, table client code or decorative brand yellow. It follows the status page's rule:
 * a healthy service says nothing and its days are the quiet ink tint, so the one day that went wrong is the only color;
 * a day with no data is a hollow frame. The legend sits under the first strip, where the reader meets the colors.
 */
const STATUS_SAMPLE = {
  mail: { degraded: [17], none: [], value: "99.97%" },
  console: { degraded: [], none: [], value: "100%" },
  website: { degraded: [], none: [0, 1], value: "100%" },
} as const;

const LEGEND = [
  ["up", "legendUp"],
  ["degraded", "legendDegraded"],
  ["down", "legendDown"],
  ["none", "legendNone"],
] as const;

export function StatusPreview() {
  const t = useTranslations("Previews");
  return (
    <div className="grid gap-5 rounded-panel border border-border p-4 md:p-6">
      <header className="flex items-center gap-2">
        <BrandMark className="size-6" />
        <h3 className="font-heading text-xl font-semibold tracking-heading">{t("serviceStatus")}</h3>
      </header>
      <p className="border-t border-border pt-4 font-heading text-2xl font-semibold tracking-heading">
        {t("allOperational")}
      </p>
      <div className="divide-y divide-border">
        {(["mail", "console", "website"] as const).map((service, index) => {
          const sample = STATUS_SAMPLE[service];
          return (
            <div key={service} className="grid gap-2 py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-medium">{t("services." + service)}</span>
                <span className="text-lg tabular-nums">
                  <span className="sr-only">{t("uptimeValue", { value: sample.value })}</span>
                  <span aria-hidden="true">{sample.value}</span>
                </span>
              </div>
              <UptimeBar
                focusable
                label={t("serviceUptime", { service: t("services." + service) })}
                className="gap-0.5"
                buckets={Array.from({ length: 30 }, (_, day) => {
                  const degraded = (sample.degraded as readonly number[]).includes(day);
                  const none = (sample.none as readonly number[]).includes(day);
                  return {
                    status: none ? "none" : degraded ? "degraded" : "up",
                    title: t(none ? "exampleNoData" : degraded ? "exampleDegraded" : "exampleDay", { day: day + 1 }),
                  };
                })}
              />
              {index === 0 ? (
                <ul
                  aria-label={t("legendLabel")}
                  className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"
                >
                  {LEGEND.map(([status, label]) => (
                    <li key={status} className="flex items-center gap-1.5">
                      <span aria-hidden="true" className="inline-flex h-3 w-2">
                        <UptimeBar label="" className="h-3 w-2" buckets={[{ status }]} />
                      </span>
                      {t(label)}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">{t("illustrativeHistory")}</p>
    </div>
  );
}
