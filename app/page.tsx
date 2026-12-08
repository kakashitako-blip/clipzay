import Link from "next/link";
import { expireCampaigns } from "@/lib/db";
import { getT } from "@/lib/i18n";
import { Words } from "./components/ui";
import { HeroCards, ScrollWords, ProcessList } from "./components/landing";

export const dynamic = "force-dynamic";

// Landing, rebuilt 2026-12-07: 1) you can earn here, 2) the whole process as a scroll story, task → clip → views → paid.
export default async function Home() {
  expireCampaigns();
  const { t, lang } = await getT();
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
              "radial-gradient(70% 55% at 50% 0%, rgba(245,104,15,.42), transparent 70%), linear-gradient(180deg, color-mix(in oklch, var(--night) 35%, transparent) 0%, color-mix(in oklch, var(--night) 60%, transparent) 55%, var(--night) 100%)",
          }}
        />
        <div className="hero-parallax relative mx-auto flex max-w-4xl flex-col items-center px-5 pb-6 pt-32 text-center sm:pt-36">
          <h1 className="rise text-[2.1rem] font-semibold leading-[1.1] tracking-tight [--d:80ms] sm:text-6xl lg:text-7xl">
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
          <p className="rise mt-6 max-w-xl text-sm leading-relaxed text-white/75 [--d:160ms] sm:text-base">{t("hero_lead")}</p>
          <div className="rise mt-9 flex flex-wrap justify-center gap-3 [--d:240ms]">
            <Link href="/signup?role=clipper" className="btn btn-accent px-7 py-3.5">
              {t("start_clipping")}
            </Link>
            <Link href="/signup?role=brand" className="btn border border-white/30 px-7 py-3.5 text-white backdrop-blur hover:bg-white/10">
              {t("launch_campaign")}
            </Link>
          </div>
          <HeroCards
            cards={[
              { img: "/hero-cards/mlbb-streamer.webp", label: "Live stream", pos: -2 },
              { img: "/hero-cards/movie-trailer.webp", label: "Movie trailer", pos: -1 },
              { img: "/hero-cards/talk-podcast.webp", label: "Podcast", pos: 0 },
              { img: "/hero-cards/reality-show.webp", label: "Reality show", pos: 1 },
              { img: "/hero-cards/travel-vlogger.webp", label: "Vlog", pos: 2 },
            ]}
            tags={{ money: `+12,000 ${t("ks")}`, handle: "@thura.clips", views: "48.2K" }}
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
