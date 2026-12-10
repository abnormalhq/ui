import { defineConfig } from "vitest/config";

/**
 * The tests import the registry and site components as a project that installed the items would: through tsconfig's
 * path aliases, with .tsx compiled for React's automatic runtime. Interaction tests load tests/support/dom.ts first for
 * a happy-dom document, so the environment stays node.
 */
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: "node",
    include: ["tests/*.test.ts", "tests/*.test.tsx"],
  },
});
