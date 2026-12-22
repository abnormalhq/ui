export function GuideSection({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="grid min-w-0 scroll-mt-20 gap-5">
      <h2 id={`${id}-title`} className="font-heading text-2xl font-semibold tracking-heading">
        {title}
      </h2>
      {children}
    </section>
  );
}
