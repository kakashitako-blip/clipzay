import Link from "next/link";
import { expireCampaigns, listActiveCampaigns } from "@/lib/db";
import { getT } from "@/lib/i18n";
import { Words } from "./components/ui";
import { HeroKinds, ScrollWords, ProcessList, type HeroBadge } from "./components/landing";
import { CoverHero } from "./components/client";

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
    <div className="cover-scope space-y-24 pb-8">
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
          <HeroKinds
            heading={t("hero_kinds")}
            labels={lang === "my"
              ? { views: "views", earned: "ရရှိငွေ", paid: "ပေးပြီး", link: "TikTok link", sent: "Link ပို့ပြီး", note: "ကိန်းဂဏန်းများသည် ဥပမာသာ ဖြစ်ပါတယ်။" }
              : { views: "views", earned: "Earned", paid: "Paid", link: "TikTok link", sent: "Link sent", note: "Numbers are examples." }}
            items={[
              { label: kinds[0], clips: clipsOf("podcast", lang) },
              { label: kinds[1], clips: clipsOf("trailer", lang) },
              { label: kinds[2], clips: clipsOf("reality", lang) },
              { label: kinds[3], clips: clipsOf("stream", lang) },
              { label: "Vlog", clips: clipsOf("vlog", lang) },
            ]}
          />
        </div>
      </CoverHero>

      {/* ---------- 2 · THE PROCESS: a giant title, then six rows, each with a clip that plays itself (Monolog-style list) ---------- */}
      <section id="how" className="sheet grain relative z-10 left-1/2 !mt-0 w-screen -translate-x-1/2 overflow-hidden border-t border-white/10 bg-night pb-20 pt-16 text-white shadow-[0_-40px_80px_-30px_rgba(0,0,0,.85)] sm:pb-28 sm:pt-24">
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

/** Four AI-made demo clips per kind (OpenArt Vivix W1, 3:4, 2026-12-08), in public/hero-clips. */
// Two caption phrases per hero clip, the way a clipper would caption it. [word] = the one key word, set in an orange box.
// The people and numbers are fictional (AI footage).
const heroCaps: Record<string, { my: string[][]; en: string[][] }> = {
  podcast: {
    my: [["ငါတို့ [ပထမဆုံး] လ", "ဝင်ငွေ သုည ပဲ"], ["ဒါကို [ဘယ်သူမှ] မပြောပြဘူး", "မသုံးခင် အရင်စု"], ["အလုပ်ထွက်ဖို့ [ကြောက်] ခဲ့တယ်", "ဒါပေမဲ့ ထွက်ခဲ့တယ်"], ["Episode [၁၀၀] ရောက်ပြီ", "နားထောင်ပေးလို့ ကျေးဇူး"]],
    en: [["Our [first] month", "we made zero"], ["[Nobody] tells you this", "save before you spend"], ["I was [scared] to quit", "I quit anyway"], ["Episode [100]", "thanks for listening"]],
  },
  trailer: {
    my: [["သူ [ပြန်လာ] ပြီ", "ဒီတစ်ခါ မလွတ်ဘူး"], ["သူမ [အမှန်တရား] ကို သိသွားပြီ", "မကြာမီ ရုံတင်မယ်"], ["[တစ်ညတည်း] မှာ", "အရာအားလုံး ပြောင်းသွားတယ်"], ["သူ့ကို [မယုံ] နဲ့", "မကြာမီ ရုံတင်မယ်"]],
    en: [["He's [back]", "no escape this time"], ["She knows the [truth]", "coming soon"], ["[One night]", "changed everything"], ["Don't [trust] him", "coming soon"]],
  },
  reality: {
    my: [["[ဗိုလ်စွဲသူ] က...", "အခု ကြေညာမယ်"], ["[၁၀ မိနစ်] ပဲ ကျန်တော့တယ်", "အမှတ်ပြည့် ရမလား"], ["ဒိုင်တွေ [ထရပ်] သွားတယ်", "အမှတ် ၁၀ ပြည့်"], ["[ညီအစ်မ] ပြန်ဆုံပြီ", "၁၀ နှစ်ကြာမှ"]],
    en: [["And the [winner] is...", "announced now"], ["[10 minutes] left", "a perfect score?"], ["Judges [stood] up", "a perfect 10"], ["[Sisters] reunited", "after 10 years"]],
  },
  stream: {
    my: [["[Clutch] 1v4", "ဒါကို ကြည့်"], ["[နောက်ဆုံး] zone", "သွေး ၁ ချက်ပဲ ကျန်"], ["ဆိုင်တစ်ဆိုင်လုံး [အော်] သွားတယ်", "Final round နိုင်ပြီ"], ["Followers [10K] ပြည့်ပြီ", "ညတိုင်း ၈ နာရီ live"]],
    en: [["[Clutch] 1v4", "watch this"], ["[Final] zone", "one HP left"], ["The whole cafe [screamed]", "final round won"], ["[10K] followers", "live every night at 8"]],
  },
  vlog: {
    my: [["[ပုဂံ] မနက် ၆ နာရီ", "ဒါ တကယ် ရှိတာ"], ["[၁,၅၀၀] ကျပ် မုန့်ဟင်းခါး", "ရန်ကုန်မှာ အကောင်းဆုံး"], ["ဈေးထဲ [လျှော့ဈေး] ရှာမယ်", "ပထမဆုံး ဆိုင်က..."], ["[အင်းလေး] ကန်", "ဖုန်းပိတ်ပြီး ဒါပဲ ကြည့်"]],
    en: [["[Bagan], 6 a.m.", "this is real"], ["[1,500] kyat mohinga", "best in Yangon"], ["Hunting [bargains]", "first stop..."], ["[Inle] Lake", "phone off, just this"]],
  },
};

// One glass card per clip; each tab mixes all four kinds in different corners. Numbers and handles are examples.
const heroBadges: Record<string, HeroBadge[]> = {
  podcast: [{ type: "views", pos: "tl", n: 48200 }, { type: "cap", pos: "b" }, { type: "earn", pos: "br", ks: "18,600" }, { type: "link", pos: "bl", url: "tiktok.com/@may.clips/video/7451" }],
  trailer: [{ type: "cap", pos: "b" }, { type: "views", pos: "tr", n: 1240000 }, { type: "link", pos: "bl", url: "tiktok.com/@zaw.edits/video/7448" }, { type: "earn", pos: "tl", ks: "96,000" }],
  reality: [{ type: "earn", pos: "tr", ks: "42,500" }, { type: "link", pos: "bl", url: "tiktok.com/@thiri.cuts/video/7460" }, { type: "cap", pos: "b" }, { type: "views", pos: "tl", n: 312000 }],
  stream: [{ type: "views", pos: "tr", n: 86100 }, { type: "cap", pos: "b" }, { type: "link", pos: "bl", url: "tiktok.com/@clutch.mm/video/7439" }, { type: "earn", pos: "br", ks: "24,800" }],
  vlog: [{ type: "cap", pos: "b" }, { type: "earn", pos: "br", ks: "31,200" }, { type: "views", pos: "tl", n: 157000 }, { type: "link", pos: "bl", url: "tiktok.com/@yangon.walks/video/7457" }],
};

function clipsOf(kind: string, lang: string) {
  const caps = heroCaps[kind][lang === "my" ? "my" : "en"];
  return [1, 2, 3, 4].map((n) => ({ video: `/hero-clips/${kind}-${n}.mp4`, poster: `/hero-clips/${kind}-${n}.jpg`, caps: caps[n - 1], badge: heroBadges[kind][n - 1] }));
}
