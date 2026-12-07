import { defineConfig } from "oxlint";

/*
 * The same rules the projects run on their installed copies (abnormalhq, mail): React's hooks and compiler rules,
 * jsx-a11y, Next.js and TypeScript, as eslint-config-next's core-web-vitals and typescript configs set them. Linting the
 * registry here catches a hooks or a11y problem before a project reinstalls it. Oxlint runs them natively; the registry's
 * own rules run as a JS plugin, and the CSS rule through eslint/lint-css.mjs (Oxlint reads no CSS).
 */
export default defineConfig({
  plugins: ["react", "nextjs", "import", "jsx-a11y", "typescript"],
  // eslint-config-next turns on these rules and no others; Oxlint's own default set is left off so the switch changes
  // tools, not what is checked.
  categories: { correctness: "off" },
  options: { typeAware: true },
  env: { browser: true, node: true, builtin: true },
  rules: {
    // eslint-config-next/core-web-vitals: React, its hooks and compiler rules, accessibility and Next.js.
    "react/display-name": "error",
    "react/jsx-key": "error",
    "react/jsx-no-comment-textnodes": "error",
    "react/jsx-no-duplicate-props": "error",
    "react/jsx-no-undef": "error",
    "react/no-children-prop": "error",
    "react/no-danger-with-children": "error",
    "react/no-direct-mutation-state": "error",
    "react/no-find-dom-node": "error",
    "react/no-is-mounted": "error",
    "react/no-render-return-value": "error",
    "react/no-string-refs": "error",
    "react/require-render-return": "error",
    "react/no-unescaped-entities": "error",
    "react/rules-of-hooks": "error",
    "react/exhaustive-deps": "warn",
    "react/static-components": "error",
    "react/use-memo": "error",
    "react/preserve-manual-memoization": "error",
    "react/incompatible-library": "warn",
    "react/immutability": "error",
    "react/globals": "error",
    "react/refs": "error",
    "react/set-state-in-effect": "error",
    "react/error-boundaries": "error",
    "react/purity": "error",
    "react/set-state-in-render": "error",
    "react/unsupported-syntax": "warn",
    "import/no-anonymous-default-export": "warn",
    "jsx-a11y/alt-text": ["warn", { elements: ["img"], img: ["Image"] }],
    "jsx-a11y/aria-props": "warn",
    "jsx-a11y/aria-proptypes": "warn",
    "jsx-a11y/aria-unsupported-elements": "warn",
    "jsx-a11y/role-has-required-aria-props": "warn",
    "jsx-a11y/role-supports-aria-props": "warn",
    "nextjs/google-font-display": "warn",
    "nextjs/google-font-preconnect": "warn",
    "nextjs/next-script-for-ga": "warn",
    "nextjs/no-async-client-component": "warn",
    "nextjs/no-before-interactive-script-outside-document": "warn",
    "nextjs/no-css-tags": "warn",
    "nextjs/no-head-element": "warn",
    // ESLint's copy checks links against a pages/ folder and finds none in an App Router project; Oxlint's flags every
    // <a href="/…">, so it stays off as it was in effect.
    "nextjs/no-html-link-for-pages": "off",
    "nextjs/no-img-element": "warn",
    "nextjs/no-page-custom-font": "warn",
    "nextjs/no-styled-jsx-in-document": "warn",
    "nextjs/no-sync-scripts": "error",
    "nextjs/no-title-in-document-head": "warn",
    "nextjs/no-typos": "warn",
    "nextjs/no-unwanted-polyfillio": "warn",
    "nextjs/inline-script-id": "error",
    "nextjs/no-assign-module-variable": "error",
    "nextjs/no-document-import-in-page": "error",
    "nextjs/no-duplicate-head": "error",
    "nextjs/no-head-import-in-document": "error",
    "nextjs/no-script-component-in-head": "error",
    // eslint-config-next/typescript: typescript-eslint's recommended rules.
    "no-array-constructor": "error",
    "no-unused-expressions": "warn",
    "no-unused-vars": "warn",
    "typescript/ban-ts-comment": "error",
    "typescript/no-duplicate-enum-values": "error",
    "typescript/no-empty-object-type": "error",
    "typescript/no-explicit-any": "error",
    "typescript/no-extra-non-null-assertion": "error",
    "typescript/no-misused-new": "error",
    "typescript/no-namespace": "error",
    "typescript/no-non-null-asserted-optional-chain": "error",
    "typescript/no-require-imports": "error",
    "typescript/no-this-alias": "error",
    "typescript/no-unnecessary-type-constraint": "error",
    "typescript/no-unsafe-declaration-merging": "error",
    "typescript/no-unsafe-function-type": "error",
    "typescript/no-wrapper-object-types": "error",
    "typescript/prefer-as-const": "error",
    "typescript/prefer-namespace-keyword": "error",
    "typescript/triple-slash-reference": "error",
  },
  overrides: [
    {
      // typescript-eslint's eslint-recommended, for TypeScript files.
      files: ["**/*.{ts,tsx,mts,cts}"],
      rules: { "no-var": "error", "prefer-const": "error", "prefer-rest-params": "error", "prefer-spread": "error" },
    },
    {
      // A few type-aware rules, as abnormalhq runs: awaiting something that is not a promise, promises that are neither
      // awaited nor handled, promises passed where a void callback is expected, and type assertions the types already
      // make pointless. oxlint-tsgolint runs them with the TypeScript compiler.
      files: ["**/*.{ts,tsx,mts}"],
      rules: {
        "typescript/await-thenable": "error",
        "typescript/no-floating-promises": [
          "error",
          {
            // node:test runs the tests it registers; the promise test() and describe() return needs no handling.
            allowForKnownSafeCalls: [
              { from: "package", package: "node:test", name: ["test", "it", "describe", "suite"] },
            ],
          },
        ],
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
