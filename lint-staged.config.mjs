// On commit, process only staged files: code gets oxlint --fix then oxfmt, stylesheets the theme checks then oxfmt, and
// everything else oxfmt can format goes to oxfmt. The glob groups do not overlap, so the same file is never rewritten by
// parallel tasks at once.
const config = {
  "*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}": [
    "oxlint --fix --no-error-on-unmatched-pattern",
    "oxfmt --no-error-on-unmatched-pattern",
  ],
  // Stylesheets get the theme checks (abnormal/no-hardcoded-css) before oxfmt, so a hardcoded value fails here, not first in CI.
  "*.css": [
    'node registry/lib/lint-css.mjs --ignore "registry/styles/abnormal*.css"',
    "oxfmt --no-error-on-unmatched-pattern",
  ],
  "*.{json,jsonc,md,mdx,html,yml,yaml,toml}": "oxfmt --no-error-on-unmatched-pattern",
};

export default config;
