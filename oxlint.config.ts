import { defineConfig } from "oxlint";
import next from "./registry/lib/oxlint-next.mjs";

/*
 * The same rules the projects run on their installed copies (abnormalhq, mail): React's hooks and compiler rules,
 * jsx-a11y, Next.js and TypeScript, as eslint-config-next's core-web-vitals and typescript configs set them. Linting the
 * registry here catches a hooks or a11y problem before a project reinstalls it. Oxlint runs them natively; the registry's
 * own rules run as a JS plugin, and the CSS rule through eslint/lint-css.mjs (Oxlint reads no CSS).
 */
export default defineConfig({
  // eslint-config-next's rules, shared through the registry (eslint/oxlint-next.mjs); a rule set here replaces its value.
  extends: [next],
  // Oxlint does not take `env` from an extended config, so the shared one's is set here.
  env: next.env,
  options: { typeAware: true },
  overrides: [
    {
      // A few type-aware rules, as abnormalhq runs: awaiting something that is not a promise, promises that are neither
      // awaited nor handled, promises passed where a void callback is expected, and type assertions the types already
      // make pointless, and APIs their authors marked @deprecated. oxlint-tsgolint runs them with the TypeScript compiler.
      files: ["**/*.{ts,tsx,mts}"],
      rules: {
        "typescript/await-thenable": "error",
        "typescript/no-floating-promises": [
          "error",
          {
            // Vitest runs the tests it registers; what test() and describe() return needs no handling.
            allowForKnownSafeCalls: [{ from: "package", package: "vitest", name: ["test", "it", "describe", "suite"] }],
          },
        ],
        "typescript/no-deprecated": "error",
        "typescript/no-misused-promises": "error",
        "typescript/no-unnecessary-type-assertion": "error",
      },
    },
    {
      // A bare <select> shows the browser's own arrow pressed against the right edge; NativeSelect draws the chevron with
      // room for it.
      files: ["**/*.tsx"],
      excludeFiles: ["registry/ui/native-select.tsx"],
      rules: {
        "react/forbid-elements": [
          "error",
          {
            forbid: [
              {
                element: "select",
                message: "Use NativeSelect from @/components/ui/native-select instead of a bare <select>.",
              },
            ],
          },
        ],
      },
    },
    {
      // The registry's own rules, run on the registry and the site, as each project runs them on its own code. Tests
      // spell out the classes components render, and the rule's demo the classes it reports.
      files: ["**/*.{ts,tsx}"],
      excludeFiles: ["tests/**", "src/demos/eslint-plugin.tsx"],
      jsPlugins: ["./registry/lib/eslint-plugin-abnormal.mjs"],
      rules: {
        "abnormal/no-hardcoded-classes": "error",
        "abnormal/no-native-title": "error",
        "abnormal/icon-button-label": "error",
        "abnormal/no-deprecated-colors": "error",
      },
    },
    {
      // Module paths never climb out of their folder (../): the site and tests import through ~ (src) and the registry's
      // own @/ paths, the ones the CLI rewrites to each project's aliases. `oxlint --fix` rewrites a climbing path.
      files: ["**/*.{ts,tsx,mts,mjs}"],
      jsPlugins: ["./registry/lib/eslint-plugin-abnormal.mjs"],
      rules: {
        "abnormal/no-parent-imports": [
          "error",
          { aliases: { "~/": "src", "@/lib/": "registry/lib", "@/components/ui/": "registry/ui" } },
        ],
      },
    },
  ],
  ignorePatterns: [
    ".next/**",
    "out/**",
    "public/r/**",
    "next-env.d.ts",
    ".wrangler/**",
    // A Claude Code worktree is a whole copy of the repository.
    ".claude/**",
  ],
});
