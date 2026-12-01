// Shared layout for the Terms / Privacy pages. English is the binding text (TikTok and Google reviewers read it), so the
// Burmese page shows the full Burmese translation first and the English original below it.
export function LegalPage({
  title,
  updated,
  updatedLabel = "Last updated",
  intro,
  children,
}: {
  title: string;
  updated: string;
  updatedLabel?: string;
  intro?: string;
  children: React.ReactNode;
}) {
  return (
    <article className="mx-auto max-w-2xl py-6 text-[15px] leading-relaxed [&:lang(my)]:leading-[1.8] [&_h2]:mb-2 [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_p]:mb-3 [&_ul]:mb-3">
      <span className="eyebrow">ShalClip</span>
      <h1 className="mt-4 text-4xl font-semibold tracking-tight">{title}</h1>
      <p className="text-sm text-muted">
        {updatedLabel} {updated}
      </p>
      {intro && <p className="mt-4 rounded-2xl bg-panel-2 p-4 text-sm">{intro}</p>}
      {children}
    </article>
  );
}

/** Divider + heading before the English original on the Burmese page. */
export function EnglishOriginal({ children }: { children: React.ReactNode }) {
  return (
    <section lang="en" className="mt-12 border-t border-line pt-8">
      <h2 className="!mt-0">English version (binding)</h2>
      {children}
    </section>
  );
}

export const contact = () => process.env.CONTACT_EMAIL || "the ShalClip admin (via the site)";
