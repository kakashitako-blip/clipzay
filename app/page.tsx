import Link from "next/link";
import { expireCampaigns, leaderboard, listActiveCampaigns, platformStats } from "@/lib/db";
import { getT } from "@/lib/i18n";
import { compact, DEMO_MODE, mmk } from "@/lib/config";
import { featuredClips } from "@/lib/featured";
import { CampaignCard, Em, Empty, Words } from "./components/ui";
import { ClipCarousel, type CarouselClip } from "./components/carousel";
import { LeaderRow } from "./components/leaderboard";
import { CountUp } from "./components/countup";
import { SAMPLE_LEADERS } from "@/lib/leaderboard-sample";
import { SAMPLE_CAMPAIGNS } from "@/lib/campaign-sample";
import { Icon } from "./components/icons";

export const dynamic = "force-dynamic";

const dur = (s: number | null) => (s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : null);

// Dot meter, like the reference's "Adventure ●●●●●●●●●○○ 45"
function Dots({ on, total = 12 }: { on: number; total?: number }) {
  return (
    <span className="flex gap-[5px]">
      {Array.from({ length: total }, (_, k) => (
        <span key={k} className={`h-[7px] w-[7px] rounded-full ${k < on ? "bg-lime" : "bg-line"}`} />
      ))}
    </span>
  );
}

// One section-header pattern for the whole page: title, an optional muted line, and a "see all" link on the right.
function SectionHead({ title, sub, href, linkLabel }: { title: React.ReactNode; sub?: React.ReactNode; href?: string; linkLabel?: string }) {
  return (
    <div className="reveal mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h2>
        {sub && <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">{sub}</div>}
      </div>
      {href && (
        <Link href={href} className="text-sm font-medium text-muted transition-colors duration-150 hover:text-fg">
          {linkLabel} →
        </Link>
      )}
    </div>
  );
}

export default async function Home() {
  expireCampaigns();
  const { t, lang } = await getT();
  const s = platformStats();
  const liveCampaigns = listActiveCampaigns();
  // before launch: labelled, non-joinable example campaigns (same as /campaigns)
  const cSample = liveCampaigns.length === 0;
  const campaigns = cSample ? SAMPLE_CAMPAIGNS : liveCampaigns;
  // internal demo (DEMO_MODE, pre-launch only): headline numbers come from the example data
  const stats =
    DEMO_MODE && cSample
      ? {
          live: SAMPLE_CAMPAIGNS.length,
          earned: SAMPLE_LEADERS.reduce((a, l) => a + l.earned, 0),
          views: SAMPLE_LEADERS.reduce((a, l) => a + l.views, 0),
        }
      : { live: s.live, earned: s.earned, views: s.views };
  const realLeaders = leaderboard("month", 5);
  // before launch: same labelled example as /leaderboard
  const lbSample = realLeaders.length === 0;
  const leaders = lbSample ? SAMPLE_LEADERS.slice(0, 5) : realLeaders;
  const lbLabels = { trusted: t("lb_trusted"), fresh: t("lb_new"), trustedHint: t("lb_trusted_hint"), freshHint: t("lb_new_hint") };
  // real campaigns only; before launch show the planned launch rate (≤ 1,000 Ks per 1K views)
  const avgRate = liveCampaigns.length
    ? Math.round(liveCampaigns.reduce((a, c) => a + c.rate_per_1k, 0) / liveCampaigns.length)
    : 1000;
  const featured = await featuredClips();
  const clips: CarouselClip[] = featured.map((f) => ({
    id: f.id,
    handle: f.handle,
    name: f.name,
    // famous creators' public TikToks are only examples: badge them so nobody reads them as ShalClip members
    kindLabel: t(f.kind === "clipzay" ? "kind_clipzay" : "kind_example"),
    caption: f.caption.replace(/#\S+/g, "").trim(),
    views: compact(f.views),
    likes: compact(f.likes),
    duration: dur(f.duration),
  }));
  const heroCovers = featured.slice(0, 3).map((f) => f.id);
  const realClip = featured.find((f) => f.kind === "clipzay"); // a real ShalClip clip, once campaigns run
  const examplesOnly = !realClip;

  return (
    <div className="space-y-24 pb-8">
      {/* ---------- HERO (full bleed under the transparent header) ---------- */}
      <section className="grain relative left-1/2 -mt-8 w-screen -translate-x-1/2 overflow-hidden bg-night text-white">
        <div className="hero-drift absolute inset-0 grid grid-cols-3 opacity-60" aria-hidden>
          {heroCovers.map((id, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={`${id}-${i}`} src={`/api/thumb/${id}`} alt="" loading="lazy" decoding="async" className="h-full w-full scale-110 object-cover blur-[18px]" />
          ))}
        </div>
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(70% 55% at 50% 0%, rgba(245,104,15,.42), transparent 70%), linear-gradient(180deg, rgba(11,18,38,.35) 0%, rgba(11,18,38,.55) 55%, rgba(11,18,38,.95) 100%)",
          }}
        />
        <div className="hero-parallax relative mx-auto flex min-h-[600px] max-w-4xl flex-col items-center justify-center px-5 pb-20 pt-32 text-center sm:min-h-[680px]">
          <h1
            className={`rise font-semibold leading-[1.05] tracking-tight [--d:80ms] sm:text-6xl lg:text-7xl ${lang === "my" ? "text-[2.1rem]" : "text-[2.6rem]"}`}
          >
            <Words text={t("hero_pre")} /> <Em dark>{t("hero_em")}</Em>
            <br />
            <Words text={t("hero_post")} />
          </h1>
          <p className="rise mt-6 max-w-xl text-sm leading-relaxed text-white/75 [--d:160ms] sm:text-base">{t("hero_sub")}</p>
          <div className="rise mt-9 flex flex-wrap justify-center gap-3 [--d:240ms]">
            <Link href="/signup?role=clipper" className="btn btn-accent px-7 py-3.5">
              {t("start_clipping")}
            </Link>
            <Link
              href="/signup?role=brand"
              className="btn border border-white/30 px-7 py-3.5 text-white backdrop-blur hover:bg-white/10"
            >
              {t("launch_campaign")}
            </Link>
          </div>
        </div>
      </section>

      {/* ---------- TRENDING CLIPS CAROUSEL ---------- */}
      <section className="text-center">
        <span className="eyebrow">{t(examplesOnly ? "examples" : "trending")}</span>
        <h2 className="reveal mx-auto mt-3 max-w-2xl text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
          {examplesOnly ? (
            <>
              <Words text={`${t("ex_pre")} ${t("ex_em")} ${t("ex_post")}`} />
            </>
          ) : (
            <>
              <Words text={`${t("trend_pre")} ${t("trend_em")} ${t("trend_post")}`} />
            </>
          )}
        </h2>
        <div className="mt-12">
          <ClipCarousel clips={clips} watchLabel={t("watch")} viewAllLabel={t("view_all")} />
        </div>
        <p className="mx-auto mt-5 max-w-lg text-xs leading-relaxed text-muted">{t("sample_note")}</p>
      </section>

      {/* ---------- ABOUT: three matching cards ---------- */}
      <section>
        <div className="grid items-start gap-3 md:grid-cols-[1fr_1.4fr] md:gap-10">
          <span className="eyebrow">{t("about")}</span>
          <p className="text-lg leading-relaxed tracking-tight sm:text-xl">{t("about_text")}</p>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          <div className="reveal lift card flex min-h-[260px] flex-col p-6">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-panel-2">
              <Icon name="scissors" className="h-[18px] w-[18px]" />
            </span>
            <h3 className="mt-5 font-semibold">{t("for_clippers")}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{t("bento_dark")}</p>
            <Link href="/signup?role=clipper" className="mt-auto pt-6 text-sm font-semibold text-lime hover:underline">
              {t("start_clipping")} →
            </Link>
          </div>
          <div className="reveal lift card flex min-h-[260px] flex-col p-6">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-panel-2">
              <Icon name="trend" className="h-[18px] w-[18px]" />
            </span>
            <h3 className="mt-5 font-semibold">{t("made_for")}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{t("bento_brand")}</p>
            <Link href="/signup?role=brand" className="mt-auto pt-6 text-sm font-semibold text-lime hover:underline">
              {t("launch_campaign")} →
            </Link>
          </div>
          <div className="reveal lift card flex min-h-[260px] flex-col p-6">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-panel-2">
              <Icon name="lock" className="h-[18px] w-[18px]" />
            </span>
            <h3 className="mt-5 font-semibold">{t("protect_title")}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{t("protect_sub")}</p>
            <div className="mt-auto space-y-3 pt-6 text-xs">
              {(
                [
                  ["p_engagement", 11],
                  ["p_curve", 9],
                  ["p_owner", 12],
                ] as const
              ).map(([k, on]) => (
                <div key={k} className="flex items-center justify-between gap-3">
                  <span className="w-24 shrink-0 text-muted">{t(k)}</span>
                  <Dots on={on} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- BIG STATS ROW ---------- */}
      <section className="grid grid-cols-2 gap-y-10 border-y border-line py-12 text-center md:grid-cols-4">
        {(
          [
            [<CountUp key="r" value={avgRate} />, t("s_rate")],
            [t("hourly"), t("s_hourly")],
            [t("days7"), t("s_hold")],
            ["KBZPay", t("s_pay")],
          ] as [React.ReactNode, string][]
        ).map(([big, small]) => (
          <div key={small} className="reveal">
            <div className="whitespace-nowrap text-2xl font-semibold tracking-tight sm:text-4xl">{big}</div>
            <div className="mt-1.5 text-xs text-muted">{small}</div>
          </div>
        ))}
      </section>

      {/* ---------- TRUST: HOW FAKE VIEWS ARE CAUGHT ---------- */}
      <section className="grain relative left-1/2 w-screen -translate-x-1/2 bg-night px-4 py-16 text-white sm:py-20">
        <div className="mx-auto max-w-6xl">
          <div className="grid items-end gap-6 md:grid-cols-[1.1fr_1fr]">
            <div>
              <span className="eyebrow !text-white/60">{t("trust_eyebrow")}</span>
              <h2 className="reveal mt-3 text-3xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
                <Words text={`${t("trust_pre")} ${t("trust_em")}`} />
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-white/65">{t("trust_sub")}</p>
          </div>
          <ol className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(
              [
                ["lock", "trust_1", "trust_1d"],
                ["pulse", "trust_2", "trust_2d"],
                ["trend", "trust_3", "trust_3d"],
                ["scale", "trust_4", "trust_4d"],
                ["hourglass", "trust_5", "trust_5d"],
                ["ban", "trust_6", "trust_6d"],
              ] as const
            ).map(([icon, title, desc], i) => (
              <li key={title} className="reveal rounded-[1.4rem] bg-white/[.04] p-6 ring-1 ring-white/10">
                <div className="flex items-center justify-between">
                  <Icon name={icon} className="h-5 w-5 text-white/80" />
                  <span className="font-mono text-xs text-white/40">0{i + 1}</span>
                </div>
                <h3 className="mt-5 font-semibold">{t(title)}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-white/60">{t(desc)}</p>
              </li>
            ))}
          </ol>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
            <Link href="/signup?role=brand" className="btn btn-white px-6 py-3">
              {t("launch_campaign")}
            </Link>
            <Link href="/help#clips" className="text-white/70 hover:text-white">
              {t("trust_more")} →
            </Link>
          </div>
        </div>
      </section>

      {/* ---------- LIVE CAMPAIGNS ---------- */}
      <section>
        <SectionHead
          title={t("live_campaigns")}
          sub={
            cSample && !DEMO_MODE ? (
              <span className="pill border-warn/40 bg-warn/10 text-warn">{t("lb_sample_badge")}</span>
            ) : (
              <>
                {stats.live} · {mmk(stats.earned, t("ks"))} {t("stat_paid").toLowerCase()} · {compact(stats.views)} {t("views")}
              </>
            )
          }
          href="/campaigns"
          linkLabel={t("view_all")}
        />
        {campaigns.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {campaigns.slice(0, 6).map((c) => (
              <CampaignCard key={c.id} c={c} t={t} />
            ))}
          </div>
        ) : (
          <Empty>{t("no_campaigns")}</Empty>
        )}
      </section>

      {/* ---------- TOP CLIPPERS ---------- */}
      {leaders.length > 0 && (
        <section>
          <SectionHead
            title={t("lb_eyebrow")}
            sub={
              <>
                {t("lb_month")}
                {lbSample && !DEMO_MODE && <span className="pill border-warn/40 bg-warn/10 text-warn">{t("lb_sample_badge")}</span>}
              </>
            }
            href="/leaderboard"
            linkLabel={t("lb_see_all")}
          />
          <ol className="card divide-y divide-line overflow-hidden">
            {leaders.map((l, i) => (
              <LeaderRow key={l.user_id} l={l} rank={i + 1} labels={lbLabels} unit={t("ks")} />
            ))}
          </ol>
          {lbSample && !DEMO_MODE && <p className="mt-3 text-xs text-muted">{t("lb_sample_note")}</p>}
        </section>
      )}

      {/* ---------- HOW IT WORKS ---------- */}
      <section id="how">
        <SectionHead title={t("how_it_works")} href="/how-it-works" linkLabel={t("view_all")} />
        <div className="grid gap-4 md:grid-cols-2">
        {(
          [
            [t("for_clippers"), ["c_step1", "c_step2", "c_step3", "c_step4"], "/signup?role=clipper", t("start_clipping")],
            [t("for_brands"), ["b_step1", "b_step2", "b_step3", "b_step4"], "/signup?role=brand", t("launch_campaign")],
          ] as const
        ).map(([title, steps, href, cta]) => (
          <div key={href} className="reveal lift card p-7">
            <h3 className="text-xl font-semibold tracking-tight">{title}</h3>
            <ol className="mt-5 space-y-3">
              {steps.map((k, n) => (
                <li key={k} className="flex gap-3 text-sm">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-panel-2 font-mono text-xs text-fg">
                    {n + 1}
                  </span>
                  <span>{t(k)}</span>
                </li>
              ))}
            </ol>
            <Link href={href} className="btn btn-primary mt-6">
              {cta}
            </Link>
          </div>
        ))}
        </div>
      </section>
    </div>
  );
}
