import Link from "next/link";
import { expireCampaigns, listActiveCampaigns } from "@/lib/db";
import { getT } from "@/lib/i18n";
import { Words } from "./components/ui";
import { HeroKinds, ScrollWords, ProcessList } from "./components/landing";

export const dynamic = "force-dynamic";

// Landing, rebuilt 2026-12-07: 1) you can earn here, 2) the whole process as a scroll story, task → clip → views → paid.
export default async function Home() {
  expireCampaigns();
  const { t, lang } = await getT();
  const liveCount = listActiveCampaigns().length; // real campaigns only; hidden while there are none
  const kinds = t("hero_rot").split("|");
  const word = lang === "my" ? "ဗီဒီယို" : "videos"; // one plain word, not a rotating list (2026-12-08)
  const [l1a, l1b = ""] = t("hero_l1").split("{x}");

  return (
    <div className="space-y-24 pb-8">
      {/* ---------- 1 · HERO: income (full bleed under the transparent header) ---------- */}
      <section className="grain relative left-1/2 -mt-8 !mb-0 w-screen -translate-x-1/2 overflow-hidden bg-night text-white">
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(55% 45% at 15% 0%, rgba(245,104,15,.30), transparent 70%), var(--night)",
          }}
        />
        {/* Editorial layout (2026-12-08, owner's reference): left headline + live count, a hairline, then kinds + three big tiles */}
        <div className="relative mx-auto max-w-[1600px] px-5 pb-16 pt-28 sm:px-8 sm:pt-36 lg:px-12">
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
          <HeroKinds
            copy={{
              heading: t("hero_kinds"),
              steps: [t("hk_s1"), t("hk_s2"), t("hk_s3"), t("hk_s4")],
              views: t("hk_views"),
              earn: t("hk_earn"),
              rate: t("hk_rate"),
              example: t("hk_example"),
            }}
            items={[
              { label: kinds[0], img: "/hero-cards/talk-podcast.webp", pos: "50% 75%", x: 62, len: "1:24:10", seg: [0.41, 0.53], cut: "48s", views: 52400, rate: 1000 },
              { label: kinds[1], img: "/hero-cards/movie-trailer.webp", pos: "50% 50%", x: 50, len: "2:31", seg: [0.22, 0.4], cut: "27s", views: 86300, rate: 800 },
              { label: kinds[2], img: "/hero-cards/reality-show.webp", pos: "50% 45%", x: 52, len: "58:20", seg: [0.6, 0.71], cut: "35s", views: 41800, rate: 1200 },
              { label: kinds[3], img: "/hero-cards/mlbb-streamer.webp", pos: "50% 30%", x: 46, len: "3:12:45", seg: [0.33, 0.42], cut: "40s", views: 67500, rate: 1000 },
              { label: "Vlog", img: "/hero-cards/travel-vlogger.webp", pos: "50% 60%", x: 55, len: "18:05", seg: [0.5, 0.64], cut: "30s", views: 29600, rate: 1500 },
            ]}
          />
        </div>
      </section>

      {/* ---------- 2 · THE PROCESS: a giant title, then six rows, each with a clip that plays itself (Monolog-style list) ---------- */}
      <section id="how" className="grain relative left-1/2 !mt-0 w-screen -translate-x-1/2 overflow-hidden bg-night pb-20 pt-16 text-white sm:pb-28 sm:pt-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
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
            example: t("kind_example"),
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
    </div>
  );
}
