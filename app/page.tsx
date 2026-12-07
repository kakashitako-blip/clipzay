import Link from "next/link";
import { expireCampaigns } from "@/lib/db";
import { getT } from "@/lib/i18n";
import { Words } from "./components/ui";
import { HeroCards, PayoutDemo, ProcessFlow, Rotator, ScrollWords } from "./components/landing";

export const dynamic = "force-dynamic";

// Landing, rebuilt 2026-12-07: three things only. 1) you can earn here, 2) watch views become money, 3) pick → clip → paid.
export default async function Home() {
  expireCampaigns();
  const { t } = await getT();
  const kinds = t("hero_rot").split("|");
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
            <span className="sr-only">{t("hero_l1").replace("{x}", kinds[0])} </span>
            <span aria-hidden>
              {l1a && <Words text={l1a.trim()} />}
              {l1a && " "}
              <Rotator words={kinds} />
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

      {/* ---------- 2 · VIEWS TURN INTO MONEY (look C: night + glass) ---------- */}
      <section className="grain relative left-1/2 !mt-0 w-screen -translate-x-1/2 bg-night px-5 pb-20 pt-14 text-white sm:pb-28 sm:pt-20">
        <div className="mx-auto max-w-5xl text-center">
          <h2 className="text-balance text-3xl font-semibold leading-[1.15] tracking-tight sm:text-5xl">
            <ScrollWords text={t("pay_title")} />
          </h2>
          <p className="reveal mx-auto mt-4 max-w-xl text-sm leading-relaxed text-white/65 sm:text-base">{t("pay_sub")}</p>
          <div className="mt-12 sm:mt-16">
            <PayoutDemo
              img="/hero-cards/talk-podcast.webp"
              labels={{
                clip: t("pay_clip"),
                example: t("kind_example"),
                views: t("views"),
                balance: t("pay_balance"),
                rate: t("pay_rate"),
                verified: t("pay_verified"),
                cashout: t("pay_cashout"),
                sent: t("pay_sent"),
                ks: t("ks"),
                summary: t("pay_sub"),
              }}
            />
          </div>
        </div>
      </section>

      {/* ---------- 3 · HOW IT WORKS: pick → clip → paid ---------- */}
      <section id="how" className="mx-auto max-w-4xl">
        <div className="mb-8 text-center">
          <h2 className="text-balance text-3xl font-semibold leading-[1.15] tracking-tight sm:text-5xl">
            <ScrollWords text={t("flow_title")} />
          </h2>
          <p className="reveal mt-3 text-sm text-muted sm:text-base">{t("flow_sub")}</p>
        </div>
        <ProcessFlow
          labels={{
            steps: [
              { title: t("flow_1"), desc: t("flow_1d") },
              { title: t("flow_2"), desc: t("flow_2d") },
              { title: t("flow_3"), desc: t("flow_3d") },
            ],
            kinds: kinds.slice(0, 3).map((k) => k[0].toUpperCase() + k.slice(1)),
            rate: `1,000 ${t("ks")} / 1K`,
            posted: t("flow_posted"),
            submitted: t("flow_submitted"),
            checked: t("flow_checked"),
            paid: t("flow_paid"),
            ks: t("ks"),
          }}
        />
        <div className="mt-12 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
          <Link href="/signup?role=clipper" className="btn btn-accent px-7 py-3.5">
            {t("start_clipping")}
          </Link>
          <Link href="/campaigns" className="text-sm font-medium text-muted transition-colors duration-150 hover:text-fg">
            {t("live_campaigns")} →
          </Link>
        </div>
      </section>
    </div>
  );
}
