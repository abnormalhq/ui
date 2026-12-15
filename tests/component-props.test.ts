import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "vitest";
import { componentProps } from "~/component-props";

test("props follow local declarations and the exported name, retaining dependent choices", () => {
  const result = componentProps(`
    interface Fields { label: string; value?: number; }
    type Mode = { open: true; closeLabel: string } | { open: false };
    type Props = React.ComponentProps<"button"> & Fields & Mode;
    function Private({ secret }: { secret: string }) {}
    function Child({ value: current = 0 }: Props) {}
    export { Child as Row };
    export function Tag({ removable = false }: { removable?: boolean }) {}
  `);
  assert.deepEqual(
    result.map(({ component }) => component),
    ["Row", "Tag"],
  );
  assert.deepEqual(result[0]?.fields, [
    { name: "label", type: "string", optional: false, defaultValue: undefined },
    { name: "value", type: "number", optional: true, defaultValue: "0" },
  ]);
  assert.match(result[0].conditions[0] ?? "", /open: true;\s*closeLabel: string;\s*}\s*\|\s*\{\s*open: false;/);
  assert.equal(result[1]?.fields[0]?.defaultValue, "false");
});

test("the registry's required labels, defaults and conditional close buttons appear in the reference", () => {
  const read = (item: string) => componentProps(readFileSync(`registry/ui/${item}.tsx`, "utf8"));
  const button = read("button");
  assert.deepEqual(
    button[0]?.fields.find(({ name }) => name === "loading"),
    {
      name: "loading",
      type: "boolean",
      optional: true,
      defaultValue: "false",
    },
  );
  const dialog = read("dialog").find(({ component }) => component === "DialogContent")!;
  assert.match(dialog.conditions[0]!, /showCloseButton\?: true;\s*closeLabel: string;/);
  assert.ok(!dialog.fields.some(({ name }) => name === "closeLabel"));
  assert.equal(read("icon-button")[0]?.fields.find(({ name }) => name === "label")?.optional, false);
});

test("calendar keeps single and range values and their callbacks within the corresponding branches", () => {
  const [calendar] = componentProps(readFileSync("registry/ui/calendar.tsx", "utf8"));
  assert.ok(calendar);
  const modes = calendar.conditions.find((condition) => condition.includes("onValueChange"));
  assert.ok(modes);
  assert.match(
    modes,
    /mode\?: "single";\s*value\?: string \| null;\s*defaultValue\?: string;\s*onValueChange\?: \(value: string\) => void;/,
  );
  assert.match(
    modes,
    /}\s*\|\s*{\s*mode: "range";\s*value\?: DateRange \| null;\s*defaultValue\?: DateRange;\s*onValueChange\?: \(value: DateRange\) => void;/,
  );
  assert.ok(!calendar.fields.some(({ name }) => ["mode", "value", "defaultValue", "onValueChange"].includes(name)));
});

test("each branch expands shared local interfaces while preserving grouping and external references", () => {
  const [row] = componentProps(`
    interface Shared { label: string }
    type Left = Shared & { mode: "left" };
    type Right = Shared & { mode: "right" };
    type Choice = Left | Right;
    export function Row(props: (Choice & External) | Library.Props) {}
  `);
  assert.ok(row);
  assert.deepEqual(row.fields, []);
  const [choice] = row.conditions;
  assert.ok(choice);
  assert.equal(choice.match(/label: string/g)?.length, 2);
  assert.match(choice, /mode: "left"[\s\S]*\|[\s\S]*mode: "right";\s*}\)+ & External\) \| Library\.Props/);
});
