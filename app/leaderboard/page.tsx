import type { Metadata } from "next";
import Link from "next/link";
import { leaderboard, type LeaderPeriod } from "@/lib/db";
import { currentUser } from "@/lib/session";
import { getT, getLang } from "@/lib/i18n";
import { compact, DEMO_MODE } from "@/lib/config";
import { Avatar, LeaderRow, StatusChip, type StatusLabels } from "../components/leaderboard";
import { SAMPLE_LEADERS } from "@/lib/leaderboard-sample";
import { CountUp } from "../components/countup";
import { SwapFade } from "../components/client";
import { RankBadge } from "../components/icons";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLang()) === "en" ? "Leaderboard — ShalClip" : "Leaderboard — ShalClip" };
}

const PERIODS: LeaderPeriod[] = ["week", "month", "all"];
const PODIUM_STYLE = [
  "order-2 -mt-4 sm:-mt-6 bg-gradient-to-b from-amber-300/25 to-white/5 ring-amber-300/50",
  "order-1 bg-gradient-to-b from-slate-200/20 to-white/5 ring-slate-200/40",
  "order-3 bg-gradient-to-b from-orange-400/20 to-white/5 ring-orange-400/40",
];

export default async function Leaderboard({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const { p } = await searchParams;
  const period: LeaderPeriod = PERIODS.includes(p as LeaderPeriod) ? (p as LeaderPeriod) : "month";
  const { t } = await getT();
  const user = await currentUser();
  const all = leaderboard(period, 500);
  const top = all.slice(0, 50);
  const myIndex = user ? all.findIndex((l) => l.user_id === user.id) : -1;
  const label = { week: t("lb_week"), month: t("lb_month"), all: t("lb_all") };
  // Before launch the board is empty: show a clearly labelled example so people see what they're competing for.
  const sample = top.length === 0;
  const rows = sample ? SAMPLE_LEADERS : top;
  const labels: StatusLabels = {
    trusted: t("lb_trusted"),
    fresh: t("lb_new"),
    trustedHint: t("lb_trusted_hint"),
    freshHint: t("lb_new_hint"),
  };

  return (
    <div className="space-y-6">
      <section className="grain relative left-1/2 -mt-8 w-screen -translate-x-1/2 bg-night px-4 pb-14 pt-12 text-white sm:px-8 lg:px-12 lg:pb-20">
        <div className="mx-auto max-w-[1600px] text-center">
          <span className="eyebrow !text-white/60">{t("lb_eyebrow")}</span>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">{t("lb_title")}</h1>
          <p className="mx-auto mt-3 max-w-xl text-sm text-white/60">{t("lb_sub")}</p>

          <div className="mt-6 inline-flex rounded-full bg-white/10 p-1 text-sm">
            {PERIODS.map((x) => (
              <Link
                key={x}
                href={`/leaderboard?p=${x}`}
                className={`relative isolate rounded-full px-4 py-1.5 transition-colors duration-150 ${x === period ? "text-[#0d1630]" : "text-white/70 hover:text-white"}`}
              >
                {x === period && (
                  <span aria-hidden className="absolute inset-0 -z-10 rounded-full bg-white" style={{ viewTransitionName: "lb-pill" }} />
                )}
                {label[x]}
              </Link>
            ))}
          </div>

          {sample && !DEMO_MODE && (
            <div className="mt-8">
              <span className="pill border-amber-300/50 bg-amber-300/10 text-amber-200">{t("lb_sample_badge")}</span>
            </div>
          )}
          {rows.length > 0 && (
            <SwapFade k={`podium-${period}`}>
            <div className={`${sample ? "mt-6" : "mt-10"} mx-auto grid max-w-6xl grid-cols-3 items-end gap-2 sm:gap-4 lg:gap-6`}>
              {rows.slice(0, 3).map((l, i) => (
                <div key={l.user_id} className={`min-w-0 rounded-[1.2rem] p-3 ring-1 sm:rounded-[1.4rem] sm:p-5 lg:p-8 ${PODIUM_STYLE[i]}`}>
                  <RankBadge rank={i + 1} dark className="h-8 w-8 text-sm sm:h-9 sm:w-9 sm:text-base" />
                  <div className="mt-3 flex justify-center">
                    <Avatar l={l} size={i === 0 ? "h-14 w-14 text-xl sm:h-20 sm:w-20 sm:text-2xl lg:h-28 lg:w-28 lg:text-4xl" : "h-12 w-12 text-lg sm:h-16 sm:w-16 sm:text-xl lg:h-24 lg:w-24 lg:text-3xl"} />
                  </div>
                  <div className="mt-3 truncate text-sm font-semibold sm:text-base lg:mt-4 lg:text-xl">
                    {l.display_name}
                    {user?.id === l.user_id && <span className="ml-1 text-xs text-lime">({t("lb_you")})</span>}
                  </div>
                  {l.handle && <div className="truncate text-[12px] text-white/50 sm:text-xs">@{l.handle}</div>}
                  <div className="mt-2 flex justify-center">
                    <StatusChip trusted={l.trusted} labels={labels} dark />
                  </div>
                  <div className="mt-2 font-mono text-sm font-semibold [overflow-wrap:anywhere] sm:mt-3 sm:text-xl lg:text-3xl"><CountUp value={l.earned} suffix={` ${t("ks")}`} /></div>
                  <div className="mt-1 text-[11px] text-white/50 sm:text-xs lg:text-sm">
                    {compact(l.views)} {t("lb_views").toLowerCase()} · {l.clips} {t("lb_clips").toLowerCase()}
                  </div>
                </div>
              ))}
            </div>
            </SwapFade>
          )}
        </div>
      </section>

      <div className={`grid items-start gap-6 ${user?.role === "clipper" || (sample && !DEMO_MODE) ? "lg:grid-cols-[minmax(0,1fr)_380px]" : ""}`}>
        <div className="min-w-0 space-y-4">
          {rows.length > 3 && (
            <SwapFade k={`list-${period}`}>
            <div className={`card overflow-hidden ${sample ? "border-dashed" : ""}`}>
              <div className="flex items-center gap-3 border-b border-line px-4 py-2 text-xs text-muted">
                <span className="w-7 text-center">{t("lb_rank")}</span>
                <span className="flex-1 pl-12">{t("lb_clipper")}</span>
                <span className="hidden w-14 text-right sm:block">{t("lb_clips")}</span>
                <span className="w-12 text-right sm:w-16">{t("lb_views")}</span>
                <span className="w-20 text-right sm:w-24">{t("lb_earned")}</span>
              </div>
              <ol className="divide-y divide-line">
                {rows.slice(3).map((l, i) => (
                  <LeaderRow key={l.user_id} l={l} rank={i + 4} you={user?.id === l.user_id} youLabel={t("lb_you")} labels={labels} unit={t("ks")} />
                ))}
              </ol>
            </div>
            </SwapFade>
          )}
        </div>
        <aside className="order-first space-y-4 empty:hidden lg:sticky lg:top-24 lg:order-none">
        {user?.role === "clipper" && (
          <div className="card overflow-hidden">
            <div className="border-b border-line px-4 py-2 text-xs font-medium text-muted">{t("lb_your_rank")}</div>
            {myIndex >= 0 ? (
              <ul>
                <LeaderRow l={all[myIndex]} rank={myIndex + 1} you youLabel={t("lb_you")} unit={t("ks")} />
              </ul>
            ) : (
              <p className="px-4 py-3 text-sm text-muted">
                {t("lb_not_ranked")}{" "}
                <Link href="/campaigns" className="font-medium text-lime hover:underline">
                  {t("lb_join")} →
                </Link>
              </p>
            )}
          </div>
        )}

        {sample && !DEMO_MODE && (
          <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
            <p className="min-w-0 flex-1 basis-64 text-sm text-muted">
              <span className="font-semibold text-fg">{t("lb_sample_badge")}.</span> {t("lb_sample_note")}
            </p>
            <Link href="/campaigns" className="btn btn-primary">
              {t("lb_join")}
            </Link>
          </div>
        )}
        </aside>
      </div>
    </div>
  );
}
