import { click, mountPerTest } from "./support/render.tsx";
import assert from "node:assert/strict";
import { act } from "react";
import { afterEach, test, vi } from "vitest";
import { InstallCommand } from "~/components/install-command";

const { mount } = mountPerTest();
const key = "abnormal-ui:package-manager";
const command = (names: string) => (
  <InstallCommand
    command={`shadcn@latest add ${names}`}
    managerLabel="包管理器"
    copy={{ label: "复制", copiedLabel: "已复制", failedLabel: "复制失败" }}
  />
);
const button = (root: Element, text: string) =>
  Array.from(root.querySelectorAll("button")).find((node) => node.textContent === text)!;

afterEach(() => {
  window.localStorage.clear();
});

test("changing the runner updates every command, the clipboard and the next page", async () => {
  const writeText = vi.fn(async (_value: string) => {});
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  const first = command("@abnormal/button @abnormal/dialog");
  const { container } = await mount(
    <>
      {first}
      {command("@abnormal/theme")}
    </>,
  );
  const code = () => Array.from(container.querySelectorAll("pre code"), (node) => node.textContent);
  assert.equal(container.querySelectorAll('[aria-label="包管理器"]').length, 2);
  for (const [name, prefix] of [
    ["npm", "npx"],
    ["yarn", "yarn dlx"],
    ["pnpm", "pnpm dlx"],
    ["bun", "bunx"],
  ] as const) {
    await click(button(container, name));
    const expected = `${prefix} shadcn@latest add @abnormal/button @abnormal/dialog`;
    assert.deepEqual(code(), [expected, `${prefix} shadcn@latest add @abnormal/theme`]);
    assert.equal(window.localStorage.getItem(key), name);
    await click(container.querySelector('button[aria-label="复制"]')!);
    assert.equal(writeText.mock.calls.at(-1)?.[0], expected);
  }
  const next = await mount(first);
  assert.ok(next.container.querySelector("code")?.textContent.startsWith("bunx "));
  await act(async () => {
    window.localStorage.setItem(key, "constructor");
    window.dispatchEvent(new Event("storage"));
  });
  assert.ok(code()[0]?.startsWith("pnpm dlx "), "ignore unrecognized stored values");
});

test("storage failures keep the selector working within the page", async () => {
  const { container } = await mount(command("@abnormal/input"));
  vi.spyOn(window.localStorage, "setItem").mockImplementation(() => {
    throw new Error("denied");
  });
  await click(button(container, "npm"));
  assert.equal(container.querySelector("code")?.textContent, "npx shadcn@latest add @abnormal/input");
  vi.restoreAllMocks();
  await click(button(container, "pnpm"));
});
