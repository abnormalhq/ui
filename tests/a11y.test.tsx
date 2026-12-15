import { render } from "./support/render.tsx";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { onTestFinished, test, vi } from "vitest";
import { act, type ComponentType } from "react";
import axe from "axe-core";

/*
 * axe-core over every item's demo as it mounts in the DOM: names, labels, roles, ARIA attributes, duplicate ids. happy-dom has no
 * layout or stylesheet, so the rules that need them (colour contrast, target size) are left to a browser check, and so are the
 * page-level rules (landmarks, a page title, one h1): a demo is a fragment of a page, not a page, and one that shows an
 * item's variants side by side repeats the same landmark (two headers, two navigations with one name).
 */
const RULES = {
  "color-contrast": { enabled: false },
  "target-size": { enabled: false },
  region: { enabled: false },
  "page-has-heading-one": { enabled: false },
  "landmark-one-main": { enabled: false },
  "document-title": { enabled: false },
  "html-has-lang": { enabled: false },
  "landmark-unique": { enabled: false },
  "landmark-no-duplicate-banner": { enabled: false },
};

const demos = readdirSync(new URL("../src/demos/", import.meta.url))
  .filter((file) => file.endsWith(".tsx"))
  .map((file) => file.slice(0, -".tsx".length))
  .sort();

for (const name of demos) {
  test(`the ${name} demo has no accessibility violations`, async () => {
    const { default: Demo } = (await import(`~/demos/${name}.tsx`)) as { default: ComponentType<object> };
    if (name === "turnstile") {
      // Simulate the test key passing without fetching Cloudflare's script in happy-dom.
      window.turnstile = {
        render: (_container, { callback }) => {
          if (typeof callback === "function") callback("demo-token");
          return "demo";
        },
        reset: vi.fn(),
        remove: vi.fn(),
      };
      onTestFinished(() => {
        delete window.turnstile;
      });
    }
    const view = await render(<Demo />);
    // Let what an item measures from the layout after mounting (a resize handle's value) land first.
    await act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
    try {
      const results = await axe.run(view.container, { rules: RULES });
      assert.deepEqual(
        results.violations.map(
          (violation) => `${violation.id}: ${violation.nodes.map((node) => node.target.join(" ")).join(", ")}`,
        ),
        [],
      );
    } finally {
      await view.unmount();
    }
  });
}
