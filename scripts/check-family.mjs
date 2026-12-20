/** Read-only check of installed copies in one or more local Git checkouts. */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { basename, join } from "node:path";
import postcss from "postcss";

const roots = process.argv.slice(2);
if (!roots.length) throw new Error("Supply at least one product checkout, e.g. pnpm check:family ../mail");

const sources = new Map(
  [
    "styles/abnormal.css",
    "lib/eslint-plugin-abnormal.mjs",
    "lib/lint-css.mjs",
    "lib/oxlint-next.mjs",
    "ui/theme-script.tsx",
    "brand/brand-mark.tsx",
    "ui/use-turnstile.ts",
    "ui/button.tsx",
    "ui/copy-button.tsx",
    "ui/sidebar.tsx",
    "ui/table.tsx",
    "ui/calendar.tsx",
    "ui/time-picker.tsx",
  ].map((file) => [basename(file), readFileSync(new URL("../registry/" + file, import.meta.url), "utf8")]),
);

const theme = postcss.parse(sources.get("abnormal.css"));
const palettes = { light: new Map(), dark: new Map() };
for (const rule of theme.nodes) {
  if (rule.type !== "rule") continue;
  const palette =
    rule.selector === ":root"
      ? palettes.light
      : rule.selector === ':root[data-theme="dark"]'
        ? palettes.dark
        : undefined;
  if (!palette) continue;
  for (const decl of rule.nodes) {
    if (decl.type === "decl") palette.set(decl.prop, decl.value);
  }
}

function mismatch(path, message) {
  console.error(path + " — " + message);
  process.exitCode = 1;
}

// GPUI clients mirror the opaque subset in a pair of Rust constructors.
function checkNative(path, rust) {
  for (const [mode, palette] of Object.entries(palettes)) {
    const block = rust.split("pub fn " + mode + "() -> Self {")[1]?.split("}")[0] ?? "";
    const fields = [...block.matchAll(/(\w+): c\(0x([0-9a-f]{6})\)/g)];
    if (!fields.length) mismatch(path, "Missing " + mode + " palette");
    for (const [, field, hex] of fields) {
      const name = field === "popover" ? "popover-bg" : field === "badge_ink" ? "warning" : field.replaceAll("_", "-");
      const key = "--" + name;
      const expected = palette.get(key) ?? palettes.light.get(key);
      if (expected !== "#" + hex) mismatch(path, mode + "." + field + " should match " + key + " (" + expected + ")");
    }
  }
}

// Only match installed components. Products can have their own Sidebar in a different source tree.
const patterns = [...sources.keys()].flatMap((name) =>
  name.endsWith(".mjs")
    ? ["eslint/" + name, "web/eslint/" + name]
    : ["abnormal.css", "theme-script.tsx", "brand-mark.tsx"].includes(name)
      ? ["*/" + name]
      : ["components/ui/" + name, "*/components/ui/" + name, "packages/ui/src/components/" + name],
);
for (const root of roots) {
  const files = execFileSync(
    "git",
    [
      "-C",
      root,
      "ls-files",
      "-z",
      "--cached",
      "--others",
      "--exclude-standard",
      "--",
      ...patterns,
      "*/src/theme.rs",
      "src/theme.rs",
    ],
    { encoding: "utf8" },
  )
    .split("\0")
    .filter(Boolean);
  if (!files.length) mismatch(root, "No installed components or native themes found");
  for (const file of files) {
    const path = join(root, file);
    const contents = readFileSync(path, "utf8");
    if (file.endsWith("theme.rs")) {
      checkNative(path, contents);
    } else {
      // Resolve each project's shadcn aliases back to the paths in the registry source.
      const normalized = contents
        .replace(/from "(?:~(?:\/src)?|@mailhq\/ui)\/lib\/utils"/g, 'from "@/lib/utils"')
        .replace(/from "(?:~(?:\/src)?\/components\/ui|@mailhq\/ui)\/(?!lib\/)/g, 'from "@/components/ui/');
      if (normalized !== sources.get(basename(file))) mismatch(path, "Differs from the registry");
    }
  }
  console.log(root + " · checked " + files.length + " files");
}
