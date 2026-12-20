import { createCssVariablesTheme, createHighlighterCore, type ShikiTransformer } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

export type CodeLang = "bash" | "css" | "json" | "ts" | "tsx";

// Colors come from the --shiki-* variables in globals.css, so one output serves both themes.
const theme = createCssVariablesTheme({ name: "abnormal", fontStyle: false });

// Only these grammars and no WASM, to keep the build light.
const highlighter = createHighlighterCore({
  themes: [theme],
  langs: [
    import("@shikijs/langs/bash"),
    import("@shikijs/langs/css"),
    import("@shikijs/langs/json"),
    import("@shikijs/langs/ts"),
    import("@shikijs/langs/tsx"),
  ],
  engine: createJavaScriptRegexEngine(),
});

// Keep the full utility names here for Tailwind's scanner. Unknown token colors keep Shiki's inline style.
export const tokenClasses: Record<string, string> = {
  "color:var(--shiki-foreground)": "sk-foreground",
  "color:var(--shiki-token-comment)": "sk-comment",
  "color:var(--shiki-token-punctuation)": "sk-punctuation",
  "color:var(--shiki-token-parameter)": "sk-parameter",
  "color:var(--shiki-token-keyword)": "sk-keyword",
  "color:var(--shiki-token-string)": "sk-string",
  "color:var(--shiki-token-string-expression)": "sk-string-expression",
  "color:var(--shiki-token-link)": "sk-link",
  "color:var(--shiki-token-function)": "sk-function",
  "color:var(--shiki-token-constant)": "sk-constant",
};

const colorClasses: ShikiTransformer = {
  name: "abnormal:color-classes",
  span(node) {
    const style = node.properties.style;
    const className = typeof style === "string" ? tokenClasses[style] : undefined;
    if (!className) return;
    delete node.properties.style;
    this.addClassToHast(node, className);
  },
};

/** Returns token spans separated by <br>, to go inside a <code>. */
export async function highlight(code: string, lang: CodeLang) {
  return (await highlighter).codeToHtml(code, {
    lang,
    theme: theme.name!,
    structure: "inline",
    transformers: [colorClasses],
  });
}
