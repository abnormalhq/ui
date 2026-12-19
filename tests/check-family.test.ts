import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "vitest";

test("a matching theme cannot hide stale controls installed at the checkout root", () => {
  const root = mkdtempSync(join(tmpdir(), "abnormal-family-"));
  try {
    execFileSync("git", ["init", "-q", root]);
    mkdirSync(join(root, "styles"));
    copyFileSync("registry/styles/abnormal.css", join(root, "styles/abnormal.css"));
    const lintFiles = ["eslint-plugin-abnormal.mjs", "lint-css.mjs", "oxlint-next.mjs"];
    mkdirSync(join(root, "eslint"));
    for (const name of lintFiles) writeFileSync(join(root, "eslint", name), "stale");
    const controls = ["button", "sidebar", "calendar", "time-picker"];
    mkdirSync(join(root, "components/ui"), { recursive: true });
    for (const name of controls) writeFileSync(join(root, "components/ui", name + ".tsx"), "stale");
    const check = spawnSync(process.execPath, ["scripts/check-family.mjs", root], { encoding: "utf8" });
    assert.equal(check.status, 1, check.stdout);
    for (const name of lintFiles) assert.ok(check.stderr.includes(name + " — Differs from the registry"), name);
    for (const name of controls) assert.ok(check.stderr.includes(name + ".tsx — Differs from the registry"), name);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
