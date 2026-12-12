import assert from "node:assert/strict";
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
    }
    check("highlight-foreground", "highlight");
    check("primary-foreground", "primary");
  });
}
