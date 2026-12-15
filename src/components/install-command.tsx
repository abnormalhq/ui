"use client";

import { useSyncExternalStore } from "react";
import { CodeBlock } from "@/components/ui/code-block";
import { CopyButton } from "@/components/ui/copy-button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

const runners = { pnpm: "pnpm dlx", npm: "npx", yarn: "yarn dlx", bun: "bunx" } as const;
type Manager = keyof typeof runners;
const key = "abnormal-ui:package-manager";
const isManager = (value: string | null | undefined): value is Manager => !!value && Object.hasOwn(runners, value);

function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener(key, notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener(key, notify);
  };
}

// Keep all the commands on the page in sync even if a browser refuses to save the choice.
let unsaved: Manager | undefined;
function preference(): Manager {
  if (unsaved) return unsaved;
  try {
    const saved = window.localStorage.getItem(key);
    if (isManager(saved)) return saved;
  } catch {
    // Browsers can disable storage altogether.
  }
  return "pnpm";
}

function select(value: string | undefined) {
  if (!isManager(value)) return;
  try {
    window.localStorage.setItem(key, value);
    unsaved = undefined;
  } catch {
    unsaved = value;
  }
  window.dispatchEvent(new Event(key));
}

const initial = (): Manager => "pnpm";

export function InstallCommand({
  command,
  managerLabel,
  copy,
}: {
  /** The part shared by all runners, starting at shadcn@latest. */
  command: string;
  managerLabel: string;
  copy: { label: string; copiedLabel: string; failedLabel: string };
}) {
  const manager = useSyncExternalStore(subscribe, preference, initial);
  return (
    <div className="grid min-w-0 gap-2">
      <ToggleGroup
        variant="outline"
        size="sm"
        className="max-w-full flex-wrap"
        aria-label={managerLabel}
        value={[manager]}
        onValueChange={([next]) => {
          select(next);
        }}
        deselectable={false}
      >
        {Object.keys(runners).map((name) => (
          <ToggleGroupItem key={name} value={name}>
            {name}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <CodeBlock language="bash" action={<CopyButton key={manager} {...copy} />}>
        <span className="sk-function">{runners[manager]}</span>
        {` ${command}`}
      </CodeBlock>
    </div>
  );
}
