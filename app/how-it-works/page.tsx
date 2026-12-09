import type { Metadata } from "next";
import Link from "next/link";
import { getT, type Key, getLang } from "@/lib/i18n";
import { HOLD_DAYS, MIN_WITHDRAW, mmk, PAYOUT_DAY } from "@/lib/config";
import { DAY_MY } from "@/lib/faq";
import { Em, Words } from "../components/ui";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLang()) === "en" ? "How it works — ShalClip" : "အလုပ်လုပ်ပုံ — ShalClip" };
}

/** Full-bleed dark band (look A). */
function Band({ children }: { children: React.ReactNode }) {
  return <section className="grain relative left-1/2 w-screen -translate-x-1/2 bg-night px-5 py-16 text-white sm:px-8 sm:py-20 lg:px-12">{children}</section>;
}

function Steps({ title, keys, href, cta, t }: { title: string; keys: Key[]; href: string; cta: string; t: (k: Key) => string }) {
  return (
    <div>
      <h2 className="reveal text-2xl font-semibold tracking-tight">{title}</h2>
      <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {keys.map((k, i) => (
          <li key={k} className="reveal lift card flex flex-col gap-4 p-5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-panel-2 font-mono text-sm font-medium text-fg">{i + 1}</span>
            <p className="text-sm leading-relaxed">{t(k)}</p>
          </li>
        ))}
      </ol>
      <Link href={href} className="btn btn-primary mt-6">
        {cta}
      </Link>
    </div>
  );
}

export default async function HowItWorks() {
  const { t, lang } = await getT();
  const day = lang === "my" ? (DAY_MY[PAYOUT_DAY] ?? PAYOUT_DAY) : PAYOUT_DAY;
  const fill = (s: string) => s.replace("{d}", String(HOLD_DAYS)).replace("{min}", mmk(MIN_WITHDRAW, t("ks"))).replace("{day}", day);
  const money: [Key, Key][] = [
    ["hw_m1", "hw_m1d"],
    ["hw_m2", "hw_m2d"],
    ["hw_m3", "hw_m3d"],
    ["hw_m4", "hw_m4d"],
    ["hw_m5", "hw_m5d"],
  ];

  return (
    <div className="space-y-20">
      <header className="mx-auto max-w-3xl pt-6 text-center">
        <span className="eyebrow">{t("nav_how")}</span>
        <h1 className="mt-5 text-4xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">
          <Words text={t("hw_pre")} /> <Em>{t("hw_em")}</Em>
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-[15px] leading-relaxed text-muted">{t("hw_sub")}</p>
      </header>

      <Steps title={t("for_clippers")} keys={["c_step1", "c_step2", "c_step3", "c_step4"]} href="/signup?role=clipper" cta={t("start_clipping")} t={t} />

      {/* earnings timeline: a real sequence, so it's numbered */}
      <section>
        <h2 className="reveal text-2xl font-semibold tracking-tight">{t("hw_money")}</h2>
        <ol className="relative mt-8 grid gap-6 md:grid-cols-5 md:gap-3">
          <span aria-hidden className="absolute left-[18px] top-2 h-[calc(100%-1rem)] w-px bg-line md:left-0 md:top-[18px] md:h-px md:w-full" />
          {money.map(([h, d], i) => (
            <li key={h} className="relative flex gap-4 md:flex-col md:gap-3">
              <span
                className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-mono text-sm font-medium ring-4 ring-white ${
                  i === money.length - 1 ? "bg-grad text-white" : "bg-panel-2 text-fg"
                }`}
              >
                {i + 1}
              </span>
              <div>
                <div className="font-semibold">{fill(t(h))}</div>
                <div className="mt-0.5 text-[14px] text-muted">{fill(t(d))}</div>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <Band>
        <div className="mx-auto max-w-[1600px]">
          <span className="eyebrow !text-white/60">{t("trust_eyebrow")}</span>
          <h2 className="reveal mt-4 max-w-2xl text-3xl font-semibold leading-[1.1] tracking-tight sm:text-4xl">{t("hw_trust")}</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {([1, 2, 3, 4, 5, 6] as const).map((n) => (
              <div key={n} className="reveal rounded-[1.4rem] bg-white/[0.05] p-6 ring-1 ring-white/10">
                <div className="font-mono text-xs text-sky">0{n}</div>
                <div className="mt-3 font-semibold">{t(`trust_${n}` as Key)}</div>
                <p className="mt-2 text-[14px] leading-relaxed text-white/60">{t(`trust_${n}d` as Key)}</p>
              </div>
            ))}
          </div>
        </div>
      </Band>

      <Steps title={t("for_brands")} keys={["b_step1", "b_step2", "b_step3", "b_step4"]} href="/brands" cta={t("nav_brands")} t={t} />

      <section className="card flex flex-wrap items-center justify-between gap-6 p-8 sm:p-10">
        <div>
          <h2 className="reveal text-2xl font-semibold tracking-tight">{t("hw_cta")}</h2>
          <p className="mt-1 text-sm text-muted">{t("su_sub")}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/signup?role=clipper" className="btn btn-accent px-6 py-3">
            {t("start_clipping")}
          </Link>
          <Link href="/help" className="btn btn-ghost px-6 py-3">
            {t("help")}
          </Link>
        </div>
      </section>
    </div>
  );
}
