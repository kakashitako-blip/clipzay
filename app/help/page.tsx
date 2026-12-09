import type { Metadata } from "next";
import Link from "next/link";
import { getT, getLang } from "@/lib/i18n";
import { faq } from "@/lib/faq";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLang()) === "en" ? "Help & FAQ — ShalClip" : "အကူအညီ နဲ့ FAQ — ShalClip" };
}

export default async function Help() {
  const { t, lang } = await getT();
  const groups = faq(lang);
  const contact = process.env.CONTACT_EMAIL;

  const more = (
    <div className="card p-6">
      <div className="font-semibold">{t("faq_more")}</div>
      <p className="mt-1 text-sm text-muted">
        {contact ? (
          <>
            {t("faq_contact")} <span className="font-medium text-fg">{contact}</span>
          </>
        ) : (
          t("faq_contact_dash")
        )}
      </p>
      <Link href="/campaigns" className="btn btn-primary mt-4">
        {t("lb_join")}
      </Link>
    </div>
  );

  return (
    <div className="grid gap-10 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-14 xl:grid-cols-[360px_minmax(0,1fr)]">
      {/* left: title, section nav, contact (sticky on desktop) */}
      <aside className="space-y-8 lg:sticky lg:top-24 lg:self-start">
        <div className="text-center lg:text-left">
          <span className="eyebrow">{t("faq_eyebrow")}</span>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">{t("faq_title")}</h1>
          <p className="mx-auto mt-3 max-w-xl text-sm text-muted lg:mx-0">{t("faq_sub")}</p>
        </div>
        <nav className="flex flex-wrap justify-center gap-2 text-sm lg:hidden">
          {groups.map((g) => (
            <a key={g.id} href={`#${g.id}`} className="pill hover:border-lime/50">
              {g.title}
            </a>
          ))}
        </nav>
        <nav className="hidden flex-col gap-1 border-l border-line lg:flex">
          {groups.map((g) => (
            <a
              key={g.id}
              href={`#${g.id}`}
              className="-ml-px flex items-center justify-between gap-4 border-l-2 border-transparent py-2.5 pl-5 pr-2 text-[15px] font-medium text-muted transition-colors hover:border-lime hover:text-fg"
            >
              <span>{g.title}</span>
              <span className="font-mono text-xs">{g.items.length}</span>
            </a>
          ))}
        </nav>
        <div className="hidden lg:block">{more}</div>
      </aside>

      {/* right: the questions, two columns on wide screens */}
      <div className="min-w-0 space-y-12">
        {groups.map((g) => (
          <section key={g.id} id={g.id} className="scroll-mt-24">
            <h2 className="mb-4 text-lg font-semibold lg:text-xl">{g.title}</h2>
            <div className="grid items-start gap-3 xl:grid-cols-2">
              {g.items.map((x, j) => (
                <details key={x.q} className="card group p-5 transition-colors hover:border-lime/30 open:border-lime/40">
                  <summary className="flex cursor-pointer list-none items-start gap-4 text-[15px] font-medium [&::-webkit-details-marker]:hidden">
                    <span className="mt-0.5 shrink-0 font-mono text-xs text-muted">{String(j + 1).padStart(2, "0")}</span>
                    <span className="min-w-0 flex-1">{x.q}</span>
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-lime/10 text-lime transition group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 pl-8 text-sm leading-relaxed text-muted">{x.a}</p>
                </details>
              ))}
            </div>
          </section>
        ))}
        <div className="lg:hidden">{more}</div>
      </div>
    </div>
  );
}
