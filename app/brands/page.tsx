import type { Metadata } from "next";
import Link from "next/link";
import { getT, type Key, getLang } from "@/lib/i18n";
import { compact, FEE_PCT, HOLD_DAYS, MIN_DEPOSIT, MIN_RATE, mmk } from "@/lib/config";
import { Em, Words } from "../components/ui";
import { Icon, type IconName } from "../components/icons";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLang()) === "en" ? "For streamers & brands — ShalClip" : "Streamer နဲ့ Brand များအတွက် — ShalClip" };
}

export default async function Brands() {
  const { t } = await getT();
  const d = (s: string) => s.replace("{d}", String(HOLD_DAYS));

  // worked example from the real fee rule
  const dep = 500_000;
  const fee = Math.round((dep * FEE_PCT) / 100);
  const pool = dep - fee;
  const rate = 1_000;
  const example = t("br_ex_line")
    .replace("{dep}", mmk(dep, t("ks")))
    .replace("{fee}", mmk(fee, t("ks")))
    .replace("{pool}", mmk(pool, t("ks")))
    .replace("{views}", compact((pool / rate) * 1000))
    .replace("{rate}", rate.toLocaleString("en-US"));

  return (
    <div className="space-y-20">
      {/* look A hero */}
      <section className="grain relative left-1/2 -mt-8 w-screen -translate-x-1/2 overflow-hidden bg-night px-4 text-white">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(70% 60% at 50% 0%, rgba(47,98,255,.45), transparent 70%), radial-gradient(40% 50% at 90% 100%, rgba(123,92,255,.25), transparent 70%)",
          }}
        />
        <div className="relative mx-auto max-w-4xl py-20 text-center sm:py-28">
          <span className="rise eyebrow bg-white/10 text-white/65">{t("pb_eyebrow")}</span>
          <h1 className="rise mt-6 text-[2.2rem] font-semibold leading-[1.1] tracking-tight [--d:80ms] sm:text-6xl">
            <Words text={t("br_pre")} />
            <br />
            <Em dark>{t("br_em")}</Em>
          </h1>
          <p className="rise mx-auto mt-6 max-w-xl text-[15px] leading-relaxed text-white/70 [--d:160ms]">{t("br_sub")}</p>
          <div className="rise mt-9 flex flex-wrap justify-center gap-3 [--d:240ms]">
            <Link href="/signup?role=brand" className="btn btn-accent px-7 py-3.5">
              {t("launch_campaign")}
            </Link>
            <Link href="/how-it-works" className="btn border border-white/30 px-7 py-3.5 text-white hover:bg-white/10">
              {t("br_cta2")}
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {(
          [
            ["br_v1", "br_v1d", "banknote"],
            ["br_v2", "br_v2d", "film"],
            ["br_v3", "br_v3d", "shieldCheck"],
          ] as [Key, Key, IconName][]
        ).map(([h, p, icon]) => (
          <div key={h} className="reveal lift card flex flex-col gap-3 p-6">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-lime/10 text-lime">
              <Icon name={icon} className="h-5 w-5" />
            </span>
            <h2 className="text-lg font-semibold tracking-tight">{t(h)}</h2>
            <p className="text-sm leading-relaxed text-muted">{d(t(p))}</p>
          </div>
        ))}
      </section>

      <section>
        <h2 className="reveal text-2xl font-semibold tracking-tight">{t("br_steps")}</h2>
        <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(["b_step1", "b_step2", "b_step3", "b_step4"] as Key[]).map((k, i) => (
            <li key={k} className="reveal lift card flex flex-col gap-4 p-5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-lime/10 font-mono text-sm font-medium text-lime">{i + 1}</span>
              <p className="text-sm leading-relaxed">{t(k)}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* pricing: numbers come from config, so they always match what the app charges */}
      <section className="grid gap-6 lg:grid-cols-[1fr_1.1fr] lg:items-center">
        <div>
          <span className="eyebrow">{t("br_price")}</span>
          <h2 className="reveal mt-4 text-3xl font-semibold leading-[1.1] tracking-tight sm:text-4xl">
            {FEE_PCT}% <Em>{t("br_p1")}</Em>
          </h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
            <span className="font-medium text-fg">{t("br_ex")}:</span> {example}
          </p>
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
            <div key={label} className={`p-6 ${i === 1 ? "!border-t-0" : ""} ${i === 0 ? "!border-t-0" : ""}`}>
              <div className="font-mono text-2xl font-medium tracking-tight text-lime">{big}</div>
              <div className="mt-1.5 text-sm font-medium">{label}</div>
              {sub && <div className="text-xs text-muted">{sub}</div>}
            </div>
          ))}
        </div>
      </section>

      <section className="grain relative overflow-hidden rounded-[1.8rem] bg-night px-8 py-12 text-white sm:px-12">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{ background: "radial-gradient(60% 80% at 100% 0%, rgba(47,98,255,.4), transparent 70%)" }}
        />
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div>
            <h2 className="reveal text-2xl font-semibold tracking-tight sm:text-3xl">{t("hw_cta")}</h2>
            <p className="mt-1 text-sm text-white/60">{t("pb_1")} · {t("pb_1d")}</p>
          </div>
          <Link href="/signup?role=brand" className="btn btn-white px-7 py-3.5">
            {t("launch_campaign")} →
          </Link>
        </div>
      </section>
    </div>
  );
}
