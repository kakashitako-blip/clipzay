import Link from "next/link";
import { expireCampaigns, listActiveCampaigns } from "@/lib/db";
import { getT } from "@/lib/i18n";
import { CampaignCard, Words } from "./components/ui";
import { SAMPLE_CAMPAIGNS } from "@/lib/campaign-sample";
import { ScrollWords, ProcessList } from "./components/landing";
import { PayoutScene } from "./components/hero-photo";
import { CoverHero } from "./components/client";
import { InViewVideo } from "./components/inview-video";

export const dynamic = "force-dynamic";

// Landing, rebuilt 2026-12-07: 1) you can earn here, 2) the whole process as a scroll story, task → clip → views → paid.
export default async function Home() {
  expireCampaigns();
  const { t, lang } = await getT();
  const live = listActiveCampaigns();
  const liveCount = live.length; // real campaigns only; hidden while there are none
  // a few open campaigns (labelled examples before launch), most budget left first
  const picks = (live.length ? live : SAMPLE_CAMPAIGNS).slice().sort((a, b) => b.pool - b.spent - (a.pool - a.spent)).slice(0, 4);
  const kinds = t("hero_rot").split("|");
  const word = lang === "my" ? "ဗီဒီယို" : "videos"; // one plain word, not a rotating list (2026-12-08)
  const [l1a, l1b = ""] = t("hero_l1").split("{x}");

  return (
    <div className="cover-scope space-y-24">
      {/* ---------- 1 · HERO: income (full bleed under the transparent header) ---------- */}
      <CoverHero className="grain z-0 -mt-8 !mb-0 ml-[calc(50%-50vw)] w-screen overflow-hidden bg-night text-white">
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(55% 45% at 15% 0%, rgba(245,104,15,.30), transparent 70%), var(--night)",
          }}
        />
        {/* Editorial layout (2026-12-08, owner's reference): left headline + live count, a hairline, then kinds + three big tiles */}
        <div className="hero-cover relative mx-auto max-w-[1600px] px-5 pb-16 pt-28 sm:px-8 sm:pt-36 lg:px-12">
          <div className="flex items-end justify-between gap-6">
            <h1 className="rise text-[2.6rem] font-bold leading-[1.05] tracking-[-0.02em] [--d:80ms] sm:text-6xl lg:text-7xl">
              <span className="sr-only">{t("hero_l1").replace("{x}", word)} </span>
              <span aria-hidden>
                {l1a && <Words text={l1a.trim()} />}
                {l1a && " "}
                <span className="hl hl-dark">{word}</span>
                {l1b && !/^[.,!?]/.test(l1b) && " "}
                {l1b && <Words text={l1b.trim()} />}
              </span>
              <br />
              <Words text={t("hero_l2")} />
            </h1>
            {liveCount > 0 && (
              <Link href="/campaigns" className="rise hidden shrink-0 text-right [--d:160ms] sm:block">
                <span className="block font-mono text-6xl font-semibold leading-none tracking-tight lg:text-7xl">
                  ({String(liveCount).padStart(2, "0")})
                </span>
                <span className="mt-2 block text-[13px] text-white/60">{t("hero_live")}</span>
              </Link>
            )}
          </div>
          <div className="rise mt-7 flex flex-col gap-6 [--d:200ms] sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-md text-[15px] leading-relaxed text-white/70 sm:text-base">{t("hero_lead")}</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/signup?role=clipper" className="btn btn-accent px-7 py-3.5">
                {t("start_clipping")}
              </Link>
              <Link href="/signup?role=brand" className="btn border border-white/25 px-7 py-3.5 text-white hover:bg-white/10">
                {t("launch_campaign")}
              </Link>
            </div>
          </div>
          <div className="mt-12 border-t border-white/10" />
          <PayoutScene
            img="/hero-photo/tea-shop.webp"
            pos="50% 50%"
            mobilePos="80% 50%"
            items={(["podcast", "trailer", "reality", "stream", "vlog"] as const).map((k, j) => ({
              label: j < 4 ? kinds[j] : "Vlog",
              views: heroViews[k],
              rate: heroRate[k],
              poster: `/hero-clips/${k}-1.jpg`,
            }))}
            labels={lang === "my"
              ? {
                  line1: "Stop scrolling. Start clipping.",
                  line2: "ကြည့်သူကနေ ငွေရှာသူ ဖြစ်လိုက်ပါ။",
                  approved: "ကလစ် အတည်ပြုပြီး",
                  clipOf: "{k} ကလစ် · TikTok",
                  views: "views",
                  viewsSub: "TikTok မှ စစ်ပြီး",
                  payout: "ငွေလွှဲပြီး",
                  payoutSub: "သောကြာနေ့ · KBZPay",
                }
              : {
                  line1: "Stop scrolling. Start clipping.",
                  line2: "Go from viewer to earner.",
                  approved: "Clip approved",
                  clipOf: "{k} clip · TikTok",
                  views: "views",
                  viewsSub: "Checked on TikTok",
                  payout: "Payout sent",
                  payoutSub: "Friday · KBZPay",
                }}
          />
        </div>
      </CoverHero>

      {/* ---------- 2 · THE PROCESS: a giant title, then six rows, each with a clip that plays itself (Monolog-style list) ---------- */}
      <section id="how" className="sheet grain relative z-10 left-1/2 !mt-0 !mb-0 w-screen -translate-x-1/2 overflow-hidden border-t border-white/10 bg-night pb-20 pt-16 text-white shadow-[0_-40px_80px_-30px_rgba(0,0,0,.85)] sm:pb-28 sm:pt-24">
        <div className="mx-auto max-w-[1600px] px-5 sm:px-8 lg:px-12">
          <h2 className="text-balance text-[2.6rem] font-bold leading-[1.15] tracking-[-0.03em] sm:text-7xl lg:text-[6.5rem] lg:leading-[1.08]">
            <ScrollWords text={t("flow_title")} />
          </h2>
          <p className="reveal mt-5 max-w-xl text-sm leading-relaxed text-white/60 sm:text-base">{t("flow_sub")}</p>
        </div>
        <ProcessList
          labels={{
            steps: ([1, 2, 3, 4, 5, 6] as const).map((i) => ({ title: t(`st_${i}`), desc: t(`st_${i}d`) })),
            campaigns: t("st_campaigns"),
            pod: t("st_pod"),
            podKind: t("st_pod_kind"),
            trailer: t("st_trailer"),
            trailerKind: t("st_trailer_kind"),
            rate1: t("st_rate").replace("{n}", "1,000"),
            rate2: t("st_rate").replace("{n}", "800"),
            submit: t("st_submit"),
            link: t("st_link"),
            send: t("st_send"),
            sent: t("st_sent"),
            checking: t("st_checking"),
            posting: t("st_posting"),
            posted: t("st_posted"),
            dash: t("dashboard"),
            earned: t("earned"),
            viewsShort: t("views"),
            balance: t("balance"),
            onHold: t("on_hold"),
            clipsH: t("clips"),
            statusH: t("status"),
            approved: t("approved"),
            views: t("st_views"),
            ks: t("ks"),
            notif: t("nt_kbz").replace("{amt}", "40,000"),
            now: t("nt_now"),
          }}
        />
        <div className="mt-12 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 px-5">
          <Link href="/signup?role=clipper" className="btn btn-accent px-7 py-3.5">
            {t("start_clipping")}
          </Link>
          <Link href="/campaigns" className="text-sm font-medium text-white/65 transition-colors duration-150 hover:text-white">
            {t("live_campaigns")} →
          </Link>
        </div>
      </section>

      {/* ---------- 3 · OPEN CAMPAIGNS: a few to pick from right now ---------- */}
      <section className="relative z-10 left-1/2 !mt-0 !mb-0 w-screen -translate-x-1/2 border-t border-line bg-page pb-20 pt-16 sm:pb-24 sm:pt-20">
        <div className="mx-auto max-w-[1600px] px-5 sm:px-8 lg:px-12">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <h2 className="reveal text-3xl font-semibold tracking-tight sm:text-4xl">{t("live_campaigns")}</h2>
          <Link href="/campaigns" className="text-sm font-medium text-muted transition-colors duration-150 hover:text-fg">
            {t("view_all")} →
          </Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 [&>*:nth-child(4)]:hidden sm:[&>*:nth-child(4)]:block lg:[&>*:nth-child(4)]:hidden 2xl:[&>*:nth-child(4)]:block">
          {picks.map((c) => (
            <CampaignCard key={c.id} c={c} t={t} />
          ))}
        </div>
        </div>
      </section>

      {/* ---------- 4 · UGC: film product videos for brands (new to most people here, so it gets its own section) ---------- */}
      <section className="relative z-10 left-1/2 !mt-0 -mb-8 w-screen -translate-x-1/2 border-t border-line bg-page pb-20 pt-16 sm:pb-24 sm:pt-20">
        <div className="mx-auto max-w-[1600px] px-5 sm:px-8 lg:px-12">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
            <div className="max-w-2xl">
              <h2 className="reveal text-3xl font-semibold tracking-tight sm:text-4xl">{t("hu_title")}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">{t("hu_sub")}</p>
            </div>
            <Link href="/ugc" className="text-sm font-medium text-muted transition-colors duration-150 hover:text-fg">
              {t("ugc_what")}
            </Link>
          </div>
          <div className="grid gap-10 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] lg:gap-12 xl:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
            <div className="flex flex-col">
              <ol className="space-y-6">
                {([1, 2, 3] as const).map((i) => (
                  <li key={i} className="flex gap-4">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-panel-2 font-mono text-sm font-semibold text-fg">{i}</span>
                    <div>
                      <div className="font-semibold">{t(`hu_s${i}`)}</div>
                      <p className="mt-1 text-sm leading-relaxed text-muted">{t(`hu_s${i}d`)}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
                <Link href="/campaigns?k=ugc" className="btn btn-accent px-6 py-3">
                  {t("hu_find")}
                </Link>
                <Link href="/brand/new" className="text-sm font-medium text-muted transition-colors duration-150 hover:text-fg">
                  {t("hu_brand")} →
                </Link>
              </div>
            </div>
            {/* the 5 kinds of UGC video, AI-made samples (OpenArt Veo 3.1, 2026-12-10; fictional people, no real brands) */}
            <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 sm:-mx-8 sm:px-8 lg:mx-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0">
              {([1, 2, 3, 4, 5] as const).map((i) => (
                <figure key={i} className="w-[44%] shrink-0 snap-start sm:w-[30%] lg:w-auto">
                  <div className="relative overflow-hidden rounded-2xl ring-1 ring-line">
                    <InViewVideo src={`/ugc-samples/${i}.mp4`} poster={`/ugc-samples/${i}.jpg`} label={t("ugc_sound")} className="aspect-[9/16]" />
                    <span className="pointer-events-none absolute left-2 top-2 rounded-full bg-black/55 px-2 py-0.5 text-[11px] text-white ring-1 ring-white/20">
                      {t("ugc_sample")}
                    </span>
                  </div>
                  <figcaption className="mt-2 text-sm font-medium">{t(`hu_t${i}`)}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

// Hero payout story: example numbers. Views on one clip, and the campaign rate (Ks per 1,000 views), per kind.
// The photo is AI-made (OpenArt Nano Banana Pro, 2026-12-09); the woman in it is fictional.
const heroViews = { podcast: 48200, trailer: 124000, reality: 58600, stream: 36100, vlog: 41900 };
const heroRate = { podcast: 300, trailer: 200, reality: 250, stream: 300, vlog: 350 };
