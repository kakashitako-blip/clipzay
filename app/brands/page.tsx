import type { Metadata } from "next";
import Link from "next/link";
import { getT, type Key, getLang } from "@/lib/i18n";
import { compact, FEE_PCT, grossFor, HOLD_DAYS, MIN_DEPOSIT, MIN_RATE, mmk, splitDeposit } from "@/lib/config";
import { Em, Words } from "../components/ui";
import { Icon } from "../components/icons";
import { CampaignLive } from "../components/brand-hero";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLang()) === "en" ? "For streamers & brands — ShalClip" : "Streamer နဲ့ Brand များအတွက် — ShalClip" };
}

export default async function Brands() {
  const { t } = await getT();
  const d = (s: string) => s.replace("{d}", String(HOLD_DAYS));

  // worked example from the real fee rule: the fee sits on top of the budget
  const dep = grossFor(500_000);
  const { pool, fee } = splitDeposit(dep);
  const rate = 1_000;
  const example = t("br_ex_line")
    .replace("{dep}", mmk(dep, t("ks")))
    .replace("{fee}", mmk(fee, t("ks")))
    .replace("{pool}", mmk(pool, t("ks")))
    .replace("{views}", compact((pool / rate) * 1000))
    .replace("{rate}", rate.toLocaleString("en-US"));

  // hero numbers: the same worked example, part-way through (rate 1,000 Ks per 1K → spent = views)
  const liveViews = 300_000;
  const liveSpent = (liveViews / 1000) * rate;
  const avatars = [1, 2, 3, 4, 5, 6].map((n) => `/sample-avatars/${n}.webp`);
  const W = "mx-auto max-w-[1600px] px-5 sm:px-8 lg:px-12";

  return (
    <div className="space-y-20 lg:space-y-28">
      {/* look A hero: words left, one campaign fanning into many clips right */}
      <section className="grain relative left-1/2 -mt-8 w-screen -translate-x-1/2 overflow-hidden bg-night text-white">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(55% 60% at 72% 0%, rgba(245,104,15,.40), transparent 70%), radial-gradient(40% 50% at 0% 100%, rgba(255,162,31,.14), transparent 70%)",
          }}
        />
        <div className={`relative grid items-center gap-10 py-16 sm:py-20 lg:grid-cols-[1.05fr_1fr] lg:gap-6 lg:py-24 ${W}`}>
          <div className="text-center lg:text-left">
            <span className="rise eyebrow !text-white/65">{t("pb_eyebrow")}</span>
            <h1 className="rise mt-6 text-[2.4rem] font-semibold leading-[1.12] tracking-[-0.02em] [--d:80ms] sm:text-6xl xl:text-[68px]">
              <Words text={t("br_pre")} />
              <br />
              <Em dark>{t("br_em")}</Em>
            </h1>
            <p className="rise mx-auto mt-6 max-w-xl text-[15px] leading-relaxed text-white/70 [--d:160ms] lg:mx-0 lg:text-base">{t("br_sub")}</p>
            <div className="rise mt-9 flex flex-wrap justify-center gap-3 [--d:240ms] lg:justify-start">
              <Link href="/signup?role=brand" className="btn btn-accent px-7 py-3.5">
                {t("launch_campaign")}
              </Link>
              <Link href="/how-it-works" className="btn border border-white/30 px-7 py-3.5 text-white hover:bg-white/10">
                {t("br_cta2")}
              </Link>
            </div>
          </div>
          <CampaignLive
            views={liveViews}
            clips={48}
            spent={liveSpent}
            pool={pool}
            labels={{ live: t("br_live"), views: t("br_d_views"), clips: t("br_d_clips"), spent: t("br_d_spent"), ks: t("ks") }}
          />
        </div>
      </section>

      {/* three promises, each with its own proof */}
      <section className="grid gap-4 md:grid-cols-3 lg:gap-5">
        <div className="reveal lift card flex flex-col p-7">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-panel-2 text-fg">
            <Icon name="banknote" className="h-5 w-5" />
          </span>
          <div className="mt-8 font-mono text-4xl font-semibold tracking-tight text-lime">
            {rate.toLocaleString("en-US")} <span className="text-lg">{t("ks")}</span>
          </div>
          <div className="mt-1 text-xs text-muted">{t("br_p3d")}</div>
          <h2 className="mt-6 text-lg font-semibold tracking-tight">{t("br_v1")}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">{t("br_v1d")}</p>
        </div>
        <div className="reveal lift card flex flex-col p-7">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-panel-2 text-fg">
            <Icon name="film" className="h-5 w-5" />
          </span>
          <div className="mt-8 flex items-center">
            {avatars.map((src, i) => (
              <img key={src} src={src} alt="" className={`h-11 w-11 rounded-full object-cover ring-2 ring-panel ${i ? "-ml-3" : ""}`} />
            ))}
            <span className="-ml-3 flex h-11 min-w-11 items-center justify-center rounded-full bg-panel-2 px-2 font-mono text-xs font-semibold text-fg ring-2 ring-panel">+42</span>
          </div>
          <div className="mt-2 text-xs text-muted">48 {t("br_creators")}</div>
          <h2 className="mt-6 text-lg font-semibold tracking-tight">{t("br_v2")}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">{t("br_v2d")}</p>
        </div>
        <div className="reveal lift card flex flex-col p-7">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-panel-2 text-fg">
            <Icon name="shieldCheck" className="h-5 w-5" />
          </span>
          <div className="mt-8 flex h-11 items-center gap-1.5">
            {Array.from({ length: HOLD_DAYS }, (_, i) => (
              <span key={i} className={`h-8 flex-1 rounded-lg ${i < HOLD_DAYS - 1 ? "bg-panel-2" : "bg-ok/25 ring-1 ring-ok/50"}`} />
            ))}
          </div>
          <div className="mt-2 text-xs text-muted">{d(t("br_hold"))}</div>
          <h2 className="mt-6 text-lg font-semibold tracking-tight">{t("br_v3")}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">{d(t("br_v3d"))}</p>
        </div>
      </section>

      {/* four steps on one line */}
      <section>
        <h2 className="reveal text-3xl font-semibold tracking-tight lg:text-4xl">{t("br_steps")}</h2>
        <ol className="relative mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          <span aria-hidden className="absolute left-5 right-5 top-5 hidden h-px bg-line lg:block" />
          {(["b_step1", "b_step2", "b_step3", "b_step4"] as Key[]).map((k, i) => (
            <li key={k} className="reveal relative flex flex-col gap-5">
              <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-panel-2 font-mono text-sm font-semibold text-fg ring-4 ring-page">{i + 1}</span>
              <p className="max-w-xs text-[15px] leading-relaxed">{t(k)}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* pricing: numbers come from config, so they always match what the app charges */}
      <section className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:items-center lg:gap-16">
        <div>
          <span className="eyebrow">{t("br_price")}</span>
          <h2 className="reveal mt-4 text-3xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
            {FEE_PCT}% {t("br_p1")}
          </h2>
          {/* where a deposit goes */}
          <div className="mt-8">
            <div className="flex items-baseline justify-between text-sm">
              <span className="text-muted">{t("br_dep")}</span>
              <span className="font-mono font-semibold">{mmk(dep, t("ks"))}</span>
            </div>
            <div className="mt-3 flex h-3 gap-1">
              <span className="rounded-full bg-muted/50" style={{ width: `${(fee / dep) * 100}%` }} />
              <span className="flex-1 rounded-full bg-[linear-gradient(90deg_in_oklch,#FFA21F,#EF4A0D)]" />
            </div>
            <div className="mt-3 grid grid-cols-[auto_1fr_auto] items-start gap-4 text-sm">
              <div>
                <div className="font-mono font-semibold">{mmk(fee, t("ks"))}</div>
                <div className="text-xs text-muted">{t("br_p1")}</div>
              </div>
              <div className="text-center">
                <div className="font-mono font-semibold text-lime">{mmk(pool, t("ks"))}</div>
                <div className="text-xs text-muted">{t("br_pool")}</div>
              </div>
              <div className="text-right">
                <div className="font-mono font-semibold">~{compact((pool / rate) * 1000)}</div>
                <div className="text-xs text-muted">{t("br_reach")}</div>
              </div>
            </div>
            <p className="mt-5 max-w-md text-xs leading-relaxed text-muted">{example}</p>
          </div>
        </div>
        <div className="card grid grid-cols-2 divide-x divide-y divide-line overflow-hidden">
          {(
            [
              [`${FEE_PCT}%`, t("br_p1"), t("br_p1d")],
              [mmk(MIN_DEPOSIT, t("ks")), t("br_p2"), ""],
              [`${MIN_RATE} ${t("ks")}`, t("br_p3"), t("br_p3d")],
              [t("br_p4v"), t("br_p4"), ""],
            ] as [string, string, string][]
          ).map(([big, label, sub], i) => (
            <div key={label} className={`p-5 sm:p-7 lg:p-9 ${i < 2 ? "!border-t-0" : ""}`}>
              <div className="whitespace-nowrap font-mono text-2xl font-semibold tracking-tight text-lime sm:text-3xl lg:text-4xl">{big}</div>
              <div className="mt-2 text-sm font-medium">{label}</div>
              {sub && <div className="text-xs text-muted">{sub}</div>}
            </div>
          ))}
        </div>
      </section>

      <section className="grain relative overflow-hidden rounded-[1.8rem] bg-night px-8 py-14 text-white sm:px-12 lg:py-16">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{ background: "radial-gradient(60% 90% at 100% 0%, rgba(245,104,15,.38), transparent 70%)" }}
        />
        <div className="relative flex flex-wrap items-center justify-between gap-8">
          <div>
            <h2 className="reveal text-3xl font-semibold tracking-tight sm:text-4xl">{t("hw_cta")}</h2>
            <p className="mt-2 text-sm text-white/60">{t("pb_1")} · {t("pb_1d")}</p>
          </div>
          <Link href="/signup?role=brand" className="btn btn-white px-7 py-3.5">
            {t("launch_campaign")}
          </Link>
        </div>
      </section>
    </div>
  );
}
