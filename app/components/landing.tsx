"use client";

import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "./icons";

const reduced = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** true while the element is on screen, so loops only run when someone can see them */
function useOnScreen<T extends Element>(threshold = 0.25) {
  const ref = useRef<T>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, on] as const;
}

const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

/* ---------------------------------------------------------------- hero word rotator */

/** The one highlight word of the hero, cycling through what people clip. The box eases to each word's width,
 *  so a centred headline re-centres smoothly instead of jumping. Server renders the first word. */
export function Rotator({ words, ms = 2600 }: { words: string[]; ms?: number }) {
  const [i, setI] = useState(0);
  const [w, setW] = useState<number | null>(null);
  const refs = useRef<(HTMLSpanElement | null)[]>([]);
  const n = words.length;

  useEffect(() => {
    if (reduced() || n < 2) return;
    const id = setInterval(() => setI((v) => (v + 1) % n), ms);
    return () => clearInterval(id);
  }, [n, ms]);

  useEffect(() => {
    const measure = () => {
      const el = refs.current[i];
      if (el) setW(el.scrollWidth);
    };
    measure();
    document.fonts?.ready.then(measure);
    addEventListener("resize", measure);
    return () => removeEventListener("resize", measure);
  }, [i]);

  return (
    <span className="rot" style={w ? { width: w } : undefined}>
      {words.map((x, k) => (
        <span
          key={k}
          ref={(el) => {
            refs.current[k] = el;
          }}
          aria-hidden={k !== i}
          className={`hl hl-dark ${k === i ? "on" : k === (i - 1 + n) % n ? "out" : ""}`}
        >
          {x}
        </span>
      ))}
    </span>
  );
}

/* ---------------------------------------------------------------- views → money */

type PayLabels = {
  clip: string;
  example: string;
  views: string;
  balance: string;
  rate: string;
  verified: string; // "{n} views verified"
  cashout: string;
  sent: string;
  ks: string;
  summary: string;
};

const LOOP = 12000; // ms
const GROW_FROM = 600;
const GROW_TO = 7000;
const PRESS = 7600;
const SENT = 8000;
const FADE = 11300;
const TARGET = 40000; // views in the example; example rate 1,000 Ks per 1K views

const easeInOut = (p: number) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);

function payFrame(t: number) {
  const p = Math.min(1, Math.max(0, (t - GROW_FROM) / (GROW_TO - GROW_FROM)));
  const views = Math.round(easeInOut(p) * TARGET);
  const verified = Math.floor(views / 1000) * 1000; // money moves in 1K-view steps
  const drain = t > SENT ? Math.min(1, (t - SENT) / 700) : 0;
  return {
    views,
    likes: Math.round(views * 0.083),
    balance: Math.round(verified * (1 - (1 - Math.pow(1 - drain, 3)))),
    rows: Math.floor(verified / 10000), // one ledger row per 10K verified views
    pressed: t > PRESS && t < SENT + 200,
    sent: t > SENT,
    fading: t > FADE,
  };
}

export function PayoutDemo({ img, labels }: { img: string; labels: PayLabels }) {
  const [ref, onScreen] = useOnScreen<HTMLDivElement>(0.3);
  // server + reduced motion: the finished state (40K views, 40,000 Ks, four rows), not the cashed-out one
  const [f, setF] = useState(() => ({ ...payFrame(GROW_TO + 1), sent: false, pressed: false, fading: false }));

  useEffect(() => {
    if (!onScreen || reduced()) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      setF(payFrame((now - t0) % LOOP));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onScreen]);

  const rows = Array.from({ length: f.rows }, (_, k) => k + 1).reverse().slice(0, 3);
  const running = onScreen && !f.sent && f.views < TARGET;

  return (
    <div
      ref={ref}
      role="img"
      aria-label={labels.summary}
      className={`pay mx-auto grid max-w-3xl items-center gap-6 transition-opacity duration-700 md:grid-cols-[220px_1fr_340px] md:gap-0 ${f.fading ? "opacity-0" : "opacity-100"}`}
    >
      {/* the clip */}
      <div className="relative mx-auto aspect-[9/16] w-[180px] overflow-hidden rounded-[26px] shadow-[0_18px_50px_-18px_rgba(0,0,0,.8)] ring-1 ring-white/10 md:w-[220px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={img} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(5,8,15,.25)_0%,transparent_35%,rgba(5,8,15,.9)_100%)]" />
        <span className="absolute left-3 top-3 rounded-full bg-black/45 px-2.5 py-0.5 text-[11px] font-semibold text-white/90 backdrop-blur">
          {labels.example}
        </span>
        <div className="absolute inset-x-3 bottom-3 text-left text-white">
          <div className="flex items-center gap-1.5 text-xs text-white/80">
            <span className="h-1.5 w-1.5 rounded-full bg-[#25f4ee]" />
            TikTok · {labels.clip}
          </div>
          <div className="mt-2 flex items-center gap-3 font-mono text-sm tabular-nums">
            <span className="flex items-center gap-1">
              <Icon name="eye" className="h-4 w-4 text-white/70" />
              {fmt(f.views)}
            </span>
            <span className="flex items-center gap-1 text-white/70">
              <Icon name="heart" className="h-3.5 w-3.5" />
              {fmt(f.likes)}
            </span>
          </div>
        </div>
      </div>

      {/* views flowing into the balance */}
      <div className={`pay-flow mx-auto h-14 w-px md:h-px md:w-full ${running ? "is-on" : ""}`} aria-hidden>
        <span />
        <span />
        <span />
      </div>

      {/* the wallet (look C glass) */}
      <div className="w-full rounded-[22px] bg-white/[.05] p-5 text-left ring-1 ring-white/10 backdrop-blur sm:p-6">
        <div className="text-xs text-white/60">{labels.balance}</div>
        <div className="mt-1 whitespace-nowrap font-mono text-4xl font-semibold tabular-nums tracking-tight text-white">
          {fmt(f.balance)} <span className="text-lg text-white/60">{labels.ks}</span>
        </div>
        <div className="mt-1 text-xs text-white/50">{labels.rate}</div>

        <ul className="mt-5 h-[160px] space-y-2 overflow-hidden">
          {f.sent ? (
            <li key="sent" className="pay-row flex items-center justify-between gap-3 rounded-xl bg-[#34d399]/10 px-3 py-2.5 text-sm ring-1 ring-[#34d399]/30">
              <span className="flex items-center gap-2 text-[#6ee7b7]">
                <Icon name="check" className="h-4 w-4" strokeWidth={2.4} />
                {labels.sent}
              </span>
              <span className="font-mono tabular-nums text-white">{fmt(TARGET)}</span>
            </li>
          ) : (
            rows.map((r) => (
              <li key={r} className="pay-row flex items-center justify-between gap-3 rounded-xl bg-white/[.04] px-3 py-2.5 text-sm">
                <span className="flex min-w-0 items-center gap-2 text-white/70">
                  <Icon name="check" className="h-4 w-4 shrink-0 text-[#6ee7b7]" strokeWidth={2.4} />
                  <span className="truncate">{labels.verified.replace("{n}", `${r * 10}K`)}</span>
                </span>
                <span className="shrink-0 font-mono tabular-nums text-white">+10,000</span>
              </li>
            ))
          )}
        </ul>

        <div
          aria-hidden
          className={`mt-4 flex h-11 items-center justify-center rounded-full text-sm font-semibold text-white transition-[transform,filter,opacity] duration-150 [background:var(--grad)] ${
            f.pressed ? "scale-[.97] brightness-110" : ""
          } ${f.sent ? "opacity-40" : ""}`}
        >
          {labels.cashout}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- pick → clip → paid */

type FlowLabels = {
  steps: { title: string; desc: string }[];
  kinds: string[]; // campaign types
  rate: string; // "1,000 Ks / 1K"
  posted: string;
  submitted: string;
  checked: string;
  paid: string;
  ks: string;
};

const STEP_MS = 3800;

export function ProcessFlow({ labels }: { labels: FlowLabels }) {
  const [ref, onScreen] = useOnScreen<HTMLDivElement>(0.35);
  const [step, setStep] = useState(0);
  const [run, setRun] = useState(0); // bumps to restart the timer after a click

  useEffect(() => {
    if (!onScreen || reduced()) return;
    const id = setTimeout(() => setStep((s) => (s + 1) % 3), STEP_MS);
    return () => clearTimeout(id);
  }, [onScreen, step, run]);

  const kindIcons: IconName[] = ["mic", "film", "camera"];

  return (
    <div ref={ref}>
      {/* stage */}
      <div className="card relative h-[270px] overflow-hidden sm:h-[300px]" aria-hidden>
        {step === 0 && (
          <div key={`s0-${run}`} className="flow-scene">
            <div className="flex w-full max-w-[600px] items-end justify-center gap-2 sm:gap-4">
              {labels.kinds.map((k, i) => (
                <div
                  key={k}
                  style={{ "--d": `${i * 90}ms` } as React.CSSProperties}
                  className={`rise relative min-w-0 flex-1 max-w-[190px] rounded-[18px] border border-line bg-panel p-3 text-left sm:p-4 ${i === 1 ? "flow-pick" : ""}`}
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-panel-2 sm:h-10 sm:w-10">
                    <Icon name={kindIcons[i]} className="h-[18px] w-[18px]" />
                  </span>
                  <div className="mt-3 text-sm font-semibold leading-snug">{k}</div>
                  <div className="mt-1 font-mono text-[11px] leading-snug text-lime sm:text-xs">{labels.rate}</div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-panel-2">
                    <div className="h-full rounded-full [background:linear-gradient(90deg_in_oklch,#ffa21f,#ef4a0d)]" style={{ width: `${[62, 38, 74][i]}%` }} />
                  </div>
                  {i === 1 && (
                    <span className="flow-check absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full text-white [background:var(--grad)]">
                      <Icon name="check" className="h-4 w-4" strokeWidth={2.6} />
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 1 && (
          <div key={`s1-${run}`} className="flow-scene">
            <div className="relative w-full max-w-[520px]">
              {/* source footage strip */}
              <div className="rise relative flex h-16 gap-1 overflow-hidden rounded-xl bg-panel-2 p-1 sm:h-20">
                {Array.from({ length: 10 }, (_, k) => (
                  <span key={k} className="flex-1 rounded-md bg-line/70" />
                ))}
                <span className="flow-cut absolute inset-y-0 left-[30%] w-[30%] rounded-lg ring-2 ring-lime [background:rgba(255,138,61,.14)]" />
                <span className="flow-head absolute inset-y-0 w-0.5 bg-fg/70" />
              </div>
              <div className="mt-2 flex justify-between font-mono text-[11px] text-muted">
                <span>00:00</span>
                <span>1:02:14</span>
              </div>
              {/* the cut becomes a vertical clip */}
              <div className="flow-post absolute -top-6 right-2 flex aspect-[9/16] w-[86px] flex-col justify-end overflow-hidden rounded-[16px] p-2 shadow-[0_18px_40px_-18px_var(--shade)] ring-1 ring-line [background:linear-gradient(160deg_in_oklch,#1b2440,#05080f)] sm:-top-10 sm:w-[104px]">
                <span className="flex items-center gap-1 text-[10px] text-white/85">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#25f4ee]" />
                  0:42
                </span>
                <span className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-[#6ee7b7]">
                  <Icon name="check" className="h-3 w-3" strokeWidth={2.6} />
                  {labels.posted}
                </span>
              </div>
              <span className="flow-scissors absolute -top-5 left-[30%] -translate-x-1/2 text-lime">
                <Icon name="scissors" className="h-5 w-5" />
              </span>
            </div>
          </div>
        )}

        {step === 2 && (
          <div key={`s2-${run}`} className="flow-scene">
            <ul className="w-full max-w-[380px] space-y-2.5">
              {[labels.submitted, labels.checked, labels.paid].map((x, i) => (
                <li
                  key={x}
                  style={{ "--d": `${i * 450}ms` } as React.CSSProperties}
                  className="rise flex items-center justify-between gap-3 rounded-xl border border-line bg-panel px-4 py-3 text-sm"
                >
                  <span className="flex items-center gap-2.5">
                    <span className="relative flex h-6 w-6 items-center justify-center">
                      <span className="flow-wait absolute h-2.5 w-2.5 rounded-full bg-wait" style={{ "--d": `${i * 450 + 350}ms` } as React.CSSProperties} />
                      <span className="flow-done absolute flex h-6 w-6 items-center justify-center rounded-full bg-ok/15 text-ok" style={{ "--d": `${i * 450 + 350}ms` } as React.CSSProperties}>
                        <Icon name="check" className="h-3.5 w-3.5" strokeWidth={2.6} />
                      </span>
                    </span>
                    <span className={i === 2 ? "font-semibold" : ""}>{x}</span>
                  </span>
                  {i === 2 && (
                    <span className="font-mono font-semibold tabular-nums text-ok">
                      +12,000 {labels.ks}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* the three steps (click to jump) */}
      <ol className="mt-4 grid grid-cols-3 gap-3 sm:gap-4">
        {labels.steps.map((s, i) => (
          <li key={s.title}>
            <button
              type="button"
              onClick={() => {
                setStep(i);
                setRun((r) => r + 1);
              }}
              aria-current={step === i ? "step" : undefined}
              className="group w-full text-left"
            >
              <span className="block h-1 overflow-hidden rounded-full bg-panel-2">
                <span
                  key={`${i}-${step}-${run}`}
                  className={`block h-full rounded-full [background:linear-gradient(90deg_in_oklch,#ffa21f,#ef4a0d)] ${
                    i < step ? "w-full" : i === step ? (onScreen ? "flow-fill" : "w-full") : "w-0"
                  }`}
                  style={{ "--step": `${STEP_MS}ms` } as React.CSSProperties}
                />
              </span>
              <span className="mt-3 flex items-center gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-panel-2 font-mono text-xs text-fg">{i + 1}</span>
                <span className={`text-sm font-semibold transition-colors duration-150 sm:text-base ${step === i ? "text-fg" : "text-muted group-hover:text-fg"}`}>
                  {s.title}
                </span>
              </span>
              <span className={`mt-1.5 hidden text-sm leading-relaxed transition-colors duration-150 md:block ${step === i ? "text-muted" : "text-muted/60"}`}>
                {s.desc}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-sm leading-relaxed text-muted md:hidden">{labels.steps[step].desc}</p>
    </div>
  );
}

/* ---------------------------------------------------------------- hero: fanned clip cards */

type HeroCard = { img: string; label: string; pos: number }; // pos: -2 … 2, 0 = centre (on top)

/** Five vertical clip cards fly in as one stack and fan out under the headline, then three small tags pop in
 *  around the centre card. Pure CSS (no JS): geometry comes from --x / --y / --r on each card. */
export function HeroCards({ cards, tags }: { cards: HeroCard[]; tags: { money: string; handle: string; views: string } }) {
  return (
    <div className="fan relative mx-auto mt-14 w-full max-w-5xl" aria-hidden>
      {cards.map((c) => {
        const a = Math.abs(c.pos);
        return (
          <div
            key={c.img}
            className="fan-card"
            style={
              {
                "--x": c.pos,
                "--y": `${a * a * 9 + a * 6}px`,
                "--r": `${c.pos * 6}deg`,
                "--d": `${350 + a * 70}ms`,
                zIndex: 10 - a,
              } as React.CSSProperties
            }
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={c.img} alt="" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_45%,rgba(5,8,15,.85)_100%)]" />
            <div
              className={`absolute inset-x-2.5 bottom-2.5 sm:inset-x-3.5 sm:bottom-3.5 ${c.pos > 0 ? "text-right" : "text-left"} ${c.pos ? "hidden sm:block" : ""}`}
            >
              <div className={`inline-flex items-center gap-1.5 text-[11px] font-semibold text-white sm:text-sm ${c.pos > 0 ? "flex-row-reverse" : ""}`}>
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#25f4ee]" />
                {c.label}
              </div>
            </div>
          </div>
        );
      })}
      <span className="fan-tag left-[calc(50%+42px)] top-[6%] bg-[#34d399]/15 text-[#6ee7b7] ring-[#34d399]/30 sm:left-[calc(50%+80px)] [--d:1250ms]">
        {tags.money}
      </span>
      <span className="fan-tag right-[calc(50%+40px)] top-[34%] bg-white/10 text-white ring-white/15 sm:right-[calc(50%+86px)] [--d:1400ms]">
        {tags.handle}
      </span>
      <span className="fan-tag left-[calc(50%+36px)] top-[62%] bg-white/10 text-white ring-white/15 sm:left-[calc(50%+90px)] [--d:1550ms]">
        <Icon name="eye" className="h-3.5 w-3.5 text-white/70" />
        {tags.views}
      </span>
    </div>
  );
}

/* ---------------------------------------------------------------- scroll word reveal */

/** A headline whose words light up one by one as it scrolls up the screen (dim → full), then stay lit.
 *  Server renders every word lit, so no-JS and reduced-motion visitors simply see the title. */
export function ScrollWords({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const words = text.split(" ");
  const n = words.length;
  const [lit, setLit] = useState(n);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced()) return;
    let raf = 0;
    let best = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = innerHeight;
      // 0 when the title's top reaches 90% of the screen, 1 by the time it reaches 55%
      const p = Math.min(1, Math.max(0, (vh * 0.9 - r.top) / (vh * 0.35)));
      best = Math.max(best, Math.round(p * n)); // never dims again once read
      setLit(best);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [n]);

  return (
    <span ref={ref}>
      {words.map((w, i) => (
        <span key={i}>
          <span className="sw-word whitespace-nowrap" data-on={i < lit ? "" : undefined}>
            {w}
          </span>
          {i < n - 1 ? " " : ""}
        </span>
      ))}
    </span>
  );
}
