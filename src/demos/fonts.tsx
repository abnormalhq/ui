export const defaultCopy = {
  headings: "Manrope for interface headings, text and controls",
  display: "Bricolage Grotesque for the wordmark",
  editorial: "Newsreader and Noto Serif SC for editorial text",
  code: "IBM Plex Mono for code and identifiers",
};

export default function FontsDemo({ copy: overrides = {} }: { copy?: Partial<typeof defaultCopy> } = {}) {
  const copy = { ...defaultCopy, ...overrides };
  return (
    <div className="grid w-full gap-5">
      <p className="font-heading text-2xl font-semibold">{copy.headings}</p>
      <p className="font-display text-xl font-bold">{copy.display}</p>
      <p className="font-serif text-lg">{copy.editorial}</p>
      <p className="font-mono text-base">{copy.code}</p>
    </div>
  );
}
