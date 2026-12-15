import { readFile } from "node:fs/promises";
import { basename, extname } from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import { getMessages, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import type { ComponentType } from "react";
import { Badge } from "@/components/ui/badge";
import { Disclosure, DisclosureContent, DisclosureList, DisclosureTrigger } from "@/components/ui/disclosure";
import { Eyebrow } from "@/components/ui/section-heading";
import type { Locale } from "~/i18n/locales";
import { localeHref } from "~/i18n/locale-path";
import { catalog, getItem, installCommand } from "~/catalog";
import { componentProps } from "~/component-props";
import { CodeBlock } from "~/components/code-block";
import type { CodeLang } from "~/highlight";
import { designNotes, variantsOf } from "~/notes";
import { localizedDesignNotes } from "~/i18n/design-notes";
import { registryCopy } from "~/registry-copy";

type DemoProps = { copy?: Record<string, string>; locale?: string; hrefPrefix?: string };

export async function componentMetadata(locale: Locale, name: string): Promise<Metadata> {
  const item = getItem(name);
  if (!item) return {};
  const copy = registryCopy(locale, item);
  return { title: copy.title, description: copy.description };
}

function Section({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="grid min-w-0 scroll-mt-20 gap-3">
      <h2 className="font-heading text-xl font-semibold tracking-heading">{title}</h2>
      {children}
    </section>
  );
}

/** A note from a source comment, with its `backticked` words set in code. */
function Note({ text }: { text: string }) {
  return (
    <p className="text-pretty text-muted-foreground">
      {text.split(/(`[^`]+`)/).map((part, index) =>
        part.startsWith("`") ? (
          <code key={index} className="rounded-chip bg-muted px-1 py-0.5 font-mono text-sm text-foreground">
            {part.slice(1, -1)}
          </code>
        ) : (
          part
        ),
      )}
    </p>
  );
}

export default async function ComponentPage({ name, locale }: { name: string; locale: Locale }) {
  const item = getItem(name);
  if (!item) notFound();

  const { default: Demo } = (await import(`~/demos/${item.name}.tsx`)) as { default: ComponentType<DemoProps> };
  const groupIndex = catalog.findIndex(({ items: members }) => members.includes(item));
  const t = await getTranslations({ locale, namespace: "ItemPage" });
  const catalogT = await getTranslations({ locale, namespace: "Catalog" });
  const messages = locale === "zh-CN" ? await getMessages({ locale }) : undefined;
  const demoCopy = messages
    ? (messages.Demos as Record<string, Record<string, string>> | undefined)?.[item.name]
    : undefined;
  // Exported at build (dynamicParams is off), so these files are never read at runtime.
  const usage = await readFile(`src/demos/${item.name}.tsx`, "utf8");
  const sources = await Promise.all(item.files.map(async ({ path }) => ({ path, code: await readFile(path, "utf8") })));
  const requires = item.registryDependencies?.map((name) => name.replace("@abnormal/", "")) ?? [];
  const packages = item.dependencies ?? [];
  const code = sources.filter(({ path }) => /\.tsx?$/.test(path));
  const notes = localizedDesignNotes(
    locale,
    item.name,
    code.flatMap(({ code: text }) => designNotes(text)),
  );
  const variants = code.flatMap(({ code: text }) => variantsOf(text));
  const props = code.flatMap(({ code: text }) => componentProps(text));

  return (
    <article className="mx-auto grid max-w-4xl gap-10">
      <header>
        <Eyebrow>{catalogT(`groups.${groupIndex}`)}</Eyebrow>
        <h1 className="mt-2 font-heading text-3xl font-semibold tracking-heading">
          {registryCopy(locale, item).title}
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-muted-foreground">{registryCopy(locale, item).description}</p>
        <nav aria-label={t("onPage")} className="mt-3 flex flex-wrap gap-x-5 text-sm font-medium text-indigo">
          <a href="#install" className="inline-flex min-h-9 items-center hover:underline">
            {t("install")}
          </a>
          <a href="#usage" className="inline-flex min-h-9 items-center hover:underline">
            {t("usage")}
          </a>
          {props.length > 0 && (
            <a href="#props" className="inline-flex min-h-9 items-center hover:underline">
              {t("properties")}
            </a>
          )}
          <a href={`/r/${item.name}.json`} className="inline-flex min-h-9 items-center hover:underline">
            {item.name}.json
          </a>
        </nav>
      </header>

      <Section title={t("preview")}>
        {/* Full width on phones: the gutter is the page's, so a table or a card gets the whole screen. */}
        <div className="-mx-4 flex min-h-48 items-center justify-center overflow-x-auto border-y border-border p-4 sm:mx-0 sm:rounded-panel sm:border-x sm:p-5 md:p-10">
          <Demo
            copy={demoCopy}
            locale={locale === "zh-CN" ? "zh-CN" : "en-GB"}
            hrefPrefix={locale === "zh-CN" ? "/zh" : ""}
          />
        </div>
      </Section>

      {notes.length > 0 && (
        <Section title={t("designNotes")}>
          {/* A reading measure: the notes are paragraphs, and at the column's full width a line ran to 128 characters. */}
          <div className="grid max-w-prose gap-3">
            {notes.map((text) => (
              <Note key={text} text={text} />
            ))}
          </div>
        </Section>
      )}

      {variants.length > 0 && (
        <Section title={t("variants")}>
          <dl className="grid gap-3">
            {variants.map(({ name, options, defaultOption }) => (
              <div key={name} className="grid gap-1.5 sm:grid-cols-[6rem_minmax(0,1fr)] sm:gap-4">
                <dt className="font-mono text-sm">{name}</dt>
                <dd className="flex flex-wrap gap-1.5">
                  {options.map((option) => (
                    <Badge
                      key={option}
                      variant={option === defaultOption ? "default" : "outline"}
                      className="font-mono"
                    >
                      {option}
                    </Badge>
                  ))}
                  {defaultOption && <span className="self-center text-xs text-muted-foreground">{t("default")}</span>}
                </dd>
              </div>
            ))}
          </dl>
        </Section>
      )}

      <Section id="install" title={t("install")}>
        <CodeBlock code={installCommand(item.name)} lang="bash" />
        {requires.length + packages.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
            <span className="mr-1">{t("bringsIn")}</span>
            {requires.map((name) => (
              <Badge key={name} variant="outline" render={<Link href={localeHref(locale, "/components/" + name)} />}>
                {name}
              </Badge>
            ))}
            {packages.map((name) => (
              <Badge key={name}>{name}</Badge>
            ))}
          </div>
        )}
      </Section>

      <Section id="usage" title={t("usage")}>
        <CodeBlock code={usage} lang="tsx" />
      </Section>

      {props.length > 0 && (
        <Section id="props" title={t("properties")}>
          <p className="max-w-prose text-sm text-muted-foreground">{t("propertyScope")}</p>
          <DisclosureList>
            {props.map(({ component, fields, conditions }) => (
              <Disclosure key={component} open={props.length === 1}>
                <DisclosureTrigger className="min-h-12 py-2">
                  <span className="min-w-0 flex-1 font-mono text-sm font-semibold wrap-anywhere">{component}</span>
                </DisclosureTrigger>
                <DisclosureContent className="mt-1 grid gap-3 text-sm">
                  {fields.length > 0 && (
                    <dl className="divide-y divide-border">
                      {fields.map(({ name, type, optional, defaultValue }) => (
                        <div
                          key={name}
                          className="grid gap-x-3 gap-y-1 py-2 wrap-anywhere sm:grid-cols-[minmax(10rem,1fr)_2fr]"
                        >
                          <dt className="flex flex-wrap items-baseline gap-x-2">
                            <code className="text-foreground">{name}</code>
                            <span className="text-xs">{optional ? t("optional") : t("required")}</span>
                          </dt>
                          <dd>
                            <code>{type}</code>
                            {defaultValue !== undefined && (
                              <div className="text-xs">
                                {t("defaultValue")} <code className="text-foreground">{defaultValue}</code>
                              </div>
                            )}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  {conditions.length > 0 && (
                    <>
                      <p>{t("conditions")}</p>
                      {conditions.map((condition) => (
                        <pre
                          key={condition}
                          className="rounded-control bg-muted p-3 whitespace-pre-wrap wrap-anywhere text-foreground"
                        >
                          <code>{condition}</code>
                        </pre>
                      ))}
                    </>
                  )}
                </DisclosureContent>
              </Disclosure>
            ))}
          </DisclosureList>
        </Section>
      )}

      <DisclosureList>
        {/* An item can bring several files (table brings table-row.ts), and each one is installed. */}
        {sources.map(({ path, code }) => (
          <Disclosure key={path}>
            <DisclosureTrigger>
              <span className="min-w-0 flex-1 font-heading text-xl font-semibold tracking-heading">
                {sources.length > 1 ? t("sourceFile", { filename: basename(path) }) : t("source")}
              </span>
            </DisclosureTrigger>
            <DisclosureContent>
              <CodeBlock code={code} lang={(extname(path) === ".mjs" ? "ts" : extname(path).slice(1)) as CodeLang} />
            </DisclosureContent>
          </Disclosure>
        ))}
      </DisclosureList>
    </article>
  );
}
