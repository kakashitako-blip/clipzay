import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Campaign, Clip } from "@/lib/db";
import { getT } from "@/lib/i18n";
import { compact, DEMO_MODE, HOLD_DAYS, mmk, PAYOUT_DAY, PLATFORM_LABEL, type Platform } from "@/lib/config";
import { DAY_MY } from "@/lib/faq";
import { SAMPLE_CAMPAIGNS } from "@/lib/campaign-sample";
import { SAMPLE_LEADERS } from "@/lib/leaderboard-sample";
import { Budget, Stat, Status } from "../../components/ui";
import { ClipReviewList } from "../../components/review";
import { SwapFade } from "../../components/client";
import { Icon, IconLabel, RankBadge } from "../../components/icons";

/**
 * Internal pre-launch preview of the clipper and brand dashboards, filled with example data.
 * Exists only while DEMO_MODE=1 (404 otherwise); every control is disabled. Delete before launch (docs/LAUNCH.md).
 */
export const metadata: Metadata = { title: "Dashboard — ShalClip", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const ago = (h: number) => new Date(Date.now() - h * 36e5).toISOString().slice(0, 19).replace("T", " ");

function clip(p: Partial<Clip> & Pick<Clip, "id" | "campaign_id" | "views" | "earned" | "status">): Clip {
  return {
    clipper_id: 0,
    social_account_id: 0,
    base_views: 0,
    url: `https://www.tiktok.com/@${p.handle ?? "thihaedits_sc"}/video/77${String(1_000_000_000 + p.id * 7_919_123).slice(0, 15)}`,
    platform: "tiktok",
    reject_reason: null,
    created_at: ago(30),
    last_checked_at: ago(1),
    likes: Math.round(p.views * 0.06),
    comments: Math.round(p.views * 0.004),
    shares: Math.round(p.views * 0.003),
    risk: 8,
    flags: "",
    frozen: 0,
    cleared_views: p.views,
    saves: Math.round(p.views * 0.005),
    followers: 4200,
    posted_at: ago(32),
    peak_views: p.views,
    proof_status: null,
    proof_request: null,
    proof_requested_at: null,
    proof_files: null,
    proof_note: null,
    appeal_status: null,
    appeal_text: null,
    appeal_at: null,
    appeal_note: null,
    appeal_decided_at: null,
    campaign_title: SAMPLE_CAMPAIGNS.find((c) => c.id === p.campaign_id)?.title,
    ...p,
  };
}

export default async function DemoDashboard({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  if (!DEMO_MODE) notFound();
  const { v } = await searchParams;
  const view = v === "brand" ? "brand" : "clipper";
  const { t, lang } = await getT();
  const chip = (on: boolean) =>
    `relative isolate rounded-full px-4 py-1.5 text-sm transition-colors ${on ? "border border-transparent text-page" : "border border-line text-muted hover:text-fg"}`;
  const pill = (on: boolean) =>
    on ? <span aria-hidden className="absolute -inset-px -z-10 rounded-full bg-fg" style={{ viewTransitionName: "demo-pill" }} /> : null;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <Link href="/demo/dashboard" className={chip(view === "clipper")}>
            {pill(view === "clipper")}<Icon name="scissors" className="h-3.5 w-3.5" /> Clipper
          </Link>
          <Link href="/demo/dashboard?v=brand" className={chip(view === "brand")}>
            {pill(view === "brand")}<Icon name="megaphone" className="h-3.5 w-3.5" /> Brand
          </Link>
        </div>
      </div>
      {/* every form control in the preview is inert */}
      <fieldset disabled className="demo-inert min-w-0 space-y-8">
        <SwapFade k={view}>
          <div className="space-y-8">{view === "clipper" ? <ClipperDemo t={t} lang={lang} /> : <BrandDemo t={t} lang={lang} />}</div>
        </SwapFade>
      </fieldset>
    </div>
  );
}

type T = Awaited<ReturnType<typeof getT>>["t"];

function ClipperDemo({ t, lang }: { t: T; lang: "my" | "en" }) {
  const me = SAMPLE_LEADERS[0];
  const clips: Clip[] = [
    clip({ id: 1, campaign_id: -2, views: 61_300, earned: 61_300, status: "approved", created_at: ago(20) }),
    clip({ id: 2, campaign_id: -1, views: 64_800, earned: 51_840, status: "approved", created_at: ago(44) }),
    clip({ id: 3, campaign_id: -1, views: 48_200, earned: 38_560, status: "approved", created_at: ago(70) }),
    clip({ id: 4, campaign_id: -3, views: 35_900, earned: 21_540, status: "approved", created_at: ago(96) }),
    clip({ id: 5, campaign_id: -5, views: 2_200, earned: 0, status: "pending", created_at: ago(3) }),
    clip({
      id: 6,
      campaign_id: -6,
      views: 4_100,
      earned: 0,
      status: "rejected",
      reject_reason: lang === "my" ? "Subtitle မြန်မာလို မပါပါ" : "Missing Burmese subtitles",
      appeal_status: "open",
    }),
  ];
  const earned = clips.reduce((a, k) => a + k.earned, 0);
  const views = clips.filter((k) => k.status === "approved").reduce((a, k) => a + k.views, 0);
  const held = 43_800;
  const day = lang === "my" ? (DAY_MY[PAYOUT_DAY] ?? PAYOUT_DAY) : PAYOUT_DAY;

  return (
    <>
      <div className="flex flex-wrap items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={me.avatar_url ?? ""} alt="" className="h-14 w-14 rounded-full object-cover ring-4 ring-panel-2" />
        <div>
          <div className="text-xl font-semibold tracking-tight">{me.display_name}</div>
          <div className="mt-1 flex items-center gap-2 text-xs text-muted">
            <span className="pill border-ok/35 py-0 text-[11px] text-ok"><IconLabel name="check" className="gap-1">{t("lb_trusted")}</IconLabel></span>
            <RankBadge rank={1} className="h-5 w-5 text-[11px]" /> {t("lb_month")}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label={t("balance")} value={mmk(earned - held, t("ks"))} />
        <Stat label={t("on_hold")} value={mmk(held, t("ks"))} />
        <Stat label={t("views")} value={compact(views)} />
        <Stat label={t("earned")} value={mmk(earned, t("ks"))} />
      </div>

      <div className="grain relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-[1.4rem] bg-night p-5 text-white">
        <div>
          <div className="text-xs text-white/55">
            {t("wallet")} · {day}
          </div>
          <div className="mt-1 font-mono text-2xl">{mmk(earned - held, t("ks"))}</div>
          <div className="text-xs text-white/55">
            KBZPay · 09•••••4821 · {HOLD_DAYS}-day hold: {mmk(held, t("ks"))}
          </div>
        </div>
        <span className="btn btn-white px-6">
          {t("wallet")}
        </span>
      </div>

      <section className="card p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-bold">{t("clips")}</h2>
          <span className="text-sm text-lime">{t("campaigns")} →</span>
        </div>
        <div className="overflow-x-auto">
          <table className="tbl">
            <thead>
              <tr>
                <th>Clip</th>
                <th>{t("status")}</th>
                <th className="text-right">{t("views")}</th>
                <th className="text-right">{t("earned")}</th>
              </tr>
            </thead>
            <tbody>
              {clips.map((k) => (
                <tr key={k.id}>
                  <td className="max-w-72">
                    <span className="break-all text-lime">
                      tiktok.com/video/
                      {7712000 + k.id * 7919}…
                    </span>
                    <div className="text-xs text-muted">
                      {k.campaign_title} · {PLATFORM_LABEL[k.platform as Platform]}
                    </div>
                    {k.reject_reason && <div className="text-xs text-rose">{k.reject_reason}</div>}
                    {k.appeal_status === "open" && <div className="mt-1 text-xs text-wait"><IconLabel name="hourglass">{t("appeal_open")}</IconLabel></div>}
                  </td>
                  <td>
                    <Status s={k.status} t={t} />
                  </td>
                  <td className="text-right font-mono">{k.views.toLocaleString()}</td>
                  <td className="text-right font-mono text-lime">{mmk(k.earned, t("ks"))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted">{t("sticky_views_note")}</p>
      </section>
    </>
  );
}

function BrandDemo({ t, lang }: { t: T; lang: "my" | "en" }) {
  const live = SAMPLE_CAMPAIGNS[0];
  const past: Campaign = {
    ...live,
    id: -101,
    title: lang === "my" ? "သင်္ကြန် ၂၀၂၆ — ရေပက် moment များ" : "Thingyan 2026 — water festival moments",
    status: "ended",
    spent: Math.round(live.pool * 0.97),
    ends_at: ago(24 * 60),
  };
  const campaigns = [live, past];
  const pending: Clip[] = [
    clip({ id: 11, campaign_id: -1, views: 12_400, earned: 0, status: "pending", handle: "thihaedits_sc", clipper_name: SAMPLE_LEADERS[0].display_name }),
    clip({ id: 12, campaign_id: -1, views: 3_900, earned: 0, status: "pending", handle: "hninwai_sc", clipper_name: SAMPLE_LEADERS[3].display_name, risk: 22 }),
    clip({ id: 13, campaign_id: -1, views: 860, earned: 0, status: "pending", handle: "minkhant_sc", clipper_name: SAMPLE_LEADERS[9].display_name }),
  ];
  const spent = campaigns.reduce((a, c) => a + c.spent, 0);
  const delivered = campaigns.reduce((a, c) => a + Math.round((c.spent / c.rate_per_1k) * 1000), 0);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs text-muted">{live.brand_name}</div>
          <h1 className="text-3xl font-semibold tracking-tight">{t("my_campaigns")}</h1>
        </div>
        <span className="btn btn-accent">
          + {t("new_campaign")}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label={t("spent")} value={mmk(spent, t("ks"))} />
        <Stat label={t("views")} value={compact(delivered)} />
        <Stat label={t("clips")} value="148" />
        <Stat label={`${t("ks")} ${t("per_1k")}`} value={live.rate_per_1k.toLocaleString()} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {campaigns.map((c) => (
          <Link key={c.id} href={c.id === live.id ? `/campaigns/${c.id}` : "#"} className="card space-y-3 p-5 hover:border-lime/50">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-bold">{c.title}</h3>
              <Status s={c.status} t={t} />
            </div>
            <Budget c={c} t={t} />
            <div className="text-xs text-muted">
              {t("spent")}: <span className="font-mono text-fg">{mmk(c.spent, t("ks"))}</span> / {mmk(c.pool, t("ks"))}
            </div>
          </Link>
        ))}
      </div>

      <section className="card p-5">
        <h2 className="mb-2 font-bold">
          {t("review_clips")} <span className="text-muted">({pending.length})</span>
        </h2>
        <ClipReviewList clips={pending} t={t} lang={lang} showCampaign />
      </section>
    </>
  );
}
