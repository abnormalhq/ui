import { Eyebrow, HeadingMark, HeroTitle, PageLead, PageTitle, SectionTitle } from "@/components/ui/section-heading";

export const defaultCopy = {
  hero: "A mailbox with your name on it",
  heroLead: "An @abnormalhq.com address with a calendar, contacts and end-to-end encryption.",
  help: "Help center",
  pageTitle: "Find your answer",
  lead: "Step-by-step guides for setting up, using and managing a mailbox.",
  pricing: "Pricing",
  title: "Pay for what you send",
};

export default function SectionHeadingDemo({ copy: overrides = {} }: { copy?: Partial<typeof defaultCopy> } = {}) {
  const copy = { ...defaultCopy, ...overrides };
  return (
    <div className="grid w-full gap-14">
      {/* The hero line and an inner page's title are each a page's h1; the demo shows them as paragraphs so the gallery keeps one h1. */}
      <div>
        <HeroTitle asChild>
          <p>{copy.hero}</p>
        </HeroTitle>
        <PageLead>{copy.heroLead}</PageLead>
      </div>
      <div>
        <Eyebrow>{copy.help}</Eyebrow>
        <PageTitle asChild className="mt-3">
          <p>
            {copy.pageTitle}
            <HeadingMark>.</HeadingMark>
          </p>
        </PageTitle>
        <PageLead>{copy.lead}</PageLead>
      </div>
      <div>
        <Eyebrow>{copy.pricing}</Eyebrow>
        <SectionTitle className="mt-3">
          {copy.title}
          <HeadingMark>.</HeadingMark>
        </SectionTitle>
      </div>
    </div>
  );
}
