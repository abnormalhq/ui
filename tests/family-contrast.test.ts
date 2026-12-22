import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "vitest";
import { galleryTokens } from "~/gallery";

function luminance(hex: string) {
  assert.match(hex, /^#[a-f\d]{6}$/i);
  const linear = (offset: number) => {
    const channel = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(1) + 0.7152 * linear(3) + 0.0722 * linear(5);
}

for (const mode of ["light", "dark"] as const) {
  test(mode + " text stays legible across work surfaces and actions", async () => {
    const { colors } = await galleryTokens();
    const palette = new Map(colors.map((color) => [color.name, color[mode]]));
    const check = (ink: string, surface: string) => {
      const text = luminance(palette.get(ink)!);
      const fill = luminance(palette.get(surface)!);
      const contrast = (Math.max(text, fill) + 0.05) / (Math.min(text, fill) + 0.05);
      assert.ok(contrast >= 4.5, ink + " on " + surface + " measured " + contrast.toFixed(2));
    };
    for (const surface of ["background", "card", "popover", "sidebar", "canvas", "selected", "muted"]) {
      check("foreground", surface);
      check("muted-foreground", surface);
      check("indigo", surface);
      check("signal", surface);
    }
    check("highlight-foreground", "highlight");
    check("foreground", "highlight-muted");
    check("primary-foreground", "primary");
  });
}

test("white initials stay legible on every shaded avatar hue", async () => {
  const { colors } = await galleryTokens();
  const css = readFileSync("registry/styles/abnormal.css", "utf8");
  const shades = [
    ...css.matchAll(/--avatar-shade: linear-gradient\(145deg, #000000([\da-f]{2}) 0%, #000000([\da-f]{2}) 100%\)/g),
  ];
  for (const [mode, shade] of [
    ["light", shades[0]!],
    ["dark", shades[1]!],
  ] as const) {
    const [from, to] = [parseInt(shade[1]!, 16) / 255, parseInt(shade[2]!, 16) / 255];
    // The initials start about a third of the way down the gradient.
    const black = from + (to - from) * 0.35;
    for (const color of colors) {
      if (!/^category-[a-z]+$/.test(color.name) || color.name === "category-gray") continue;
      const shaded = color[mode].replace(/[\da-f]{2}/gi, (channel) =>
        Math.round(parseInt(channel, 16) * (1 - black))
          .toString(16)
          .padStart(2, "0"),
      );
      const contrast = 1.05 / (luminance(shaded) + 0.05);
      assert.ok(contrast >= 4.5, `white on ${color.name} (${mode}) measured ${contrast.toFixed(2)}`);
    }
  }
});

test("dark work surfaces stay neutral and distinct from the canvas to the selected row", async () => {
  const { colors } = await galleryTokens();
  const palette = new Map(colors.map(({ name, dark }) => [name, dark]));
  const gray = (name: string) => {
    const hex = palette.get(name)!;
    assert.match(hex, /^#([0-9a-f]{2})\1\1$/i, name + " should be neutral");
    return parseInt(hex.slice(1, 3), 16);
  };
  const tones = ["canvas", "sidebar", "background", "card", "accent", "popover", "muted", "selected"].map(gray);
  assert.ok(gray("background") <= 20, "keep the page near black");
  assert.ok(tones.every((value, i) => !i || value > tones[i - 1]!));
  for (const name of ["border", "input", "foreground", "muted-foreground", "sidebar-accent"]) gray(name);
});
