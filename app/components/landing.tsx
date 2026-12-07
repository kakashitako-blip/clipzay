"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";

const reduced = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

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


/* ---------------------------------------------------------------- scroll story: sticky phone, one screen per step */

type StoryLabels = {
  steps: { title: string; desc: string }[]; // six, in the order of SCREENS
  campaigns: string;
  pod: string;
  podKind: string;
  trailer: string;
  trailerKind: string;
  rate1: string;
  rate2: string;
  submit: string;
  link: string;
  send: string;
  sent: string;
  checking: string;
  views: string;
  ks: string;
  example: string;
  notif: string; // already filled: "Received 40,000 Ks from ShalClip"
  now: string;
};

// what the phone shows per step: a live UI screen, or a muted AI clip from the ad (public/story/<name>.mp4)
const SCREENS = ["ui-pick", "clip", "post", "ui-link", "views", "paid"] as const;
const VIEWS_TO = 40000; // example numbers, labelled as an example on screen

/** Six steps from picking a campaign to getting paid. The phone sticks while you scroll; each slice of the scroll
 *  shows one step. Everything inside the phone is sized in cqw, so it scales with the phone. */
export function StoryScroll({ labels }: { labels: StoryLabels }) {
  const wrap = useRef<HTMLDivElement>(null);
  const vids = useRef<(HTMLVideoElement | null)[]>([]);
  const [step, setStep] = useState(0);
  const [near, setNear] = useState(false); // fetch the clips only once the section is close
  const n = labels.steps.length;

  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      const el = wrap.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const p = Math.min(0.9999, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
      setStep(Math.floor(p * n));
      if (r.top < innerHeight * 2) setNear(true);
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    read();
    addEventListener("scroll", on, { passive: true });
    addEventListener("resize", on);
    return () => {
      removeEventListener("scroll", on);
      removeEventListener("resize", on);
      cancelAnimationFrame(raf);
    };
  }, [n]);

  // only the clip on screen plays, from the start
  useEffect(() => {
    vids.current.forEach((v, i) => {
      if (!v) return;
      if (i === step && !reduced()) {
        v.currentTime = 0;
        v.play().catch(() => {});
      } else v.pause();
    });
  }, [step, near]);

  const go = (i: number) => {
    const el = wrap.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + scrollY;
    scrollTo({ top: top + ((i + 0.5) / n) * (el.offsetHeight - innerHeight), behavior: reduced() ? "auto" : "smooth" });
  };

  return (
    <div ref={wrap} className="relative" style={{ height: `${n * 70 + 30}svh` }}>
      <div className="sticky top-0 flex h-svh items-center pt-14">
        <div className="mx-auto grid w-full max-w-5xl items-center gap-5 px-5 lg:grid-cols-2 lg:gap-16">
          {/* phone */}
          <div className="mx-auto aspect-[9/18.5] h-[min(58svh,560px)] rounded-[2.4rem] bg-black p-[6px] shadow-[0_40px_90px_-40px_rgba(0,0,0,.95)] ring-1 ring-white/12 lg:h-[min(76svh,660px)] lg:rounded-[2.9rem] lg:p-2">
            <div className="@container relative h-full overflow-hidden rounded-[2.05rem] bg-[#0a0f1e] text-white lg:rounded-[2.45rem]" aria-hidden>
              {SCREENS.map((s, i) => (
                <div key={s} className="st-screen" data-on={step === i ? "" : undefined}>
                  {s === "ui-pick" ? (
                    step === i && <PickScreen labels={labels} />
                  ) : s === "ui-link" ? (
                    step === i && <LinkScreen labels={labels} />
                  ) : (
                    <>
                      <video
                        ref={(v) => {
                          vids.current[i] = v;
                        }}
                        className="absolute inset-0 h-full w-full object-cover"
                        src={near ? `/story/${s}.mp4` : undefined}
                        poster={`/story/${s}.webp`}
                        muted
                        loop
                        playsInline
                        preload={near ? "auto" : "none"}
                      />
                      <div className="absolute inset-x-0 top-0 h-[24cqw] bg-gradient-to-b from-black/45 to-transparent" />
                      {s === "views" && <ViewsCard active={step === i} labels={labels} />}
                      {s === "paid" && step === i && <PaidNotice labels={labels} />}
                    </>
                  )}
                </div>
              ))}
              <span className="absolute left-1/2 top-[2.6cqw] z-10 h-[7cqw] w-[25cqw] -translate-x-1/2 rounded-full bg-black" />
            </div>
          </div>

          {/* phones: the step on screen, under the phone */}
          <div className="text-center lg:hidden">
            <div className="flex justify-center gap-1.5">
              {labels.steps.map((x, i) => (
                <button
                  key={x.title}
                  type="button"
                  aria-label={x.title}
                  onClick={() => go(i)}
                  className={`h-1 w-7 rounded-full transition-colors duration-300 ${i <= step ? "[background:var(--grad)]" : "bg-white/15"}`}
                />
              ))}
            </div>
            <div key={step} className="st-in mt-4" aria-live="polite">
              <div className="font-mono text-xs text-white/50">
                {step + 1}/{n}
              </div>
              <h3 className="mt-1 text-xl font-semibold leading-snug">{labels.steps[step].title}</h3>
              <p className="mx-auto mt-1.5 min-h-[3.2em] max-w-sm text-sm leading-relaxed text-white/65">{labels.steps[step].desc}</p>
            </div>
          </div>

          {/* desktop: every step, the one on screen lit; click to jump */}
          <ol className="relative hidden lg:block">
            <span className="absolute bottom-7 left-4 top-7 w-px bg-white/12" />
            <span
              className="absolute left-4 top-7 w-px transition-[height] duration-500 [background:linear-gradient(180deg_in_oklch,#ffa21f,#ef4a0d)]"
              style={{ height: `calc((100% - 3.5rem) * ${step / (n - 1)})` }}
            />
            {labels.steps.map((x, i) => (
              <li key={x.title}>
                <button type="button" onClick={() => go(i)} aria-current={step === i ? "step" : undefined} className="group relative flex w-full gap-4 py-3.5 text-left">
                  <span
                    className={`relative mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-sm transition-colors duration-300 ${
                      i === step ? "text-white [background:var(--grad)]" : i < step ? "bg-[#1b2338] text-white" : "bg-night text-white/45 ring-1 ring-white/15"
                    }`}
                  >
                    {i < step ? <Icon name="check" className="h-3.5 w-3.5" strokeWidth={2.6} /> : i + 1}
                  </span>
                  <span className="min-w-0 pt-0.5">
                    <span className={`block text-2xl font-semibold leading-snug tracking-tight transition-colors duration-300 ${i === step ? "text-white" : "text-white/45 group-hover:text-white/80"}`}>
                      {x.title}
                    </span>
                    <span className={`grid transition-[grid-template-rows] duration-300 ${i === step ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                      <span className="overflow-hidden">
                        <span className="block pt-2 text-base leading-relaxed text-white/65">{x.desc}</span>
                      </span>
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}

function AppBar() {
  return (
    <div className="flex items-center gap-[2cqw] text-[4.6cqw] font-semibold tracking-tight">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/shalclip-mark.svg" alt="" className="h-[6.4cqw] w-[6.4cqw]" />
      <span>
        <span className="text-[#ff8a3d]">Shal</span>Clip
      </span>
    </div>
  );
}

function TabBar({ on }: { on: number }) {
  const icons = ["film", "trophy", "banknote", "user"] as const;
  return (
    <div className="absolute inset-x-0 bottom-0 flex justify-around border-t border-[#243049] bg-[#0a0f1e]/95 px-[6cqw] pb-[6cqw] pt-[3.2cqw]">
      {icons.map((n, i) => (
        <Icon key={n} name={n} className={`h-[6cqw] w-[6cqw] ${i === on ? "text-[#ff8a3d]" : "text-white/35"}`} />
      ))}
    </div>
  );
}

function Tap({ d, className }: { d: string; className: string }) {
  return (
    <span
      className={`st-tap absolute h-[15cqw] w-[15cqw] rounded-full border-[0.9cqw] border-white/85 ${className}`}
      style={{ "--d": d } as React.CSSProperties}
    />
  );
}

function PickScreen({ labels }: { labels: StoryLabels }) {
  const cards = [
    { img: "/campaign-samples/talk-podcast.webp", kind: labels.podKind, title: labels.pod, rate: labels.rate1, fill: 34 },
    { img: "/hero-cards/movie-trailer.webp", kind: labels.trailerKind, title: labels.trailer, rate: labels.rate2, fill: 61 },
  ];
  return (
    <div className="absolute inset-0 px-[5cqw] pt-[15cqw]">
      <AppBar />
      <div className="mt-[5cqw] text-[6.2cqw] font-semibold">{labels.campaigns}</div>
      <div className="mt-[4cqw] space-y-[4cqw]">
        {cards.map((c, i) => (
          <div key={c.title} className="st-in" style={{ "--d": `${i * 120}ms` } as React.CSSProperties}>
            <div className={`relative rounded-[5cqw] border border-[#243049] bg-[#111829] ${i === 0 ? "st-sel" : ""}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.img} alt="" className="h-[30cqw] w-full rounded-t-[5cqw] object-cover" style={{ objectPosition: i === 0 ? "center 45%" : "center 42%" }} />
              <div className="p-[3.6cqw]">
                <div className="flex items-center gap-[1.6cqw] text-[3.3cqw] text-white/55">
                  <span className="h-[1.8cqw] w-[1.8cqw] rounded-full bg-[#25f4ee]" />
                  {c.kind}
                </div>
                <div className="mt-[0.8cqw] text-[4.3cqw] font-semibold leading-snug">{c.title}</div>
                <div className="mt-[0.8cqw] font-mono text-[3.5cqw] text-[#ff8a3d]">{c.rate}</div>
                <div className="mt-[2.4cqw] h-[1.6cqw] overflow-hidden rounded-full bg-[#192136]">
                  <div className="h-full rounded-full [background:linear-gradient(90deg_in_oklch,#ffa21f,#ef4a0d)]" style={{ width: `${c.fill}%` }} />
                </div>
              </div>
              {i === 0 && (
                <>
                  <Tap d="750ms" className="left-1/2 top-[40%]" />
                  <span
                    className="st-pop absolute -right-[2cqw] -top-[2cqw] flex h-[9cqw] w-[9cqw] items-center justify-center rounded-full text-white [background:var(--grad)]"
                    style={{ "--d": "1100ms" } as React.CSSProperties}
                  >
                    <Icon name="check" className="h-[5cqw] w-[5cqw]" strokeWidth={2.8} />
                  </span>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
      <TabBar on={0} />
    </div>
  );
}

function LinkScreen({ labels }: { labels: StoryLabels }) {
  return (
    <div className="absolute inset-0 px-[5cqw] pt-[15cqw]">
      <AppBar />
      <div className="mt-[5cqw] text-[6.2cqw] font-semibold">{labels.submit}</div>
      <div className="st-in mt-[4cqw] flex items-center gap-[3cqw] rounded-[4.5cqw] border border-[#243049] bg-[#111829] p-[2.6cqw]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/hero-cards/talk-podcast.webp" alt="" className="h-[15cqw] w-[15cqw] shrink-0 rounded-[3cqw] object-cover" />
        <div className="min-w-0">
          <div className="text-[4cqw] font-semibold leading-snug">{labels.pod}</div>
          <div className="font-mono text-[3.3cqw] text-[#ff8a3d]">{labels.rate1}</div>
        </div>
      </div>
      <div className="mt-[6cqw] text-[3.6cqw] text-white/55">{labels.link}</div>
      <div className="mt-[2cqw] flex h-[13cqw] items-center overflow-hidden rounded-[3.6cqw] border border-[#243049] bg-[#192136] px-[3.6cqw] font-mono text-[3.5cqw]">
        <span className="st-type">tiktok.com/@may.clips/video/7451</span>
        <span className="ml-[0.4cqw] h-[5cqw] w-[0.5cqw] bg-[#ff8a3d]" />
      </div>
      <div className="relative mt-[4cqw]">
        <div className="st-press flex h-[13cqw] items-center justify-center rounded-full text-[4.4cqw] font-semibold [background:var(--grad)]">{labels.send}</div>
        <Tap d="1.45s" className="left-1/2 top-1/2" />
      </div>
      <div className="mt-[5cqw] space-y-[2.6cqw] text-[3.9cqw]">
        <div className="st-in flex items-center gap-[3cqw] rounded-[3.6cqw] border border-[#243049] bg-[#111829] px-[3.6cqw] py-[3cqw]" style={{ "--d": "1.8s" } as React.CSSProperties}>
          <span className="flex h-[7cqw] w-[7cqw] items-center justify-center rounded-full bg-[#34d399]/15 text-[#34d399]">
            <Icon name="check" className="h-[4cqw] w-[4cqw]" strokeWidth={2.8} />
          </span>
          {labels.sent}
        </div>
        <div className="st-in flex items-center gap-[3cqw] rounded-[3.6cqw] border border-[#243049] bg-[#111829] px-[3.6cqw] py-[3cqw]" style={{ "--d": "2.3s" } as React.CSSProperties}>
          <span className="flex h-[7cqw] w-[7cqw] items-center justify-center rounded-full bg-[#8fb3ff]/15">
            <span className="h-[2.4cqw] w-[2.4cqw] rounded-full bg-[#8fb3ff]" />
          </span>
          {labels.checking}
        </div>
      </div>
      <TabBar on={0} />
    </div>
  );
}

function ExampleChip({ text }: { text: string }) {
  return <span className="rounded-full bg-white/12 px-[2.4cqw] py-[0.6cqw] text-[3cqw] font-medium text-white/80">{text}</span>;
}

function ViewsCard({ active, labels }: { active: boolean; labels: StoryLabels }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!active) return;
    if (reduced()) {
      setV(VIEWS_TO);
      return;
    }
    let raf = 0;
    const t0 = performance.now() + 400;
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - t0) / 2600));
      setV(VIEWS_TO * (1 - Math.pow(1 - p, 2.2)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      setV(0);
    };
  }, [active]);
  return (
    <div className="absolute inset-x-[5cqw] bottom-[7cqw] rounded-[5cqw] border border-white/15 bg-[#111829]/55 p-[4.5cqw] backdrop-blur-xl">
      <div className="flex items-center justify-between text-[3.6cqw] text-white/70">
        <span className="flex items-center gap-[1.6cqw]">
          <Icon name="eye" className="h-[4.4cqw] w-[4.4cqw]" />
          {labels.views}
        </span>
        <ExampleChip text={labels.example} />
      </div>
      <div className="mt-[1cqw] font-mono text-[11cqw] font-semibold leading-tight tracking-tight tabular-nums">{fmt(v)}</div>
      <div className="font-mono text-[4.6cqw] font-semibold tabular-nums text-[#6ee7b7]">
        +{fmt(Math.floor(v / 1000) * 1000)} {labels.ks}
      </div>
    </div>
  );
}

function PaidNotice({ labels }: { labels: StoryLabels }) {
  return (
    <>
      <div
        className="st-drop absolute inset-x-[4cqw] top-[14cqw] flex gap-[3cqw] rounded-[5cqw] border border-white/15 bg-[#111829]/55 p-[3.6cqw] backdrop-blur-xl"
        style={{ "--d": "500ms" } as React.CSSProperties}
      >
        <span className="flex h-[11cqw] w-[11cqw] shrink-0 items-center justify-center rounded-[3cqw] bg-[#1d4ed8]">
          <Icon name="card" className="h-[6cqw] w-[6cqw]" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex justify-between text-[3.3cqw] text-white/65">
            <span className="font-semibold text-white">KBZPay</span>
            {labels.now}
          </span>
          <span className="mt-[0.4cqw] block text-[4.1cqw] font-semibold leading-snug">{labels.notif}</span>
        </span>
      </div>
      <div className="absolute inset-x-0 bottom-[6cqw] flex justify-center">
        <ExampleChip text={labels.example} />
      </div>
    </>
  );
}
