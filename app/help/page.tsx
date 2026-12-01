import type { Metadata } from "next";
import Link from "next/link";
import { getT, getLang } from "@/lib/i18n";
import { faq } from "@/lib/faq";
import { Em } from "../components/ui";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLang()) === "en" ? "Help & FAQ — ShalClip" : "အကူအညီ နဲ့ FAQ — ShalClip" };
}

export default async function Help() {
  const { t, lang } = await getT();
  const groups = faq(lang);
  const contact = process.env.CONTACT_EMAIL;

  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <div className="text-center">
        <span className="eyebrow">{t("faq_eyebrow")}</span>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">
          <Em>{t("faq_title")}</Em>
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-muted">{t("faq_sub")}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-2 text-sm">
          {groups.map((g) => (
            <a key={g.id} href={`#${g.id}`} className="pill hover:border-lime/50">
              {g.title}
            </a>
          ))}
        </div>
      </div>

      {groups.map((g) => (
        <section key={g.id} id={g.id} className="scroll-mt-24">
          <h2 className="mb-3 text-lg font-semibold">{g.title}</h2>
          <div className="card divide-y divide-line overflow-hidden">
            {g.items.map((x) => (
              <details key={x.q} className="group px-5 py-4">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-sm font-medium [&::-webkit-details-marker]:hidden">
                  <span>{x.q}</span>
                  <span className="shrink-0 text-lime transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-muted">{x.a}</p>
              </details>
            ))}
          </div>
        </section>
      ))}

      <div className="card flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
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
        </div>
        <Link href="/campaigns" className="btn btn-primary">
          {t("lb_join")} →
        </Link>
      </div>
    </div>
  );
}
