import { Bento, BentoDescription, BentoTile, BentoTitle, BentoVisual } from "@/components/ui/bento";

export const defaultCopy = {
  undoTitle: "Undo and schedule",
  undoDescription: "Take a message back for a few seconds after sending, or send it tomorrow morning.",
  sent: "Message sent",
  undo: "Undo",
  scheduled: "Scheduled: tomorrow 09:00",
  searchTitle: "Fast search",
  searchDescription: "Every folder at once, with the matches highlighted.",
  hits: "14 matches",
  codeTitle: "Two-step sign-in",
  codeDescription: "A code on top of the password.",
  ready: "Passkey ready",
};

export default function BentoDemo({ copy: overrides = {} }: { copy?: Partial<typeof defaultCopy> } = {}) {
  const copy = { ...defaultCopy, ...overrides };
  return (
    <Bento asChild className="w-full lg:grid-cols-2">
      <ul role="list">
        <BentoTile asChild wide>
          <li>
            <BentoTitle>{copy.undoTitle}</BentoTitle>
            <BentoDescription>{copy.undoDescription}</BentoDescription>
            <BentoVisual aria-hidden="true" className="h-40">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                <span className="ink inline-flex items-center gap-5 rounded-mark bg-background px-4 py-3 text-base text-foreground shadow-popover">
                  {copy.sent}
                  <span className="font-medium text-highlight underline underline-offset-4">{copy.undo}</span>
                </span>
                <span className="rounded-mark bg-popover px-3 py-2 text-sm shadow-control">{copy.scheduled}</span>
              </div>
            </BentoVisual>
          </li>
        </BentoTile>
        <BentoTile asChild>
          <li>
            <BentoTitle>{copy.searchTitle}</BentoTitle>
            <BentoDescription>{copy.searchDescription}</BentoDescription>
            <BentoVisual aria-hidden="true" className="h-40">
              <div className="flex w-72 items-center justify-between gap-3 rounded-mark bg-popover px-3 py-2.5 text-sm shadow-popover">
                <code className="font-mono">
                  from:<span className="font-medium">alice</span> has:attachment
                </code>
                <span className="rounded-chip bg-indigo-soft px-2 py-0.5 text-xs text-indigo-ink">{copy.hits}</span>
              </div>
            </BentoVisual>
          </li>
        </BentoTile>
        <BentoTile asChild>
          <li>
            <BentoTitle>{copy.codeTitle}</BentoTitle>
            <BentoDescription>{copy.codeDescription}</BentoDescription>
            <BentoVisual aria-hidden="true" className="h-40">
              <div className="flex w-64 items-center justify-between gap-3 rounded-mark bg-popover px-4 py-3 shadow-popover">
                <span className="font-mono text-2xl tracking-[0.18em] tabular-nums">482 913</span>
                <span className="rounded-chip bg-indigo-soft px-2 py-0.5 text-xs text-indigo-ink">{copy.ready}</span>
              </div>
            </BentoVisual>
          </li>
        </BentoTile>
      </ul>
    </Bento>
  );
}
