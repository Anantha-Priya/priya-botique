interface PolicyPageContent {
  title: string;
  description: string;
  sections: readonly {
    heading: string;
    paragraphs: readonly string[];
  }[];
}

export function PolicyPage({ content }: { content: PolicyPageContent }) {
  return (
    <main
      key={content.title}
      className="policy-page-enter mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-16 sm:px-6 lg:px-8"
    >
      <p className="text-sm font-semibold uppercase tracking-widest text-brand-burgundy">
        PRIYA Boutique
      </p>
      <h1 className="mt-4 text-4xl font-semibold">{content.title}</h1>
      <p className="mt-4 max-w-2xl text-lg leading-8 text-muted-foreground">
        {content.description}
      </p>
      <div className="mt-10 max-w-3xl space-y-8">
        {content.sections.map((section) => (
          <section key={section.heading}>
            <h2 className="font-heading text-2xl font-medium">
              {section.heading}
            </h2>
            <div className="mt-3 space-y-3 text-sm leading-7 text-muted-foreground">
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
