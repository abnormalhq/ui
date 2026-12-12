/** Read-only check of installed copies in one or more local Git checkouts. */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { basename, join } from "node:path";
import postcss from "postcss";

const roots = process.argv.slice(2);
if (!roots.length) throw new Error("Supply at least one product checkout, e.g. pnpm check:family ../mail");

const sources = new Map(
  ["styles/abnormal.css", "ui/theme-script.tsx", "brand/brand-mark.tsx", "brand/coast-art.tsx"].map((file) => [
    basename(file),
    readFileSync(new URL("../registry/" + file, import.meta.url), "utf8"),
  ]),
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

// Landscapes ship as local files so clients can open offline. Compare each pair
// across all supplied checkouts, including the site that owns the originals.
const landscapes = new Map();
const patterns = [...sources.keys()].map((name) => "*/" + name);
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
      "*/coast/day.webp",
      "*/coast/night.webp",
      "*/coast/day-mobile.webp",
      "*/coast/night-mobile.webp",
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
    if (file.endsWith(".webp")) {
      const name = basename(file);
      const first = landscapes.get(name);
      if (!first) landscapes.set(name, path);
      else if (!readFileSync(path).equals(readFileSync(first))) mismatch(path, "Landscape differs from " + first);
      continue;
    }
    const contents = readFileSync(path, "utf8");
    if (file.endsWith("theme.rs")) {
      checkNative(path, contents);
    } else {
      // shadcn resolves the importing project's utils alias on install.
      const normalized = contents.replace(/from "(?:~(?:\/src)?|@mailhq\/ui)\/lib\/utils"/g, 'from "@/lib/utils"');
      if (normalized !== sources.get(basename(file))) mismatch(path, "Differs from the registry");
    }
  }
  console.log(root + " · checked " + files.length + " files");
}
