import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import type { Locale } from "~/i18n/locales";
import { localeHref } from "~/i18n/locale-path";
import { catalog, items, setupSteps } from "~/catalog";
import { CodeBlock } from "~/components/code-block";
import { ColorSwatch } from "~/components/color-swatch";
import { familyPalette } from "~/design";
import { registryCopy } from "~/registry-copy";

export default async function OverviewPage({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: "Overview" });
  const catalogT = await getTranslations({ locale, namespace: "Catalog" });
  const palette = await familyPalette();
  return (
    <div className="mx-auto grid max-w-4xl gap-10">
      <header>
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h1 className="font-heading text-4xl font-semibold tracking-heading">Abnormal UI</h1>
          <span className="text-sm text-muted-foreground tabular-nums">{t("items", { count: items.length })}</span>
        </div>
        <p className="mt-3 max-w-2xl text-lg text-muted-foreground">{t("description")}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button render={<Link href={localeHref(locale, "/gallery")} />}>{t("browseGallery")}</Button>
          <Button variant="outline" render={<Link href="#start" />}>
            {t("getStarted")}
          </Button>
        </div>
      </header>

      <section aria-labelledby="family-style" className="grid min-w-0 gap-2 border-y border-border py-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="family-style" className="font-heading text-xl font-semibold tracking-heading">
            {t("familyHeading")}
          </h2>
          <Link
            href={localeHref(locale, "/design")}
            className="rounded-control text-sm font-medium text-indigo underline-offset-4 hover:underline"
          >
            {t("exploreFamily")}
          </Link>
        </div>
        <p className="text-muted-foreground">{t("familyDescription")}</p>
        <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-6">
          {palette.slice(0, 6).map((color) => (
            <ColorSwatch key={color.name} color={color} />
          ))}
        </div>
      </section>

      <section aria-labelledby="start" className="grid min-w-0 gap-5">
        <h2 id="start" className="scroll-mt-20 font-heading text-2xl font-semibold tracking-heading">
          {t("getStarted")}
        </h2>
        <ol className="grid min-w-0 gap-5">
          {setupSteps.map(({ title, code, lang }, index) => (
            <li key={title} className="grid min-w-0 gap-2">
              <p className="text-base font-medium">
                {index + 1}. {catalogT(`setup.${index}`)}
              </p>
              <CodeBlock code={code} lang={lang} />
            </li>
          ))}
        </ol>
      </section>

      {catalog.map((group, index) => (
        <section key={group.title} className="grid min-w-0 gap-3">
          <h2 className="font-heading text-2xl font-semibold tracking-heading">{catalogT(`groups.${index}`)}</h2>
          <ul className="divide-y divide-border border-y border-border">
            {group.items.map((item) => {
              const copy = registryCopy(locale, item);
              return (
                <li key={item.name}>
                  <Link
                    href={localeHref(locale, `/components/${item.name}`)}
                    className="grid gap-1 px-2 py-3 hover:bg-accent focus-visible:-outline-offset-2 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-5"
                  >
                    <h3 className="font-semibold text-indigo">{copy.title}</h3>
                    <p className="text-sm text-muted-foreground">{copy.description}</p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
