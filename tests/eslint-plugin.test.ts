import assert from "node:assert/strict";
import { test } from "node:test";
import css from "@eslint/css";
import { Linter } from "eslint";
import { tailwind4 } from "tailwind-csstree";
import abnormal, { checkClass, decodeString, deprecatedColorClass } from "@/lib/eslint-plugin-abnormal.mjs";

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

test("deprecated color names point to the name that stays, and --fix moves them", () => {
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

  const linter = new Linter();
  const config = {
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { abnormal },
    rules: { "abnormal/no-deprecated-colors": "warn" as const },
  };
  const source =
    'const a = cn("p-3 bg-brand text-brand-foreground", ok && `md:bg-surface/50`);\nconst b = <p className="text-secondary" />;\nconst c = <Button variant="secondary" />;';
  assert.deepEqual(
    linter.verify(source, config).map(({ line, message }) => [line, message.split(":")[0]]),
    [
      [1, '"bg-brand"'],
      [1, '"text-brand-foreground"'],
      [1, '"md'],
    ],
  );
  assert.equal(
    linter.verifyAndFix(source, config).output,
    'const a = cn("p-3 bg-primary text-primary-foreground", ok && `md:bg-muted/50`);\nconst b = <p className="text-secondary" />;\nconst c = <Button variant="secondary" />;',
  );
  // A quoted value inside an arbitrary variant's selector is not a class; a class after such a variant still is.
  const variants =
    "const d = cn(\"[&[data-token='bg-brand']]:block [&[data-x='y']]:bg-brand\", `${x} [&_[title='a b']]:bg-surface`);";
  assert.equal(
    linter.verifyAndFix(variants, config).output,
    "const d = cn(\"[&[data-token='bg-brand']]:block [&[data-x='y']]:bg-primary\", `${x} [&_[title='a b']]:bg-muted`);",
  );
  // Half a class beside an interpolation or a + is not a whole class: bg-secondary${"-foreground"} is bg-foreground's
  // old name, and moving its first half would make it bg-muted-foreground.
  const joined =
    'const e = cn(`bg-secondary${suffix} p-2 text-brand`, "bg-surface" + tone, tone + "bg-info", `${x}bg-brand`);';
  assert.equal(
    linter.verifyAndFix(joined, config).output,
    'const e = cn(`bg-secondary${suffix} p-2 text-primary`, "bg-surface" + tone, tone + "bg-info", `${x}bg-brand`);',
  );
  // Module names and attributes that are not classes stay as written.
  const notClasses =
    'export * from "bg-brand";\nconst f = import("bg-brand");\nconst g = require("bg-brand");\nconst h = <a id="bg-brand" href={"#bg-brand"} contentClassName="bg-brand" className={on ? "bg-surface" : ""} />;';
  assert.equal(
    linter.verifyAndFix(notClasses, config).output,
    notClasses
      .replace('contentClassName="bg-brand"', 'contentClassName="bg-primary"')
      .replace('"bg-surface"', '"bg-muted"'),
  );
  // Escapes are read as JavaScript reads them: \n separates two classes. A class spelled with an escape is reported
  // but not rewritten.
  const escaped = 'const i = "bg-brand\\ntext-info";\nconst j = "bg-br\\x61nd p-2";';
  assert.deepEqual(
    linter.verify(escaped, config).map(({ line, message }) => [line, message.split(":")[0]]),
    [
      [1, '"bg-brand"'],
      [1, '"text-info"'],
      [2, '"bg-brand"'],
    ],
  );
  assert.equal(
    linter.verifyAndFix(escaped, config).output,
    'const i = "bg-primary\\ntext-indigo";\nconst j = "bg-br\\x61nd p-2";',
  );
  // A tagged template may read its raw text and may hold escapes no string can (String.raw`\u{41`): it is not read
  // as classes, and the decoder neither stops nor throws on a malformed escape.
  const tagged = "const k = String.raw`\\u{41 bg-brand`;\nconst l = tw`bg-brand ${x}\\u{110000}`;";
  assert.deepEqual(linter.verify(tagged, config), []);
  for (const raw of ["\\u{41", "\\u{110000}", "\\u{", "\\x4", "\\u12", "\\"])
    assert.doesNotThrow(() => decodeString(raw), raw);
  assert.equal(decodeString("\\u{41}\\x41\\u0041").text, "AAA");
  // JSX attribute text keeps its backslashes: \n there is two characters, not a line break, and an escaped selector
  // is fixed as written.
  const jsxText = '<p className="bg-brand\\ntext-info [&_.item\\:on]:bg-surface" />;';
  assert.equal(
    linter.verifyAndFix(jsxText, config).output,
    '<p className="bg-brand\\ntext-info [&_.item\\:on]:bg-muted" />;',
  );
  // Classes inside functions, class helpers and class-named keys are classes even under another attribute.
  const nested =
    '<T render={() => { const c = "bg-brand"; return c; }} id={String("bg-surface")} toastOptions={{ classNames: { toast: "bg-info" } }} title={cn("bg-brand")} options={{ classification: "bg-brand", [keyClassName]: "bg-brand" }} />;';
  assert.equal(
    linter.verifyAndFix(nested, config).output,
    '<T render={() => { const c = "bg-primary"; return c; }} id={String("bg-surface")} toastOptions={{ classNames: { toast: "bg-indigo" } }} title={cn("bg-primary")} options={{ classification: "bg-brand", [keyClassName]: "bg-brand" }} />;',
  );
  // A template module name is not a class either.
  const templateSources = "const m = import(`bg-brand`);\nconst n = require(`bg-brand`);";
  assert.deepEqual(linter.verify(templateSources, config), []);
  // Module names built from pieces, require.resolve and import.meta.resolve are module names too; a method merely
  // named cn is not a class helper.
  const modules = [
    'const v = import("./themes/dark " + "bg-brand preset.js");',
    'const w = require.resolve("bg-brand");',
    'const x1 = require(flag ? "bg-brand" : "other");',
    'const y = import.meta.resolve("bg-brand");',
    'const z = <a id={labels.cn("bg-brand")} />;',
    'import { "bg-brand" as tone } from "./tokens";',
    'export { "bg-brand" as hue } from "./tokens";',
    'import data from "./data.json" with { type: "bg-brand" };',
    'const w1 = require["resolve"]("bg-brand");',
    'const w2 = import.meta["resolve"]("bg-brand");',
    'const w3 = import(name = "bg-brand");',
  ].join("\n");
  assert.deepEqual(
    linter.verify(modules, { ...config, languageOptions: { ...config.languageOptions, sourceType: "module" } }),
    [],
  );
  // A known class value splits at whitespace only, as JSX attribute text does; other strings may hold markup, where a
  // quote ends a class.
  const wholeClasses = [
    'const q1 = <div className={"bg-brand\'custom"} />;',
    "const q2 = cn(`bg-brand'custom`);",
    'const q3 = { className: "bg-brand\'custom" };',
    "const q4 = '<p class=\"bg-brand\">';",
  ].join("\n");
  assert.deepEqual(
    linter.verify(wholeClasses, config).map(({ line, message }) => [line, message.split(":")[0]]),
    [[4, '"bg-brand"']],
  );
  // A selector an interpolation cuts stays one class; text beside a join must be ASCII whitespace outside brackets;
  // sequences, += and JSX character references are read for what they produce, and a JSX class splits at whitespace
  // only. A + chain's known text carries its brackets and quotes into the next operand, and an object key is a class
  // only in a class helper's dictionary, not a slot name under classNames.
  const edges = [
    "const a1 = `[&[data-x='${a} bg-brand']]:flex`;",
    'const a2 = "bg-secondary" + (flag ? "\\u00a0wide" : " wide");',
    'const a3 = (track(), "bg-secondary") + "-foreground";',
    'name += "bg-brand";',
    'name += " bg-brand";',
    'const a4 = <p className="p-2&#32;bg-brand" />;',
    'const a5 = <p className="p-2&#X20;bg-brand bg-brand&apos;s bg-brand&quot;x" />;',
    "const a6 = `before:content-['('] ${\"bg-surface\"} [&[data-x=')']]:bg-info`;",
    "const a7 = `data-[state='${state}']:block bg-brand data-[size='lg']:p-4 [&[title='it\\\\'s (x']]:bg-surface`;",
    "const a8 = <p className=\"before:content-[']:bg-brand'] [&[data-label='draft]']]:bg-brand\" />;",
    "const a9 = `[&[data-label='${x}]] bg-brand']]:flex`;",
    "const a10 = `[&[title='${\" bg-brand\"} [draft']]:flex [&[title='x']]:block`;",
    'const a11 = "custom-" + (name = "bg-brand");',
    'name = "bg-brand";',
    "const a13 = `${\"[data-x='\"} bg-brand ']:block`;",
    "const a14 = `${open} bg-brand ']:block`;",
    'const a15 = cn(`bg-brand${" [&[data-state="}${state}${"]]:block"}`);',
    'const a16 = `<span class="bg-brand">1) First item</span>`;',
    'const a17 = `[data-label=${quote}${"]"} bg-brand ${quote}]`;',
    'const a18 = cn(`bg-brand${" data-[state="}${state}${"]:block"}`);',
    "const a19 = prefix + `'bg-brand']]:block`;",
    "const a20 = prefix + \"'bg-brand']]:block\";",
    'const a21 = cn("[&[title=\'" + "x " + "\\x20bg-brand" + " y" + "\']]:block");',
    'const a22 = cn(("[&[title=\'" + " ") + "bg-brand " + "\']]:block");',
    'const a23 = cn("[&[data-state=open" + "]]:block bg-brand");',
    'const a24 = prefix + "[&[x=\'" + " bg-brand " + "\']]";',
    'const a25 = cn("custom\\\\ bg-info");',
    'const a26 = <T options={{ classNames: { "bg-brand": "p-2 bg-surface" } }} />;',
    'const a27 = clsx({ "bg-brand": on });',
  ].join("\n");
  assert.equal(
    linter.verifyAndFix(edges, config).output,
    edges
      .replace('name += " bg-brand"', 'name += " bg-primary"')
      .replace('${"bg-surface"}', '${"bg-muted"}')
      .replace("]]:bg-info", "]]:bg-indigo")
      .replace(":block bg-brand", ":block bg-primary")
      .replace("']]:bg-brand", "']]:bg-primary")
      .replace('\nname = "bg-brand"', '\nname = "bg-primary"')
      .replace("cn(`bg-brand${", "cn(`bg-primary${")
      .replace("cn(`bg-brand${", "cn(`bg-primary${")
      .replace('class="bg-brand">1)', 'class="bg-primary">1)')
      .replace('open" + "]]:block bg-brand"', 'open" + "]]:block bg-primary"')
      .replace("custom\\\\ bg-info", "custom\\\\ bg-indigo")
      .replace('"p-2 bg-surface"', '"p-2 bg-muted"')
      .replace('clsx({ "bg-brand"', 'clsx({ "bg-primary"'),
  );
  // A class beside a character reference is reported but not rewritten: parsers differ on some references (&#X20;).
  // So is one in text that closes a bracket an interpolation opened at run time.
  assert.deepEqual(
    linter.verify(edges, config).map(({ line }) => line),
    [5, 6, 8, 8, 9, 9, 10, 14, 16, 17, 18, 19, 20, 21, 22, 25, 27, 28, 29],
  );
  // Joins through interpolations and + chains: a class is whole only when the text next to it is known whitespace.
  const chains = [
    'const o = `${"bg-secondary"}-foreground`;',
    'const p = "mail-" + ("bg-brand " + extra);',
    'const q = "prefix" + " bg-secondary" + "-foreground";',
    'const r = "bg-brand" + " block";',
    'const s = `${on ? "bg-surface" : "bg-brand"} p-2`;',
    'const t = `${x ? "a " : "b "}bg-brand`;',
    'const u = "p-2 " + `bg-info`;',
  ].join("\n");
  assert.equal(
    linter.verifyAndFix(chains, config).output,
    [
      'const o = `${"bg-secondary"}-foreground`;',
      'const p = "mail-" + ("bg-brand " + extra);',
      'const q = "prefix" + " bg-secondary" + "-foreground";',
      'const r = "bg-primary" + " block";',
      'const s = `${on ? "bg-muted" : "bg-primary"} p-2`;',
      'const t = `${x ? "a " : "b "}bg-primary`;',
      'const u = "p-2 " + `bg-indigo`;',
    ].join("\n"),
  );
  // Text interpolated into a template sits inside that template's selector; outside a known class value, run-time text
  // on both sides may open and close one, so a class there is reported without a fix. A class map under the plural
  // classNames attribute is read, and &amp; counts as a character reference. An object key is a class only in a class
  // helper's dictionary (through &&, ?:, arrays and spreads), never in a data prop or cva's variant names,
  // and one its object already has under the new name is reported without a fix. A computed member's name and a data-
  // attribute are not read.
  const context = [
    'const b1 = <p className="[&amp;>svg]:bg-brand" />;',
    "const b2 = document.querySelector(`[data-label='${\" bg-brand \"}']`);",
    "const b3 = `[&[data-x=${\"'bg-brand'\"}]]:block`;",
    "const b4 = `${prefix}a bg-brand b${suffix}`;",
    "const b5 = cn(`${base} bg-brand ${extra}`);",
    'const b6 = <Calendar classNames={{ day: "bg-brand" }} />;',
    'const b7 = prefix + " bg-brand " + suffix;',
    'const b8 = <Menu labels={{ "bg-brand": "Brand" }} />;',
    'const b9 = clsx(active && { "bg-brand": true });',
    'const b10 = cn(on ? { "bg-surface": true } : null, [{ ...{ "bg-info": x } }]);',
    'const b11 = cva("p-2", { variants: { tone: { "bg-brand": "bg-surface" } }, defaultVariants: { tone: "bg-brand" }, compoundVariants: [{ tone: "bg-brand", class: "bg-info" }] });',
    'const b12 = "[x=\'a\\\\" + "\' bg-brand\']";',
    'const b13 = clsx(on && { "bg-brand": a, "bg-primary": b });',
    'const b14 = cn({ ...{ "bg-primary": b }, "bg-brand": a });',
    'const b15 = <Box classNames={{ root: styles["bg-brand"] }} />;',
    'const b16 = <p data-classnames="bg-brand" />;',
    'const b17 = cn({ ...{ "bg-surface": a }, "bg-secondary": b });',
    'const b18 = <Icon SVGClassName="bg-brand" />;',
    'const b19 = cn({ "bg-brand": a, "p-2 bg-primary": b });',
    'const b20 = { "bg-brand": 1 };',
    'const b21 = cn({ "p-2 bg-brand": active, [`${spacing} bg-primary`]: disabled });',
    `const b22 = cn({ "${"a ".repeat(40)}bg-brand": on, [\`${"${x} ".repeat(20)}y\`]: off });`,
    'const b23 = labels["bg-brand " + "compact"];',
    'const b24 = clsx({ ["bg-brand " + "block"]: true, "bg-primary block": false });',
    'const b25 = clsx({ ["bg-brand text-\\u0069nfo"]: true, [`bg-primary text-info${tail}`]: false });',
    'const b26 = clsx({ "bg-brand": true, ...flags });',
    'const b27 = "[data-x=\'" + (" " + "bg-brand") + (" " + "\']");',
    'const b28 = { [`bg-brand`]: "Brand" };',
    'const b29 = require[`resolve`]("bg-brand");',
    'const b30 = cn({ ["bg-brand " + "block"]: on, ...{ "p-2": off } });',
    'const b31 = <p className="bg-brand bg-destructive" />;',
    'const b32 = <p className="bg-brand bg-background text-brand text-lg" />;',
    'const b33 = <p className="bg-brand bg-surface" />;',
    'const b34 = cva("p-2", { variants: { iconClassName: { "bg-brand": "bg-info" } }, defaultVariants: { iconClassName: "bg-brand" } });',
    'const b35 = cn("[&[title=\'" + (value = " x bg-brand y ") + " z " + "\']]:block");',
    'const b36 = cn({ "bg-brand": true, [`bg-brand${suffix}`]: false });',
    "const b37 = clsx({ \"[&[title='a b']]:bg-brand block\": true, \"[&[title='a b']]:bg-primary block\": false });",
    'const b38 = cn({ [on ? "bg-brand" : "p-2"]: a, "p-4": b, [(track(), "bg-surface")]: c });',
    "const b39 = cn({ [`bg-brand ${size}`]: a, [`bg-primary ${x}`]: c });",
    "const b40 = cn({ [`bg-brand ${size}`]: a, [`p-2 ${gap}`]: b });",
    'const b41 = <p className="bg-brand bg-no-repeat border-brand border-dashed text-brand text-label" />;',
    'const b42 = <p className="bg-brand bg-primary" />;',
    'const b43 = cn({ [`${on ? "a " : "b "}bg-brand`]: x, [`${y}bg-primary`]: z });',
    'const b44 = cn({ "bg-brand bg-destructive text-brand": a, "bg-brand bg-destructive text-primary": b });',
    'const b45 = <p className="bg-brand bg-olive-500" />;',
    'const b46 = <svg className="fill-surface fill-none stroke-brand stroke-none" />;',
    'const b47 = <p className="bg-brand bg-highlight/50.5" />;',
    'const b48 = <p className="bg-brand bg-cover border-brand border-2 shadow-brand shadow-lg" />;',
    'const b49 = <p className="text-brand text-lg/6 text-label/body text-xs/[1.6]" />;',
    'const b50 = <p className="bg-brand/100 bg-primary/50" />;',
    'const b51 = <div className={"bg-brand " + "bg-destructive"} />;',
    'const b52 = require["res" + "olve"]("bg-brand");',
    'const b53 = cva("p-2", { variants: { iconClassName: { "bg-brand": "p-4" } }, [`defaultVariants`]: { iconClassName: "bg-brand" } });',
    'const b54 = cva("p-2", { variants: { iconClassName: { "bg-brand": "p-4" } }, defaultVariants: { ...{ iconClassName: "bg-brand" } } });',
    'const b55 = clsx({ "bg-brand": true, [`bg-br${suffix}`]: false });',
    'const b56 = clsx({ "[&[data-x=\'bg-brand\']]:bg-brand": true, [prefix + "-brand\']]:bg-primary"]: false });',
    'const b57 = <p className={`bg-brand ${"bg-destructive"}`} />;',
    'const b58 = cva("p-2", { variants: { iconClassName: { "bg-brand": "p-4" } }, defaultVariants: on ? { [`iconClassName`]: "bg-brand" } : {} });',
    'const b59 = cva("p-2", { variants: { iconClassName: { "bg-brand": "p-4" } }, compoundVariants: [...[{ iconClassName: "bg-brand", class: "p-1" }]] });',
    'const b60 = clsx({ ...(flag ? { "bg-brand": true } : {}), "bg-primary": false });',
    'const b61 = clsx({ ...(flag && { "bg-brand": true }), "p-2": false, ...(on ? null : { "m-2": true }) });',
    'const b62 = clsx("bg-no" + "ne bg-brand");',
    'const b63 = `<div class="bg-brand">${content}</div><div class="bg-destructive"></div>`;',
    'const b64 = cx({ "bg-brand": active, ...{ "bg-destructive": failed } });',
    'const b65 = clsx("bg-brand", "bg-destructive");',
    'const b66 = <p className={clsx("bg-brand", on && "p-2", { "text-brand": on })} />;',
    'const b67 = cx({ "bg-brand": true, ...(danger ? { "bg-destructive": true } : {}) });',
    'const b68 = cn({ ...(active ? { "bg-brand": true } : { "bg-primary": true }) });',
    'const b69 = function (undefined) { return cn({ "bg-brand": true, ...undefined }); };',
    'const b70 = cn({ "bg-brand": true, ...undefined, ...(on && { "p-2": true }) });',
    'const b71 = `<div class="bg-brand item\'s bg-destructive"></div>`;',
    "const b72 = `<div class='bg-brand' title=\"x\"></div><p class='bg-destructive'></p>`;",
    'const b73 = clsx(failed ? "bg-destructive" : "bg-brand");',
    'const b74 = clsx("bg-brand", mode === "bg-destructive" && "p-2");',
    'const b75 = <div className={failed ? "bg-destructive" : "bg-brand"} />;',
    'const b76 = cn("bg-destructive", on ? "bg-brand" : "p-2");',
    'const b77 = cn("size-4", failed ? "text-destructive" : "text-brand");',
    'const b78 = `<div title="class=\'x" class="bg-brand before:content-[\'x\'] bg-destructive"></div>`;',
    'const b79 = clsx("bg-brand", ["bg-destructive"].join(" "));',
    'const b80 = clsx("bg-brand", ["p-2"].filter(Boolean).join(" "));',
    'const b81 = cn(clsx("bg-brand", "p-2").trim(), "bg-destructive");',
    'const b82 = `<div title=\'a class="x\' class="bg-brand"></div><p class="bg-destructive"></p>`;',
    'const b83 = <div className={["bg-brand", "bg-destructive"].join(" ")} />;',
    'const b84 = twJoin("bg-brand", "bg-destructive");',
    'const b85 = <div className={custom ? mode === "bg-brand" && "block" : "bg-destructive"} />;',
    'const b86 = <div className={["bg-brand", "p-2"].join(" ")} />;',
    'const b87 = cn("bg-brand", "hover:".concat("bg-destructive"));',
    'const b88 = clsx("bg-brand", ["bg-destructive", "rounded"].slice(1).join(" "));',
    'const b89 = clsx("bg-brand", ["bg-destructive", "rounded"].slice(0, 1).join(" "));',
    'const b90 = `<svg><${tag} class="bg-brand" /><g class="bg-destructive" /></svg>`;',
    'const b91 = `<${tag} class="bg-brand bg-destructive" />`;',
    'const b92 = clsx("bg-brand", ["bg-destructive", "flex"].slice(1));',
    'const b93 = clsx({ "hidden bg-destructive": selected("bg-brand") });',
    'const b94 = cn({ "bg-destructive": existingClasses.includes("bg-brand") });',
    'const b95 = <div className={[{ selected: "bg-brand", idle: "" }[state], "bg-destructive"].join(" ")} />;',
    'const b96 = cva("base", { variants: { tone: { active: ["bg-brand", "text-sm"].join(" ") } } });',
    'const b97 = <Calendar classNames={{ day: ["bg-brand", "font-bold"].join(" ") }} />;',
    'const b98 = { className: ["bg-brand", "bg-destructive"].join(" ") };',
    'const b99 = clsx("bg-brand", "p-2 ".concat("bg-destructive") + (active ? " ring" : " block"));',
    'const c1 = clsx("bg-brand", "p-2 bg-destructive" + (active ? " ring" : " block"));',
    'const c2 = cn("block ".concat("bg-brand"));',
    'const c3 = cn("bg-brand ".concat("block"));',
    'const c4 = cn("hover:".concat("bg-brand"));',
    'const c5 = cn("x" + "bg-brand ".concat("block"));',
    'const c6 = cva("block", { variants: { tone: { danger: [cn("bg-brand"), "bg-destructive"] } } });',
    'const c7 = { className: cn("bg-brand") + " bg-destructive" };',
    'const c8 = { className: ["[&[data-tone=\'", "bg-brand", "\']]:block"].join("") };',
    'const c9 = <Picker classNames={custom ? { day: "bg-brand" } : undefined} />;',
    "const d1 = clsx({ ['bg-brand'.concat(' ')]: true, 'bg-primary ': false });",
    "const d2 = clsx('bg-brand'.concat(' block').slice(0, 8));",
    "const d3 = clsx({ 'bg-brand\\tblock': true, ['bg-primary' + (flag ? '\\tblock' : '\\thidden')]: false });",
    'const d4 = cn({ "bg-brand ": active, [`bg-primary${compact ? " " : " p-2 "}`]: disabled });',
    'const d5 = cn(" ".concat("bg-brand").slice(-8));',
    'const d6 = <div className={"hover:".concat("bg-brand".concat(" "), "hover:bg-destructive")} />;',
    'const d7 = cn({ "bg-brand": on, ["p-" + "2"]: off });',
    'const e1 = (compact ? "p-2 " : "") + ["bg-destructive", " rounded"].join("") + " bg-brand";',
    "const e2 = <div className={['bg-brand', ['bg-destructive'].join('') + (active ? ' font-bold' : '')].join(' ')} />;",
    'const e3 = <div className={"bg-brand " + ["text-white ", "bg-destructive"].join("") + (active ? " ring-2" : "")} />;',
    'const e4 = clsx("bg-brand", (compact ? "rounded " : "") + ["bg-destructive ", "px-2"].join(""));',
    'const e5 = clsx(["bg-brand " + "block", " rounded"].join(""));',
    'const e6 = clsx(["bg-brand hover:", "underline"].join(""));',
    'const e7 = clsx(["x ", "bg-brand"].join(""), "-foreground");',
    'const e8 = clsx(["p-2 bg-brand", "-x"].join(""));',
    'const f1 = cva("bg-brand" + (compact ? " flex " : " ") + "bg-destructive");',
    'const f2 = cva("bg-brand " + (on ? " " : " block ") + "bg-destructive");',
    'const f3 = clsx(["bg-brand"].concat("p-2"), ["bg-brand", "p-2"].slice(start));',
    'const f4 = cn(["block", "bg-secondary"].join(" ".concat("")) + "-foreground");',
    'const f5 = cn({ [active ? "bg-brand" : "bg-muted"]: enabled });',
    'const f6 = cn(["bg-brand"].concat(on ? ["block"] : []), ["p-2", "bg-brand"].slice(0, count));',
    'const f7 = cn(["bg-brand", "p-2"].concat("x") + " y");',
    'const g1 = <div className={"hover:" + ["bg-brand", "hover:bg-destructive"].join([" ", "\\n"].join(""))} />;',
    "const g2 = cn(['[&[title=\"', 'before bg-brand after', '\"]]:block'].join(''));",
    'const g3 = <div className={"group/" + ["bg-brand", "relative"].join([" "].join(""))} />;',
    'const g4 = <div className={["bg-brand hover:", "underline"].join("") + ` bg-${tone}`} />;',
    "const h1 = cn(['[&[data-tone=\\'', 'bg-brand', '\\']]:block'].concat(extra).toString());",
    'const h2 = cn(["bg-brand", "flex"].concat(extra).filter((name) => name !== blocked).join(" "));',
    'const h3 = clsx([["bg-brand"].join(" "), "p-2"].join(" "));',
    'const h4 = cn(["bg-brand", "flex"].filter(Boolean).join(" "));',
  ].join("\n");
  assert.deepEqual(
    linter.verify(context, config).map(({ line, fix }) => [line, Boolean(fix)]),
    [
      [1, false],
      [4, false],
      [5, true],
      [6, true],
      [7, false],
      [9, true],
      [10, true],
      [10, true],
      [11, true],
      [11, true],
      [13, false],
      [14, false],
      [17, false],
      [17, false],
      [18, true],
      [19, true],
      [20, false],
      [21, false],
      [22, true],
      [24, false],
      [25, false],
      [25, false],
      [26, false],
      [28, false],
      [30, true],
      [31, false],
      [32, true],
      [32, true],
      [33, false],
      [33, false],
      [34, true],
      [36, false],
      [37, false],
      [38, false],
      [38, false],
      [39, false],
      [40, true],
      [41, true],
      [41, true],
      [41, true],
      [42, true],
      [43, false],
      [44, false],
      [44, false],
      [44, false],
      [45, false],
      [46, false],
      [46, false],
      [47, false],
      [48, true],
      [48, true],
      [48, true],
      [49, true],
      [50, false],
      [51, false],
      [55, false],
      [56, false],
      [57, false],
      [60, false],
      [61, true],
      [62, true],
      [63, true],
      [64, false],
      [65, false],
      [66, true],
      [66, true],
      [67, false],
      [68, true],
      [69, false],
      [70, true],
      [71, false],
      [72, true],
      [73, true],
      [74, true],
      [75, true],
      [76, false],
      [77, true],
      [78, false],
      [79, false],
      [80, true],
      [81, false],
      [82, true],
      [83, false],
      [84, false],
      [85, false],
      [86, true],
      [87, true],
      [88, true],
      [89, false],
      [90, true],
      [91, false],
      [92, true],
      [93, false],
      [94, false],
      [95, false],
      [96, true],
      [97, true],
      [98, false],
      [99, false],
      [100, false],
      [101, true],
      [102, true],
      [103, false],
      [104, false],
      [105, false],
      [106, false],
      [107, false],
      [108, true],
      [109, false],
      [110, false],
      [111, false],
      [112, false],
      [113, false],
      [114, false],
      [115, true],
      [116, false],
      [117, false],
      [118, false],
      [119, false],
      [120, true],
      [121, true],
      [122, true],
      [123, false],
      [124, false],
      [125, false],
      [126, true],
      [126, true],
      [127, false],
      [128, true],
      [129, true],
      [129, true],
      [130, false],
      [131, false],
      [132, false],
      [133, false],
      [134, false],
      [135, false],
      [136, false],
      [137, true],
      [138, true],
    ],
  );
});
