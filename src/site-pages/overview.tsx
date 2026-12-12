import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { PostageStamp } from "@/components/ui/coast-art";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Eyebrow, HeadingMark, SectionTitle } from "@/components/ui/section-heading";
import type { Locale } from "~/i18n/locales";
import { localeHref } from "~/i18n/locale-path";
import { catalog, items, setupSteps } from "~/catalog";
import { CodeBlock } from "~/components/code-block";
import { registryCopy } from "~/registry-copy";

export default async function OverviewPage({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: "Overview" });
  const catalogT = await getTranslations({ locale, namespace: "Catalog" });
  return (
    <div className="mx-auto grid max-w-4xl gap-14">
      <header className="ui-coast relative rounded-tile p-6 sm:p-8 lg:pr-56">
        <div className="flex items-center justify-between gap-3">
          <Eyebrow>{t("items", { count: items.length })}</Eyebrow>
          <PostageStamp
            className="w-20 shrink-0 lg:absolute lg:top-1/2 lg:right-8 lg:w-44 lg:-translate-y-1/2"
            motif="desktop"
          />
        </div>
        <SectionTitle className="mt-3 font-heading font-bold" render={<h1 />}>
          Abnormal UI<HeadingMark>.</HeadingMark>
        </SectionTitle>
        <p className="mt-4 max-w-2xl text-lg text-muted-foreground">{t("description")}</p>
        <Link
          href={localeHref(locale, "/gallery")}
          className="ui-action mt-6 inline-flex rounded-button bg-highlight px-5 py-3 font-bold text-highlight-foreground hover:bg-highlight/80"
        >
          {t("browseGallery")}
        </Link>
      </header>

      <section aria-labelledby="family-style" className="grid gap-3 border-y border-border py-6">
        <h2 id="family-style" className="font-heading text-2xl font-bold tracking-heading">
          {t("familyHeading")}
        </h2>
        <p className="max-w-2xl text-muted-foreground">{t("familyDescription")}</p>
        <Link
          href={localeHref(locale, "/design")}
          className="w-fit rounded-control font-medium underline underline-offset-4"
        >
          {t("exploreFamily")}
        </Link>
      </section>

      <section aria-labelledby="start" className="grid gap-5">
        <h2 id="start" className="font-heading text-2xl font-bold tracking-heading">
          {t("getStarted")}
        </h2>
        <ol className="grid gap-5">
          {setupSteps.map(({ title, code, lang }, index) => (
            <li key={title} className="grid gap-2">
              <p className="text-base font-medium">
                {index + 1}. {catalogT(`setup.${index}`)}
              </p>
              <CodeBlock code={code} lang={lang} />
            </li>
          ))}
        </ol>
      </section>

      {catalog.map((group, index) => (
        <section key={group.title} className="grid gap-4">
          <h2 className="font-heading text-2xl font-bold tracking-heading">{catalogT(`groups.${index}`)}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {group.items.map((item) => (
              <Card
                key={item.name}
                variant="interactive"
                render={<Link href={localeHref(locale, `/components/${item.name}`)} />}
              >
                <CardHeader className="pb-4">
                  {/* Under the group's h2, so each card title is an h3. */}
                  <CardTitle className="text-base font-semibold" render={<h3 />}>
                    {registryCopy(locale, item).title}
                  </CardTitle>
                  <CardDescription>{registryCopy(locale, item).description}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
