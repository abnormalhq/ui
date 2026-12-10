import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "vitest";
import css from "@eslint/css";
import { Linter } from "eslint";
import { tailwind4 } from "tailwind-csstree";
import abnormal, { checkClass, deprecatedColorClass } from "@/lib/eslint-plugin-abnormal.mjs";

test("classes with hand-picked values are reported, with the theme's name to use instead", () => {
  const reported: Record<string, RegExp> = {
    "text-zinc-500": /semantic color/,
    "hover:bg-sky-500/12": /category hue/,
    "dark:text-amber-400": /without dark:/,
    "bg-[#f7f7f4]": /theme color/,
    "bg-black/40": /bg-overlay/,
    "text-[13px]": /type scale/,
    "md:mt-[18px]": /mt-4\.5/,
    "rounded-md": /rounded-control/,
    "rounded-[5px]": /rounded-chip/,
    "text-[13px]/6": /type scale/,
    "text-[13px]/[1.35]": /type scale/,
    "text-[length:13px]": /type scale/,
    "text-zinc-500/[.5]": /semantic color/,
    "[&_h2]:mt-[3.25rem]": /\[&_h2\]:mt-13\)/,
    "z-60": /stacking scale/,
    "shadow-lg": /shadow-popover/,
    "z-50": /stacking scale/,
    "z-[60]": /stacking scale/,
    "tracking-[-0.02em]": /tracking-heading/,
  };
  for (const [token, message] of Object.entries(reported)) assert.match(checkClass(token) ?? "", message, token);
  for (const token of [
    "text-muted-foreground",
    "bg-category-blue-soft",
    "dark:hidden",
    "mt-4.5",
    "rounded-control",
    "rounded-[1px]",
    "rounded-xs",
    "rounded-[999px]",
    "@max-md:text-[0px]",
    "z-overlay",
    "z-[2]",
    "-z-10",
    "border-[color-mix(in_oklab,var(--brand)_55%,var(--border))]",
    "max-w-[14em]",
    "mt-[2px]",
    "mt-[0.2rem]",
    "z-9",
  ])
    assert.equal(checkClass(token), undefined, token);
});

test("the class rule reads class strings and style objects in TSX", () => {
  const linter = new Linter();
  const messages = linter.verify(
    'const a = cn("p-3 text-zinc-500", ok && `z-50`);\nconst b = <div className="text-sm" style={{ color: "#fff", width: 3 }} />;\nimport x from "text-red-500";\n// abnormal-allow: a printed page stays white\nconst c = "bg-white";\nconst d = "bg-white";\nconst e = <div style={{ color: `#fed`, width: `${w}px`, fill: `url(#fade)`, stroke: "url(#abc)" }} />;',
    {
      languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
      plugins: { abnormal },
      rules: { "abnormal/no-hardcoded-classes": "error" },
    },
  );
  assert.deepEqual(
    messages.map(({ line, message }) => [line, message.split(":")[0]]),
    [
      [1, '"text-zinc-500"'],
      [1, '"z-50"'],
      [2, '"#fff"'],
      [6, '"bg-white"'],
      [7, '"#fed"'],
    ],
  );
});

test("the CSS rule reports literal colors, sizes, spacing, radii and layers, but not custom properties", () => {
  const linter = new Linter({ configType: "flat" });
  const source = [
    ".a { --own: #ffe14d; color: #111; background: rgb(20 20 18 / 72%); }",
    ".b { font-size: 12px; padding: 8px 1px; margin: --spacing(2); border-radius: 6px; z-index: 40; }",
    ".c { font-size: var(--text-sm); padding: 1px 2px; border-radius: 2px; z-index: 3; color: var(--text); }",
    "@theme { --breakpoint-phone: 23.8125rem; }",
    '.d { border-radius: 999px; mask: url(#fade); content: "#404"; }',
    ".e { @apply hover:bg-background; padding: 8px; }",
    "@utility badge { color: #111; &:hover { color: var(--text); } }",
    "/* abnormal-allow: a printed page stays white */",
    ".f { background: #fff; }",
    ".g { font: 10px var(--font-mono); }",
    ".h { font: var(--text-2xs)/1.4 var(--font-mono); }",
    '.i { font: var(--text-sm) / 18px "Mono 12px", monospace; background: url("a).png") center, #fff url("b.png"); }',
    ".j { font: calc(1rem + 2px) sans-serif; gap: max( 12px, 1vw); }",
    ".k { font: 16PX sans-serif; margin: max(12px, 1vw); }",
    ".l { font: clamp(0.75rem, calc(var(--text-sm) + 1vw), 1rem) system-ui; line-height: 1; }",
    '.m { font: var(--text-xs)/calc(1em + 2px) monospace; background: url("a\\").png") #fff; }',
    ".n { background: url(a\\'b.png), linear-gradient(#fff, #000), url('c.png'); }",
    '.o { content: "\\\n#fff"; }',
    ".p { padding: 0 /* don't add vertical padding */ 16px; color: var(--text) /* #fff */; }",
    ".q { border-radius: var(--radius-control) /* not 8px */; z-index: 40 /* above the header */; }",
    ".r { border-radius: calc(var(--radius-panel) + -4px); }",
    ".s { border-radius: var(--圆角-4px); padding: var(--间距-8px); margin: var(--e\u03018px); }",
  ].join("\n");
  const messages = linter.verify(
    source,
    [
      {
        files: ["**/*.css"],
        language: "css/css",
        languageOptions: { customSyntax: tailwind4 },
        plugins: { css, abnormal },
        rules: { "abnormal/no-hardcoded-css": "error" },
      },
    ],
    "a.css",
  );
  assert.deepEqual(
    messages.map(({ line, message }) => [line, message.split(":")[0]]),
    [
      [1, "color"],
      [1, "background"],
      [2, "font-size"],
      [2, "padding"],
      [2, "border-radius"],
      [2, "z-index"],
      [6, "padding"],
      [7, "color"],
      [10, "font"],
      [12, "background"],
      [13, "font"],
      [13, "gap"],
      [14, "font"],
      [14, "margin"],
      [16, "background"],
      [17, "background"],
      [20, "padding"],
      [21, "z-index"],
      [22, "border-radius"],
    ],
  );
});

test("native titles are reported on HTML elements and the components that pass them on, not where title names a frame", () => {
  const linter = new Linter();
  const messages = linter.verify(
    [
      'const a = <button title="Archive" aria-label="Archive" />;',
      'const b = <span className="truncate" title={subject}>{subject}</span>;',
      'const c = <Button title="Export">Export</Button>;',
      'const d = <iframe title="Preview" src="/p" />;',
      'const e = <PageHeader title="Mailboxes" />;',
      "// abnormal-allow: a printed page has no pointer",
      'const f = <span title="Printed" />;',
      'const g = <abbr title="Domain-based Message Authentication">DMARC</abbr>;',
      'const h = <ToolbarButton aria-label="Bold" title="Bold (Ctrl+B)"><BoldIcon /></ToolbarButton>;',
      "const i = <TableCell title={address}>{address}</TableCell>;",
    ].join("\n"),
    {
      languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
      plugins: { abnormal },
      rules: { "abnormal/no-native-title": "error" },
    },
  );
  assert.deepEqual(
    messages.map(({ line }) => line),
    [1, 2, 3, 9, 10],
  );
  assert.match(messages[0]!.message, /LabelTooltip/);
});

test("icon buttons need IconButton or a tooltip around them", () => {
  const linter = new Linter();
  const messages = linter.verify(
    [
      'const a = <Button size="icon-sm" aria-label="Close"><XIcon /></Button>;',
      'const b = <IconButton size="icon-sm" label="Close"><XIcon /></IconButton>;',
      'const c = <button type="button" aria-label="Clear"><XIcon /></button>;',
      'const d = <button type="button"><XIcon /><span className="sr-only">Clear</span></button>;',
      'const e = <button type="button">Save</button>;',
      'const f = <button type="button">{label}</button>;',
      'const g = <LabelTooltip label="Clear"><button type="button" aria-label="Clear"><XIcon /></button></LabelTooltip>;',
      'const h = <TooltipTrigger render={<Button size="icon" aria-label="Help" />}><HelpIcon /></TooltipTrigger>;',
      "const i = <button {...props} />;",
      'const j = <Button size="sm">Save</Button>;',
      'const k = <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />;',
      'const l = <button type="submit" hidden />;',
      'const m = <button type="button" hidden={false} aria-label="Clear"><XIcon /></button>;',
      'const n = <button type="button" hidden={collapsed} aria-label="Clear"><XIcon /></button>;',
      'const o = <button type="button" aria-hidden="true" aria-label="Clear"><XIcon /></button>;',
      'const p = <button type="button" hidden="false" aria-label="Clear"><XIcon /></button>;',
      'const q = <button type="button" aria-label="Play">{ended ? <RotateIcon /> : <PlayIcon />}</button>;',
      'const r = <button type="button" aria-label="Menu">{open && <XIcon />}{" "}</button>;',
      'const s = <button type="button">{busy ? <Spinner /> : "Save"}</button>;',
      'const t = <button type="button">{count > 0 && count}<BellIcon /></button>;',
      'const u = <button type="button">{name ?? <UserIcon />}</button>;',
      'const v = <button type="button">{showCount && <BadgeCount count={3} />}<BellIcon /></button>;',
      'const w = <button type="button" aria-label="Done">{ready && <Check aria-hidden="true" />}</button>;',
      'const x = <button type="button"><BadgeCount count={3} /><BellIcon /></button>;',
      'const y = <button type="button" aria-label="Clear">{open && <Label className="sr-only" />}<XIcon /></button>;',
      'const z = <button type="button" aria-label="Done"><Check aria-hidden /></button>;',
      // A button given as another element's render shows that element's children, and sits where it does.
      'const r1 = <ItemListRow render={<button type="button" />}><ItemListTitle>Ada</ItemListTitle></ItemListRow>;',
      'const r2 = <ItemListRow render={<button type="button" aria-label="Open" />}><OpenIcon /></ItemListRow>;',
      'const r3 = <LabelTooltip label="Open"><ItemListRow render={<button type="button" aria-label="Open" />}><OpenIcon /></ItemListRow></LabelTooltip>;',
      'const r4 = <TooltipTrigger render={<button type="button" aria-label="Help" />}><HelpIcon /></TooltipTrigger>;',
      // Either branch of a condition handed to render is read the same way.
      'const r5 = <PaginationLink render={go ? <button type="button" /> : <Link href="/2" />}>2</PaginationLink>;',
      'const r6 = <ItemListRow render={go ? <button type="button" /> : undefined}><OpenIcon /></ItemListRow>;',
      'const r7 = <ItemListRow render={go && <button type="button" />}><ItemListTitle>Ada</ItemListTitle></ItemListRow>;',
    ].join("\n"),
    {
      languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
      plugins: { abnormal },
      rules: { "abnormal/icon-button-label": "error" },
    },
  );
  assert.deepEqual(
    messages.map(({ line }) => line),
    [1, 3, 4, 13, 14, 15, 17, 18, 23, 25, 26, 28, 32],
  );
  assert.match(messages[0]!.message, /IconButton/);
});

test("module paths that climb into an aliased folder are reported, and fixed through the alias", () => {
  const linter = new Linter({ cwd: "/repo" });
  const config: Linter.Config = {
    plugins: { abnormal },
    rules: { "abnormal/no-parent-imports": ["error", { aliases: { "~/": "src", "@/lib/": "registry/lib" } }] },
  };
  const source = [
    'import { a } from "../lib/a";',
    "import { b } from './b';",
    'export * from "../../registry/lib/utils";',
    'const c = await import("../app/c.tsx");',
    "const d = await import(`../demos/${name}.tsx`);",
    'vi.mock("../lib/a");',
    'const e = require("../../package.json");',
    'import f from "~/lib/f";',
    'const g = readFileSync("../notes.md");',
  ].join("\n");
  const messages = linter.verify(source, config, "/repo/src/components/page.js");
  assert.deepEqual(
    messages.map(({ line }) => line),
    [1, 3, 4, 5, 6],
  );
  assert.match(messages[0]!.message, /import it as "~\/lib\/a"/);
  assert.match(messages[3]!.message, /~ alias/);
  const { output } = linter.verifyAndFix(source, config, "/repo/src/components/page.js");
  assert.deepEqual(output.split("\n"), [
    'import { a } from "~/lib/a";',
    "import { b } from './b';",
    'export * from "@/lib/utils";',
    'const c = await import("~/app/c.tsx");',
    "const d = await import(`../demos/${name}.tsx`);",
    'vi.mock("~/lib/a");',
    'const e = require("../../package.json");',
    'import f from "~/lib/f";',
    'const g = readFileSync("../notes.md");',
  ]);
});

test("paths that climb in a roundabout way or join at run time are caught too", () => {
  const linter = new Linter({ cwd: "/repo" });
  const config: Linter.Config = {
    plugins: { abnormal },
    rules: { "abnormal/no-parent-imports": ["error", { aliases: { "~/": "/repo/src" } }] },
  };
  const source = [
    'import a from "./../lib/a";',
    'import b from "./x/../b";',
    "const c = await import(`../${name}.tsx`);",
    'const d = await import("../demos/" + name);',
    'const e = await import("./demos/" + name);',
    'const f = require.resolve("../styles/");',
    "import g from '../it\\'s';",
    'import h from "../components/card";',
    'const i = await import(".." + "/demos/" + name);',
    'const j = require("../" + "../package.json");',
    'const k = require("../components/cards/.");',
    "const l = await import(`./..${name}.js`);",
    'const m = require("../lib/x/..");',
  ].join("\n");
  const filename = "/repo/src/components/page.js";
  const messages = linter.verify(source, config, filename);
  assert.deepEqual(
    messages.map(({ line }) => line),
    [1, 3, 4, 6, 7, 8, 9, 11, 13],
  );
  const { output } = linter.verifyAndFix(source, config, filename);
  assert.deepEqual(output.split("\n"), [
    'import a from "~/lib/a";',
    'import b from "./x/../b";',
    "const c = await import(`../${name}.tsx`);",
    'const d = await import("../demos/" + name);',
    'const e = await import("./demos/" + name);',
    'const f = require.resolve("~/styles/");',
    "import g from '~/it\\'s';",
    'import h from "./card";',
    'const i = await import(".." + "/demos/" + name);',
    'const j = require("../" + "../package.json");',
    'const k = require("./cards/");',
    "const l = await import(`./..${name}.js`);",
    'const m = require("~/lib/");',
  ]);
});

test("without aliases every climbing module path is reported", () => {
  const messages = new Linter({ cwd: "/repo" }).verify(
    'import a from "../a";\nimport b from "./b";\nexport * from "../../c";',
    { plugins: { abnormal }, rules: { "abnormal/no-parent-imports": "error" } },
    "/repo/src/x/page.js",
  );
  assert.deepEqual(
    messages.map(({ line }) => line),
    [1, 3],
  );
});

test("deprecated color names point to the name that stays", () => {
  assert.deepEqual(deprecatedColorClass("hover:bg-brand/90"), { name: "brand", replacement: "hover:bg-primary/90" });
  assert.deepEqual(deprecatedColorClass("text-brand-foreground"), {
    name: "brand-foreground",
    replacement: "text-primary-foreground",
  });
  assert.deepEqual(deprecatedColorClass("!bg-surface"), { name: "surface", replacement: "!bg-muted" });
  assert.deepEqual(deprecatedColorClass("border-info"), { name: "info", replacement: "border-indigo" });
  for (const token of [
    "text-secondary",
    "bg-primary",
    "bg-muted",
    "text-signal",
    "bg-ink",
    "bg-brandish",
    "secondary",
    "bg-secondary-soft",
  ])
    assert.equal(deprecatedColorClass(token), undefined, token);
});

test("no-deprecated-colors reports whole classes and changes nothing", () => {
  const linter = new Linter();
  const config = {
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { abnormal },
    rules: { "abnormal/no-deprecated-colors": "error" as const },
  };
  const reported = (source: string) =>
    linter.verify(source, config).map(({ line, column, message }) => [line, column, message.split('"')[1]]);

  const source =
    'const a = cn("p-3 bg-brand text-brand-foreground", ok && `md:bg-surface/50`);\nconst b = <p className="text-secondary" />;\nconst c = <Button variant="secondary" />;';
  assert.deepEqual(reported(source), [
    [1, 19, "bg-brand"],
    [1, 28, "text-brand-foreground"],
    [1, 59, "md:bg-surface/50"],
  ]);
  assert.match(linter.verify(source, config)[0]?.message ?? "", /use "bg-primary"/);
  // No autofix: --fix leaves the source as written.
  assert.equal(linter.verifyAndFix(source, config).output, source);

  // A quoted value inside an arbitrary variant's selector is not a class; a class after such a variant still is.
  assert.deepEqual(reported("const d = cn(\"[&[data-token='bg-brand']]:block [&[data-x='y']]:bg-brand\");"), [
    [1, 48, "[&[data-x='y']]:bg-brand"],
  ]);

  // A quoted parenthesis in an arbitrary variant, even one written as an escape, leaves the variant's colon in place.
  assert.deepEqual(reported("const r = cn(\"[&[data-x='\\x28']]:bg-brand\");"), [[1, 15, "[&[data-x='(']]:bg-brand"]]);

  // A quoted bracket or parenthesis inside an arbitrary value is content, so the class after it is read on its own.
  assert.deepEqual(reported("const q = cn(\"before:content-['('] bg-brand before:content-[')'] bg-info\");"), [
    [1, 36, "bg-brand"],
    [1, 66, "bg-info"],
  ]);

  // Escapes are read for what they stand for: \n and \t separate classes, and the report points at the source.
  assert.deepEqual(
    reported(
      [
        'const s = "bg-brand\\ntext-info";',
        "const t = `bg-surface\\tp-2 ${x} bg-\\x62rand`;",
        'const u = "bg-\\u{62}rand";',
      ].join("\n"),
    ),
    [
      [1, 12, "bg-brand"],
      [1, 22, "text-info"],
      [2, 12, "bg-surface"],
      [2, 33, "bg-brand"],
      [3, 12, "bg-brand"],
    ],
  );
  // A backslash before a space does not join the classes on either side of it.
  assert.deepEqual(reported('const w = cn("\\\\ bg-brand");'), [[1, 18, "bg-brand"]]);
  // A no-break space is part of a class (a class attribute splits on ASCII whitespace only), so nothing here is bg-brand.
  assert.deepEqual(reported('const n = cn("x\\u00a0bg-brand");'), []);
  // In JSX an attribute's backslash is just a character.
  assert.deepEqual(reported('const v = <p className="a\\n bg-brand" />;'), [[1, 29, "bg-brand"]]);

  // Half a class that run-time text completes is left alone; a whole class beside it is not.
  assert.deepEqual(
    reported(
      [
        "const e = `bg-secondary${suffix}`;",
        'const f = "bg-surface" + tone;',
        'const g = tone + "bg-surface";',
        "const h = `${x} bg-brand ${y}`;",
        'const i = "bg-brand " + tone;',
      ].join("\n"),
    ).map(([line, , token]) => [line, token]),
    [
      [4, "bg-brand"],
      [5, "bg-brand"],
    ],
  );

  // Module names and tagged templates are not class lists.
  assert.deepEqual(
    reported(
      'import a from "./bg-brand";\nexport * from "./bg-info";\nconst m = require("bg-brand");\nconst n = String.raw`bg-brand`;',
    ),
    [],
  );
});

test("the rules run under Oxlint as a JS plugin, and the CSS rule through lint-css.mjs", () => {
  const dir = mkdtempSync(join(tmpdir(), "abnormal-oxlint-"));
  try {
    mkdirSync(join(dir, "src/lib"), { recursive: true });
    mkdirSync(join(dir, "src/app"), { recursive: true });
    writeFileSync(
      join(dir, ".oxlintrc.json"),
      JSON.stringify({
        categories: { correctness: "off" },
        jsPlugins: [resolve("registry/lib/eslint-plugin-abnormal.mjs")],
        rules: {
          "abnormal/no-hardcoded-classes": "error",
          "abnormal/no-deprecated-colors": "error",
          "abnormal/no-native-title": "error",
          "abnormal/icon-button-label": "error",
          "abnormal/no-parent-imports": ["error", { aliases: { "~/": "src" } }],
        },
      }),
    );
    // Oxlint's tree names an import type's module `source`, where typescript-eslint's says `argument`.
    writeFileSync(
      join(dir, "src/app/page.tsx"),
      [
        'import { cn } from "../lib/utils";',
        'type T = import("../lib/utils").Cn;',
        'export const a = <div className={cn("text-zinc-500 bg-brand")} title="x" />;',
        "export const b = <button><svg /></button>;",
        "",
      ].join("\n"),
    );
    const oxlint = spawnSync(resolve("node_modules/.bin/oxlint"), ["-f", "json", "src"], {
      cwd: dir,
      encoding: "utf8",
    });
    const found = (
      JSON.parse(oxlint.stdout) as { diagnostics: { code: string; labels: { span: { line: number } }[] }[] }
    ).diagnostics
      .map(({ code, labels }) => `${labels[0]?.span.line} ${code}`)
      .sort();
    assert.deepEqual(found, [
      "1 abnormal(no-parent-imports)",
      "2 abnormal(no-parent-imports)",
      "3 abnormal(no-deprecated-colors)",
      "3 abnormal(no-hardcoded-classes)",
      "3 abnormal(no-native-title)",
      "4 abnormal(icon-button-label)",
    ]);

    writeFileSync(
      join(dir, "src/app/page.css"),
      [
        ".a { color: #fff; }",
        "/* abnormal-allow: why */",
        ".b { z-index: 50; }",
        "/* eslint-disable-next-line abnormal/no-hardcoded-css -- why */",
        ".c { color: #000; }",
        ".d { color: #111; } /* eslint-disable-line abnormal/no-hardcoded-css */",
        "/* eslint-disable abnormal/no-hardcoded-css */",
        ".e { color: #222; }",
        "/* eslint-enable abnormal/no-hardcoded-css */",
        ".f { color: #333; }",
        "",
      ].join("\n"),
    );
    writeFileSync(join(dir, "src/app/abnormal.css"), ".a { color: #fff; }\n");
    const css = spawnSync(
      process.execPath,
      [
        resolve("registry/lib/lint-css.mjs"),
        "--ignore",
        "src/app/abnormal.css",
        "src/app/page.css",
        "src/app/abnormal.css",
      ],
      { cwd: dir, encoding: "utf8" },
    );
    assert.equal(css.status, 1);
    assert.match(css.stdout, /^src\/app\/page\.css:1:6: color: #fff: use var\(--token\)/m);
    assert.doesNotMatch(css.stdout, /z-index|abnormal\.css|#000|#111|#222/);
    assert.match(css.stdout, /^src\/app\/page\.css:10:6: color: #333/m);

    // A glob narrows the files git knows of; outside it nothing is read.
    spawnSync("git", ["init", "-q"], { cwd: dir });
    writeFileSync(join(dir, "other.css"), ".a { color: #000; }\n");
    const narrowed = spawnSync(process.execPath, [resolve("registry/lib/lint-css.mjs"), "src/**/*.css"], {
      cwd: dir,
      encoding: "utf8",
    });
    assert.match(narrowed.stdout, /src\/app\/page\.css:1:6/);
    assert.match(narrowed.stdout, /src\/app\/abnormal\.css:1:6/);
    assert.doesNotMatch(narrowed.stdout, /other\.css/);

    // A staged name with glob characters is a file, not a pattern; a tracked file deleted before staging is skipped.
    mkdirSync(join(dir, "src/app/[slug]"));
    writeFileSync(join(dir, "src/app/[slug]/page.css"), ".a { color: #444; }\n");
    const literal = spawnSync(
      process.execPath,
      [resolve("registry/lib/lint-css.mjs"), "src/app/[slug]/page.css", "other.css"],
      { cwd: dir, encoding: "utf8" },
    );
    assert.match(literal.stdout, /src\/app\/\[slug\]\/page\.css:1:6/);
    assert.match(literal.stdout, /other\.css:1:6/);
    spawnSync("git", ["add", "."], { cwd: dir });
    rmSync(join(dir, "other.css"));
    const deleted = spawnSync(process.execPath, [resolve("registry/lib/lint-css.mjs")], { cwd: dir, encoding: "utf8" });
    assert.equal(deleted.stderr, "");
    assert.match(deleted.stdout, /src\/app\/page\.css:1:6/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
