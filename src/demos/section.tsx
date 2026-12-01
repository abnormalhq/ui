import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { PageLead, SectionTitle } from "@/components/ui/section-heading";

export const defaultCopy = {
  title: "Private and protected out of the box",
  lead: "Private keys stay in your browser, masked addresses keep your real one out of sign-up forms, and lookalike senders are flagged before you reply.",
  action: "See the security details",
};

export default function SectionDemo({ copy: overrides = {} }: { copy?: Partial<typeof defaultCopy> } = {}) {
  const copy = { ...defaultCopy, ...overrides };
  return (
    // The gallery frame is short, so the demo drops the screen height and keeps the ground, the padding and the order.
    <Section tone="ink" className="min-h-0! w-full rounded-panel max-sm:min-h-0!">
      <Container>
        <SectionTitle>{copy.title}</SectionTitle>
        <PageLead>{copy.lead}</PageLead>
        <Button size="cta" variant="outline" className="mt-8">
          {copy.action}
        </Button>
      </Container>
    </Section>
  );
}
