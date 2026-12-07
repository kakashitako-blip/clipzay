"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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


/* ---------------------------------------------------------------- story editor: the process as a video-editor timeline that plays itself */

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

// what the preview shows per step: a live UI screen, or a muted AI clip from the ad (public/story/<name>.mp4)
const SCREENS = ["ui-pick", "clip", "post", "ui-link", "views", "paid"] as const;
const N = SCREENS.length;
const VIEWS_TO = 40000; // example numbers, labelled as an example on screen
const STEP_MS = 4200;
const wrap = (p: number) => ((p % N) + N) % N;
const clock = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
const WAVE = Array.from({ length: 18 }, (_, k) => k);
const level = (i: number, k: number) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return 0.22 + 0.78 * (x - Math.floor(x));
};
const CELLS = Array.from({ length: 3 * N }, (_, k) => k); // three copies of the six clips, so the track loops seamlessly

/** Six steps from picking a campaign to getting paid, told as a clipper's own editor: a 9:16 preview, and a
 *  timeline (clips, captions, audio) that slides under a fixed playhead on its own, like a phone editor playing back.
 *  Tap a clip to jump, drag the timeline to scrub, or pause. Stops while off screen. */
export function StoryEditor({ labels }: { labels: StoryLabels }) {
  const root = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const tc = useRef<HTMLSpanElement>(null);
  const vids = useRef<(HTMLVideoElement | null)[]>([]);
  const p = useRef(0); // playhead, in clips: 0 … 6
  const cur = useRef(0);
  const drag = useRef<{ x: number; p0: number; moved: boolean; hit: number | null } | null>(null);
  const [step, setStep] = useState(0);
  const [run, setRun] = useState(0); // bumps each time a clip starts, to restart its screen
  const [onScreen, setOnScreen] = useState(false);
  const [near, setNear] = useState(false);
  const [paused, setPaused] = useState(false);
  const [scrub, setScrub] = useState(false);

  const paint = useCallback(() => {
    track.current?.style.setProperty("--p", String(p.current));
    if (tc.current) tc.current.textContent = `${clock(p.current * STEP_MS)} / ${clock(N * STEP_MS)}`;
    const s = Math.floor(p.current) % N;
    if (s !== cur.current) {
      cur.current = s;
      setStep(s);
      setRun((r) => r + 1);
    }
  }, []);
  const seek = (i: number) => {
    p.current = wrap(i);
    cur.current = -1; // restart even when it is the clip already playing
    paint();
  };

  useEffect(() => {
    if (reduced()) setPaused(true);
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        setOnScreen(e.isIntersecting);
        if (e.isIntersecting) setNear(true);
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // the playhead runs on its own
  useEffect(() => {
    if (!onScreen || paused || scrub) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      p.current = wrap(p.current + Math.min(now - last, 100) / STEP_MS);
      last = now;
      paint();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onScreen, paused, scrub, paint]);

  // each clip plays from its start; only the one under the playhead
  useEffect(() => {
    const v = vids.current[step];
    if (v && !drag.current?.moved) v.currentTime = 0;
  }, [run, step]);
  useEffect(() => {
    vids.current.forEach((v, i) => {
      if (!v) return;
      if (i === step && onScreen && !paused && !scrub) v.play().catch(() => {});
      else v.pause();
    });
  }, [step, run, onScreen, paused, scrub, near]);

  const cw = () => parseFloat(getComputedStyle(view.current!).getPropertyValue("--cw")) || 128;
  const end = (tap: boolean) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (d.moved) setScrub(false);
    else if (tap && d.hit !== null) seek(d.hit);
  };

  return (
    <div ref={root} className="mx-auto mt-10 max-w-4xl px-3 sm:mt-14 sm:px-6">
      <div className="overflow-hidden rounded-[26px] border border-white/10 bg-white/[0.035] shadow-[0_40px_120px_-40px_rgba(0,0,0,0.9)]">
        {/* window bar */}
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5 font-mono text-[11px] text-white/45">
          <span className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/shalclip-mark.svg" alt="" className="h-3.5 w-3.5" />
            may-clip-042.mp4
          </span>
          <span>1080 × 1920</span>
        </div>

        <div className="ed-grid">
          {/* preview */}
          <div className="ed-stage flex justify-center px-6 py-6 lg:px-14 lg:py-10">
            <div className="ed-phone">
              <span className="ed-screen @container absolute overflow-hidden bg-[#0a0f1e] text-left text-white" aria-hidden>
                {SCREENS.map((s, i) => {
                  const on = i === step;
                  return (
                    <span key={s} className={`absolute inset-0 transition-opacity duration-150 ${on ? "opacity-100" : "opacity-0"}`}>
                      {s === "ui-pick" || s === "ui-link" ? (
                        on && <span key={`a${run}`}>{s === "ui-pick" ? <PickScreen labels={labels} /> : <LinkScreen labels={labels} />}</span>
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
                            playsInline
                            preload={near ? "auto" : "none"}
                          />
                          <span className="absolute inset-x-0 top-0 h-[24cqw] bg-gradient-to-b from-black/45 to-transparent" />
                          {on && s === "views" && <ViewsCard key={`v${run}`} active={onScreen} labels={labels} />}
                          {on && s === "paid" && (
                            <span key={`p${run}`}>
                              <PaidNotice labels={labels} />
                            </span>
                          )}
                        </>
                      )}
                    </span>
                  );
                })}
                <span className="absolute left-1/2 top-[2.6cqw] z-10 h-[7cqw] w-[25cqw] -translate-x-1/2 rounded-full bg-black" />
              </span>
            </div>
          </div>

          {/* the step on screen */}
          <div className="ed-txt px-6 pb-5 text-center lg:flex lg:flex-col lg:justify-center lg:py-10 lg:pl-0 lg:pr-12 lg:text-left">
            <div key={step} className="st-in" aria-live="polite">
              <div className="font-mono text-xs text-[#ff8a3d]">
                {String(step + 1).padStart(2, "0")} / {String(N).padStart(2, "0")}
              </div>
              <h3 className="mt-1.5 text-xl font-semibold leading-snug sm:text-2xl lg:text-3xl">{labels.steps[step].title}</h3>
              <p className="mx-auto mt-2 min-h-[3.2em] max-w-md text-sm leading-relaxed text-white/65 sm:text-base lg:mx-0">{labels.steps[step].desc}</p>
            </div>
            <ol className="mt-8 hidden space-y-0.5 lg:block">
              {labels.steps.map((x, i) => (
                <li key={x.title}>
                  <button
                    type="button"
                    onClick={() => seek(i)}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-1.5 text-left text-sm transition-colors duration-150 ${i === step ? "bg-white/[0.06] text-white" : "text-white/45 hover:text-white/80"}`}
                  >
                    <span className={`font-mono text-[11px] ${i === step ? "text-[#ff8a3d]" : ""}`}>{String(i + 1).padStart(2, "0")}</span>
                    <span className="truncate">{x.title}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>

          {/* timeline */}
          <div className="ed-tl border-t border-white/10 bg-black/35 pb-4 pt-2.5">
            <div className="flex items-center gap-3 px-4 pb-2">
              <button
                type="button"
                onClick={() => setPaused((x) => !x)}
                aria-label={paused ? "Play" : "Pause"}
                className="grid h-8 w-8 place-items-center rounded-full bg-white/10 transition-colors duration-150 hover:bg-white/15"
              >
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 fill-white" aria-hidden>
                  {paused ? <path d="M4 2.5v11l9-5.5z" /> : <path d="M4 2.5h3v11H4zM9 2.5h3v11H9z" />}
                </svg>
              </button>
              <span ref={tc} className="font-mono text-xs tabular-nums text-white/70">
                0:00 / {clock(N * STEP_MS)}
              </span>
            </div>
            <div
              ref={view}
              className="tl-view relative cursor-grab touch-pan-y select-none active:cursor-grabbing"
              onPointerDown={(e) => {
                const el = (e.target as HTMLElement).closest<HTMLElement>("[data-i]");
                drag.current = { x: e.clientX, p0: p.current, moved: false, hit: el ? Number(el.dataset.i) : null };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                const d = drag.current;
                if (!d) return;
                const dx = e.clientX - d.x;
                if (!d.moved && Math.abs(dx) < 6) return;
                if (!d.moved) {
                  d.moved = true;
                  setScrub(true);
                }
                p.current = wrap(d.p0 - dx / cw());
                paint();
                const v = vids.current[Math.floor(p.current) % N];
                if (v && v.readyState > 0) {
                  v.pause();
                  v.currentTime = Math.min(((p.current % 1) * STEP_MS) / 1000, (v.duration || 5) - 0.05);
                }
              }}
              onPointerUp={() => end(true)}
              onPointerCancel={() => end(false)}
            >
              <div ref={track} className="tl-track" style={{ "--n": N } as React.CSSProperties}>
                <div className="flex h-4">
                  {CELLS.map((k) => (
                    <div key={k} className="tl-rule relative w-(--cw) shrink-0 font-mono text-[9px] leading-none text-white/35">
                      <span className="absolute left-1 top-0">{clock((k % N) * STEP_MS)}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-1 flex h-11">
                  {CELLS.map((k) => {
                    const i = k % N;
                    const main = k >= N && k < 2 * N;
                    return (
                      <div
                        key={k}
                        data-i={i}
                        role={main ? "button" : undefined}
                        tabIndex={main ? 0 : -1}
                        aria-label={main ? labels.steps[i].title : undefined}
                        aria-hidden={main ? undefined : true}
                        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && seek(i)}
                        className="w-(--cw) shrink-0 pr-[3px]"
                      >
                        <div
                          className={`tl-clip relative h-full rounded-md ${i === step ? "ring-2 ring-[#ff8a3d] ring-inset" : "ring-1 ring-white/15 ring-inset"}`}
                          style={{ backgroundImage: `url(/story/${SCREENS[i]}.webp)` }}
                        >
                          <span className="absolute left-1 top-1 grid h-4 min-w-4 place-items-center rounded bg-black/70 px-1 font-mono text-[9px] text-white">{i + 1}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-1 flex h-5">
                  {CELLS.map((k) => {
                    const i = k % N;
                    return (
                      <div key={k} data-i={i} className="w-(--cw) shrink-0 pr-[3px]">
                        <div
                          className={`flex h-full items-center truncate rounded px-1.5 text-[10px] transition-colors duration-150 ${i === step ? "bg-[#ff8a3d]/30 text-white" : "bg-[#ff8a3d]/12 text-[#ffb27a]/80"}`}
                        >
                          <span className="truncate">{labels.steps[i].title}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-1 flex h-6">
                  {CELLS.map((k) => (
                    <div key={k} className="flex w-(--cw) shrink-0 items-center justify-between px-1">
                      {WAVE.map((w) => (
                        <span key={w} className="w-[2px] rounded-full bg-white/30" style={{ height: `${Math.round(level(k % N, w) * 100)}%` }} />
                      ))}
                    </div>
                  ))}
                </div>
              </div>
              {/* fixed playhead */}
              <div className="pointer-events-none absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 bg-white shadow-[0_0_12px_rgba(0,0,0,0.6)]">
                <span className="absolute left-1/2 top-0 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-[#ff8a3d]" />
              </div>
            </div>
          </div>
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
