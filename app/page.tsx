import Link from "next/link";
import { expireCampaigns, listActiveCampaigns, platformStats } from "@/lib/db";
import { getT } from "@/lib/i18n";
import { compact, mmk } from "@/lib/config";
import { CampaignCard, Empty, Stat } from "./components/ui";

export const dynamic = "force-dynamic";

export default async function Home() {
  expireCampaigns();
  const { t } = await getT();
  const s = platformStats();
  const campaigns = listActiveCampaigns().slice(0, 6);

  return (
    <div className="space-y-14">
      <section className="grid items-center gap-10 pt-4 md:grid-cols-[1.2fr_1fr]">
        <div>
          <span className="pill border-lime/40 text-lime">🇲🇲 Myanmar · TikTok · Facebook · YouTube</span>
          <h1 className="mt-4 text-4xl font-black leading-tight md:text-5xl">
            <span className="grad-text">{t("tagline")}</span>
          </h1>
          <p className="mt-4 max-w-xl text-muted">{t("hero_sub")}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/signup?role=clipper" className="btn btn-primary px-5 py-3">
              ✂️ {t("start_clipping")}
            </Link>
            <Link href="/signup?role=brand" className="btn btn-ghost px-5 py-3">
              📣 {t("launch_campaign")}
            </Link>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Stat label={t("stat_paid")} value={mmk(s.earned)} />
          <Stat label={t("stat_views")} value={compact(s.views)} />
          <Stat label={t("stat_clippers")} value={String(s.clippers)} />
          <Stat label={t("stat_live")} value={String(s.live)} />
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between">
          <h2 className="text-xl font-bold">🔥 {t("live_campaigns")}</h2>
          <Link href="/campaigns" className="text-sm text-lime hover:underline">
            {t("campaigns")} →
          </Link>
        </div>
        {campaigns.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {campaigns.map((c) => (
              <CampaignCard key={c.id} c={c} t={t} />
            ))}
          </div>
        ) : (
          <Empty>{t("no_campaigns")}</Empty>
        )}
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        {(
          [
            [t("for_clippers"), ["c_step1", "c_step2", "c_step3", "c_step4"], "/signup?role=clipper", t("start_clipping")],
            [t("for_brands"), ["b_step1", "b_step2", "b_step3", "b_step4"], "/signup?role=brand", t("launch_campaign")],
          ] as const
        ).map(([title, steps, href, cta]) => (
          <div key={href} className="card p-6">
            <div className="text-xs uppercase tracking-wider text-muted">{t("how_it_works")}</div>
            <h3 className="mt-1 text-lg font-bold">{title}</h3>
            <ol className="mt-4 space-y-3">
              {steps.map((k, i) => (
                <li key={k} className="flex gap-3 text-sm">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-lime/15 font-mono text-xs text-lime">
                    {i + 1}
                  </span>
                  <span>{t(k)}</span>
                </li>
              ))}
            </ol>
            <Link href={href} className="btn btn-ghost mt-5">
              {cta} →
            </Link>
          </div>
        ))}
      </section>
    </div>
  );
}
