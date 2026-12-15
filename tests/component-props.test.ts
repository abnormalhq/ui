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
