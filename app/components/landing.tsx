"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";
import { Scene, type SceneId, BOX_Y, BOX_H, BOX_W, SCENE_W, SCENE_H } from "./hero-scenes";

const reduced = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

/* ---------------------------------------------------------------- hero: what you can clip */
export type HeroKind = {
  label: string;
  scene: SceneId;
  /** centre of the 9:16 reframe box across the scene, in scene units (0–1600) */
  x: number;
  /** source length label, e.g. "1:24:10" */
  len: string;
  /** the cut, as a share of the timeline */
  seg: [number, number];
  /** cut length label, e.g. "42s" */
  cut: string;
  views: number;
  /** Ks per 1,000 views */
  rate: number;
};
export type HeroKindsCopy = { heading: string; steps: [string, string, string, string]; views: string; earn: string; rate: string; example: string };

const LOOP = 7600;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeInOut = (v: number) => (v < 0.5 ? 2 * v * v : 1 - (-2 * v + 2) ** 2 / 2);
const easeOut = (v: number) => 1 - (1 - v) ** 3;

/** Left: the kinds of video. Right: one wide panel that plays the whole job for the picked kind —
 *  a long video, the best part cut and reframed to 9:16, posted, then views and kyat counting up.
 *  Loops each kind for 7.6 s, then moves to the next. Runs only while on screen. Owner's call 2026-12-08. */
export function HeroKinds({ copy, items }: { copy: HeroKindsCopy; items: HeroKind[] }) {
  const [on, setOn] = useState(0);
  const [t, setT] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const tRef = useRef(0);
  // scenes are trig-heavy: draw them on the client only, so server/client float noise can't break hydration
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  useEffect(() => {
    tRef.current = 0;
    setT(0);
    if (reduced()) {
      setT(5600);
      return;
    }
    let raf = 0;
    let visible = true;
    let last = 0;
    const tick = (now: number) => {
      if (last) tRef.current += Math.min(64, now - last);
      last = now;
      if (tRef.current >= LOOP) {
        setOn((o) => (o + 1) % items.length);
        return;
      }
      setT(tRef.current);
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      cancelAnimationFrame(raf);
      last = 0;
      if (visible) raf = requestAnimationFrame(tick);
    });
    if (box.current) io.observe(box.current);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [on, items.length]);

  const it = items[on];
  const [s0, s1] = it.seg;
  const k = (a: number, b: number) => clamp01((t - a) / (b - a));
  // 1 · playhead runs to the good part · 2 · the cut fills while the reframe box appears · 3 · clip lands · 4 · views count
  const head = t < 1500 ? s0 * easeInOut(k(200, 1500)) : s0 + (s1 - s0) * easeInOut(k(1500, 2300));
  const cutOn = t >= 1500;
  const clipOn = t >= 2300;
  const postOn = t >= 2700;
  const grow = easeOut(k(2900, 5400));
  const views = it.views * grow;
  const earn = (views / 1000) * it.rate;
  const step = t < 1500 ? 0 : t < 2300 ? 1 : t < 2900 ? 2 : 3;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 pt-8 lg:grid-cols-[180px_minmax(0,1fr)] lg:gap-8">
      <div>
        <div className="flex items-center gap-2.5 text-[15px] font-semibold text-white"><span className="h-2.5 w-2.5 bg-white/40" />{copy.heading}</div>
        <div className="-mx-5 mt-4 flex gap-1.5 overflow-x-auto px-5 pb-1 lg:mx-0 lg:mt-6 lg:flex-col lg:items-start lg:overflow-visible lg:px-0">
          {items.map((x, i) => (
            <button key={x.label} type="button" onClick={() => setOn(i)} aria-pressed={on === i}
              className={`relative shrink-0 overflow-hidden px-3 py-1.5 text-[15px] transition-colors duration-150 ${on === i ? "bg-white font-semibold text-[#0d1630]" : "bg-white/[0.07] text-white/70 hover:bg-white/[0.12] hover:text-white"}`}>
              {x.label}
              {on === i && <span aria-hidden className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-[#0d1630]/25" style={{ transform: `scaleX(${t / LOOP})` }} />}
            </button>
          ))}
        </div>
      </div>

      <div ref={box} className="flex flex-col gap-4 border border-white/10 bg-white/[0.03] p-4 sm:p-5 lg:h-[380px] lg:flex-row lg:gap-5">
        {/* source: the long video + its timeline */}
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3 text-[13px]">
            <span key={`${on}-${step}`} className="tile-in font-semibold text-white">
              <span className="mr-2 font-mono text-white/45">0{step + 1}</span>
              {copy.steps[step]}
            </span>
            <span className="font-mono text-white/45">{it.len}</span>
          </div>
          <div className="relative aspect-video overflow-hidden bg-white/5 lg:aspect-auto lg:flex-1">
            {ready && <Scene key={it.scene} id={it.scene} s={t / 1000} idPrefix="hk-src" className="tile-in absolute inset-0 h-full w-full">
              {/* 9:16 reframe box: everything outside it dims */}
              <g style={{ opacity: cutOn ? 1 : 0, transition: "opacity 300ms cubic-bezier(.16,1,.3,1)" }}>
                <path fillRule="evenodd" fill="#05080F" fillOpacity=".6"
                  d={`M-400 -400H${SCENE_W + 400}V${SCENE_H + 400}H-400Z M${it.x - BOX_W / 2} ${BOX_Y}h${BOX_W}v${BOX_H}h${-BOX_W}Z`} />
                <rect x={it.x - BOX_W / 2} y={BOX_Y} width={BOX_W} height={BOX_H} fill="none" stroke="#fff" strokeWidth={2} vectorEffect="non-scaling-stroke" />
              </g>
            </Scene>}
          </div>
          {/* timeline */}
          <div className="relative h-9 select-none" aria-hidden>
            <div className="absolute inset-x-0 top-3 h-2 bg-white/10" />
            <div className="absolute left-0 top-3 h-2 bg-white/25" style={{ width: `${head * 100}%` }} />
            {cutOn && <div className="absolute top-3 h-2 bg-[#FFA463]" style={{ left: `${s0 * 100}%`, width: `${Math.max(0, head - s0) * 100}%` }} />}
            <div className="absolute top-0.5 h-[30px] w-[2px] -translate-x-1/2 bg-white" style={{ left: `${head * 100}%` }} />
            {cutOn && (
              <span className="tile-in absolute -top-5 -translate-x-1/2 font-mono text-[12px] text-[#FFA463]" style={{ left: `${((s0 + s1) / 2) * 100}%` }}>{it.cut}</span>
            )}
            <span className="absolute bottom-0 left-0 font-mono text-[11px] text-white/40">0:00</span>
            <span className="absolute bottom-0 right-0 font-mono text-[11px] text-white/40">{it.len}</span>
          </div>
        </div>

        <div className="flex gap-4 lg:contents">
          {/* the vertical clip */}
          <div className="relative aspect-[9/16] w-[42%] shrink-0 overflow-hidden border border-white/10 bg-white/[0.04] sm:w-[34%] lg:h-full lg:w-auto">
            {!clipOn && <span aria-hidden className="absolute inset-0 grid place-items-center font-mono text-[12px] text-white/25">9:16</span>}
            {clipOn && (
              <div key={`${on}-clip`} className="tile-in absolute inset-0">
                <Scene id={it.scene} s={t / 1000} idPrefix="hk-clip" view={`${it.x - BOX_W / 2} ${BOX_Y} ${BOX_W} ${BOX_H}`} className="h-full w-full" />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3 pt-10">
                  <div className={`flex items-center gap-1.5 text-[12px] font-semibold text-white transition-opacity duration-300 ${postOn ? "opacity-100" : "opacity-0"}`}>
                    <span className="h-1.5 w-1.5 rounded-full bg-[#25F4EE]" />TikTok · {it.cut}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* the money */}
          <div className="flex min-w-0 flex-1 flex-col justify-end gap-4 lg:w-[230px] lg:flex-none">
            <div>
              <div className="text-[13px] text-white/55">{copy.views}</div>
              <div className="font-mono text-3xl font-semibold leading-none tracking-tight text-white tabular-nums sm:text-4xl lg:text-[44px]">{fmt(views)}</div>
            </div>
            <div>
              <div className="text-[13px] text-white/55">{copy.earn}</div>
              <div className="font-mono text-2xl font-semibold leading-none text-[#FFA463] tabular-nums sm:text-[28px]">{fmt(earn)} Ks</div>
              <div className="mt-3 h-1.5 bg-white/10">
                <div className="h-full [background:linear-gradient(90deg_in_oklch,#FFA21F,#EF4A0D)]" style={{ width: `${grow * 100}%` }} />
              </div>
              <div className="mt-2 font-mono text-[12px] text-white/45">{copy.rate.replace("{r}", fmt(it.rate))}</div>
            </div>
            <div className="text-[12px] text-white/40">{copy.example}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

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


/* ---------------------------------------------------------------- process list: six rows, each with a clip that plays itself */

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
  posting: string;
  posted: string;
  dash: string;
  earned: string;
  viewsShort: string;
  balance: string;
  onHold: string;
  clipsH: string;
  statusH: string;
  approved: string;
  views: string;
  ks: string;
  example: string;
  notif: string; // already filled: "Received 40,000 Ks from ShalClip"
  now: string;
};

// what each row shows: a muted 16:9 AI clip (public/story/<name>.mp4), with the key numbers drawn on top in code
const SCREENS = ["pick", "clip", "post", "link", "views", "paid"] as const;
type Screen = (typeof SCREENS)[number];
const VIEWS_TO = 40000; // example numbers, labelled as an example on screen
const CLIP_V = "4"; // bump when the clips change: Cloudflare caches /story/* for 30 days by URL

/** The process as a plain list, step label + title + text on the left, a 16:9 clip on the right (below on phones).
 *  Nothing to swipe: each clip starts on its own when its row is on screen and loops; its overlay replays with it. */
export function ProcessList({ labels }: { labels: StoryLabels }) {
  return (
    <ol className="mx-auto mt-12 max-w-6xl border-b border-white/10 sm:mt-16">
      {SCREENS.map((s, i) => (
        <li key={s} className="reveal grid border-t border-white/10 lg:grid-cols-2">
          <div className="px-5 pb-5 pt-6 sm:grid sm:grid-cols-[120px_1fr] sm:content-start sm:px-8 sm:pt-9 lg:pb-9 lg:pr-12">
            <div className="flex items-center gap-1.5 pt-1.5 font-mono text-[12px] tracking-[0.08em] text-white/50">
              STEP <span className="h-[3px] w-[3px] rounded-full bg-white/70" /> {String(i + 1).padStart(2, "0")}
            </div>
            <div className="mt-2 sm:mt-0">
              <h3 className="text-xl font-bold leading-snug sm:text-2xl">{labels.steps[i].title}</h3>
              <p className="mt-2.5 max-w-md text-[15px] leading-[1.75] text-white/60">{labels.steps[i].desc}</p>
            </div>
          </div>
          <div className="px-5 pb-7 sm:px-8 lg:p-0">
            <ProcessMedia s={s} labels={labels} />
          </div>
        </li>
      ))}
    </ol>
  );
}

function ProcessMedia({ s, labels }: { s: Screen; labels: StoryLabels }) {
  const box = useRef<HTMLDivElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const [on, setOn] = useState(false);
  const [near, setNear] = useState(false);
  const [run, setRun] = useState(0); // 1 once the clip has started: the overlay comes in once and stays

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        setOn(e.isIntersecting);
        if (e.isIntersecting) setNear(true);
      },
      { threshold: 0.35, rootMargin: "200px 0px 200px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const v = vid.current;
    if (!v) return;
    if (reduced()) {
      setRun(1);
      return;
    }
    if (on) v.play().catch(() => {});
    else v.pause();
  }, [on, near]);

  const live = run > 0;
  return (
    <div ref={box} className="@container relative aspect-video overflow-hidden bg-[#0a0f1e] text-left text-white" aria-hidden>
      {s === "views" ? (
        <DashScreen active={on} labels={labels} />
      ) : (
      <video
        ref={vid}
        className="absolute inset-0 h-full w-full object-cover"
        src={near ? `/story/${s}.mp4?v=${CLIP_V}` : undefined}
        poster={`/story/${s}.webp?v=${CLIP_V}`}
        muted
        playsInline
        preload={near ? "auto" : "none"}
        onEnded={(e) => {
          e.currentTarget.currentTime = 0;
          e.currentTarget.play().catch(() => {});
        }}
        onPlay={() => setRun((r) => (r === 0 ? 1 : r))}
      />
      )}
      {live && (
        <span className="absolute inset-0">
          {s === "pick" && <PickCard labels={labels} />}
          {s === "post" && <PostCard labels={labels} />}
          {s === "link" && <LinkCard labels={labels} />}
          {s === "paid" && <PaidNotice labels={labels} />}
        </span>
      )}
    </div>
  );
}

/* overlays: real px sizes so the text stays readable; a bit smaller on narrow (phone) tiles */
const glass = "rounded-[14px] border border-white/15 bg-[#111829]/60 backdrop-blur-xl shadow-[0_18px_50px_-18px_rgba(0,0,0,0.7)]";
const corner = "absolute bottom-3 right-3 origin-bottom-right scale-[.72] @md:bottom-5 @md:right-5 @md:scale-100";
const cornerL = "absolute bottom-3 left-3 origin-bottom-left scale-[.72] @md:bottom-5 @md:left-5 @md:scale-100";
const cornerTL = "absolute left-3 top-3 origin-top-left scale-[.72] @md:left-5 @md:top-5 @md:scale-100";
const cornerTR = "absolute right-3 top-3 origin-top-right scale-[.72] @md:right-5 @md:top-5 @md:scale-100";
const d = (v: string) => ({ "--d": v }) as React.CSSProperties;

function PickCard({ labels }: { labels: StoryLabels }) {
  return (
    <div className={cornerL}>
      <div className={`st-drop relative w-[210px] overflow-hidden ${glass}`} style={d("2.2s")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/campaign-samples/talk-podcast.webp" alt="" className="h-[64px] w-full object-cover @md:h-[84px]" style={{ objectPosition: "center 45%" }} />
        <div className="p-3">
          <div className="flex items-center gap-1.5 text-[12px] text-white/60">
            <span className="h-1.5 w-1.5 rounded-full bg-[#25f4ee]" />
            {labels.podKind}
          </div>
          <div className="mt-0.5 truncate text-[14px] font-semibold leading-snug">{labels.pod}</div>
          <div className="mt-0.5 font-mono text-[13px] text-[#ff8a3d]">{labels.rate1}</div>
        </div>
        <span className="st-pop absolute right-2 top-2 flex h-[26px] w-[26px] items-center justify-center rounded-full text-white [background:var(--grad)]" style={d("2.7s")}>
          <Icon name="check" className="h-[15px] w-[15px]" strokeWidth={2.8} />
        </span>
      </div>
    </div>
  );
}

function PostCard({ labels }: { labels: StoryLabels }) {
  // small and low-left, over the empty floor, well clear of the phone
  return (
    <div className={cornerL.replace("scale-[.72]", "scale-[.62]")}>
      <div className={`st-drop w-[176px] px-3 py-2.5 ${glass}`} style={d("900ms")}>
        <div className="flex items-center gap-1.5 text-[12px] text-white/70">
          <span className="h-1.5 w-1.5 rounded-full bg-[#25f4ee]" />
          {labels.posting}
        </div>
        <div className="mt-2 h-[3px] overflow-hidden rounded-full bg-white/10">
          <div className="st-bar h-full rounded-full [background:var(--grad)]" style={d("1.4s")} />
        </div>
        <div className="st-in mt-2 flex items-center gap-1.5 text-[13px] font-medium" style={d("3.3s")}>
          <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[#34d399]/15 text-[#34d399]">
            <Icon name="check" className="h-[11px] w-[11px]" strokeWidth={2.8} />
          </span>
          {labels.posted}
        </div>
      </div>
    </div>
  );
}

function LinkCard({ labels }: { labels: StoryLabels }) {
  return (
    <div className={corner}>
      <div className={`st-drop w-[232px] p-3.5 ${glass}`} style={d("1.2s")}>
        <div className="text-[12px] text-white/60">{labels.link}</div>
        <div className="mt-1.5 flex h-[34px] items-center overflow-hidden rounded-[10px] bg-[#192136] px-2.5 font-mono text-[12px]">
          <span className="st-type" style={{ animationDelay: "1.7s" }}>tiktok.com/@may.clips/video/7451</span>
        </div>
        <div className="st-in mt-2.5 flex items-center gap-2 text-[13px]" style={d("3s")}>
          <span className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-[#34d399]/15 text-[#34d399]">
            <Icon name="check" className="h-[13px] w-[13px]" strokeWidth={2.8} />
          </span>
          {labels.sent}
        </div>
      </div>
    </div>
  );
}

function ExampleChip({ text }: { text: string }) {
  return <span className="rounded-full bg-white/12 px-2 py-0.5 text-[11px] font-medium text-white/80">{text}</span>;
}

// the clipper dashboard in light mode (same cards and table as /dashboard), drawn at 640x360 and scaled to the tile.
// One 9 s timeline: close on the views card while it counts, pull back to reveal the rest, then the money counts.
const DW = 640;
const DH = 360;
const T = 9;
const cl = (x: number) => Math.min(1, Math.max(0, x));
const seg = (t: number, a: number, b: number) => cl((t - a) / (b - a));
const eo = (x: number) => 1 - Math.pow(1 - x, 3);
const eio = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const rise = (t: number, at: number, dy = 12): React.CSSProperties => {
  const o = eo(seg(t, at, at + 0.5));
  return { opacity: o, transform: `translateY(${(1 - o) * dy}px)` };
};
const CHIPS = [
  { at: 1.1, x: -6, n: "+2.4K" },
  { at: 1.55, x: 92, n: "+5.1K" },
  { at: 2.0, x: 24, n: "+8.7K" },
  { at: 2.45, x: 104, n: "+6.2K" },
  { at: 2.9, x: 44, n: "+3.9K" },
];
const C = { ink: "#0d1630", muted: "#626a88", line: "#e4e7ef", mist: "#f3f5fa", orange: "#c94208", ok: "#047857", wait: "#2563eb" };

function DashScreen({ active, labels }: { active: boolean; labels: StoryLabels }) {
  const wrap = useRef<HTMLDivElement>(null);
  const focus = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(0);
  const [t, setT] = useState(0);
  const [f, setF] = useState({ x: 397, y: 100 }); // centre of the views card on the 640x360 canvas
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setK(e.contentRect.width / DW));
    ro.observe(el);
    const c = focus.current;
    if (c) setF({ x: c.offsetLeft + c.offsetWidth / 2, y: c.offsetTop + c.offsetHeight / 2 });
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    if (!active) return;
    if (reduced()) {
      setT(7);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      setT(((now - t0) / 1000) % T);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active]);

  const vP = eo(seg(t, 0.9, 3.6));
  const v = Math.round(VIEWS_TO * vP);
  const e = Math.floor((VIEWS_TO * eo(seg(t, 5.2, 6.4))) / 1000) * 1000;
  const held = 43_800;
  const earned = 112_000 + e;
  // camera: 2.1x on the views card, easing back to the full page
  const z = eio(seg(t, 3.6, 4.9));
  const S = 2.1 - 1.1 * z;
  const fx = f.x + (DW / 2 - f.x) * z;
  const fy = f.y + (DH / 2 - f.y) * z;
  const out = 1 - seg(t, 8.4, 8.95); // fade out before the loop starts again
  const pop = seg(t, 0.25, 0.75);
  const money = seg(t, 5.2, 5.5) * (1 - seg(t, 6.6, 7.2)); // orange ring on the earned card while the money lands
  const moneyChip = seg(t, 5.3, 5.8);

  const ks = <span className="ml-1 text-[11px] font-semibold" style={{ color: C.muted }}>{labels.ks}</span>;
  const card = "rounded-[14px] border bg-white px-3 py-2.5 shadow-[0_6px_18px_-12px_rgba(13,22,48,0.25)]";
  const rows = [
    { id: 7712001, camp: labels.trailer, views: 61_300, earned: 61_300 },
    { id: 7712002, camp: labels.podKind, views: 48_200, earned: 38_560 },
  ];
  const cols = "grid grid-cols-[1fr_74px_78px_86px] items-center";

  return (
    <div ref={wrap} className="absolute inset-0 overflow-hidden" style={{ background: C.mist }}>
      {/* soft light: one warm glow and one cool one, drifting */}
      <div
        className="absolute h-[70%] w-[55%] rounded-full blur-3xl"
        style={{ background: "#ffa21f", opacity: 0.22, left: `${48 + Math.sin((t / T) * Math.PI * 2) * 6}%`, top: "-25%" }}
      />
      <div
        className="absolute h-[60%] w-[45%] rounded-full blur-3xl"
        style={{ background: "#9db4ff", opacity: 0.2, left: `${-8 + Math.cos((t / T) * Math.PI * 2) * 5}%`, bottom: "-30%" }}
      />
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: DW, height: DH, transform: `scale(${k})` }}>
        <div
          className="absolute inset-0 origin-top-left"
          style={{ transform: `translate(${DW / 2 - S * fx}px, ${DH / 2 - S * fy}px) scale(${S})`, opacity: out, color: C.ink }}
        >
          {/* browser bar */}
          <div className="flex h-[26px] items-center gap-1.5 border-b bg-white/80 px-3" style={{ borderColor: C.line, opacity: seg(t, 3.7, 4.3) }}>
            <span className="h-2 w-2 rounded-full bg-[#ff5f57]/70" />
            <span className="h-2 w-2 rounded-full bg-[#febc2e]/70" />
            <span className="h-2 w-2 rounded-full bg-[#28c840]/70" />
            <span className="mx-auto rounded-full px-3 py-0.5 font-mono text-[10px]" style={{ background: C.mist, color: C.muted }}>
              shalclip.com/dashboard
            </span>
          </div>
          <div className="space-y-3 px-4 pt-3">
            <div className="flex items-center justify-between" style={rise(t, 4.0, 8)}>
              <span className="text-[17px] font-semibold tracking-tight">{labels.dash}</span>
              <span className="flex items-center gap-2 text-[12px]">
                <span className="flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold text-white [background:var(--grad)]">M</span>
                @may.clips
                <span className="rounded-full px-2 py-0.5 text-[10px] font-medium" style={{ background: C.mist, color: C.muted }}>{labels.example}</span>
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              <div className={card} style={{ borderColor: C.line, ...rise(t, 4.15) }}>
                <div className="flex items-baseline font-mono text-[17px] font-semibold tabular-nums">{fmt(earned - held)}{ks}</div>
                <div className="mt-0.5 truncate text-[11px]" style={{ color: C.muted }}>{labels.balance}</div>
              </div>
              <div className={card} style={{ borderColor: C.line, ...rise(t, 4.3) }}>
                <div className="flex items-baseline font-mono text-[17px] font-semibold tabular-nums">{fmt(held)}{ks}</div>
                <div className="mt-0.5 truncate text-[11px]" style={{ color: C.muted }}>{labels.onHold}</div>
              </div>
              {/* the views card: the opening close-up */}
              <div
                ref={focus}
                className={`${card} relative`}
                style={{ borderColor: C.line, opacity: pop, transform: `scale(${0.9 + 0.1 * eo(pop)})` }}
              >
                {CHIPS.map((c) => {
                  const q = seg(t, c.at, c.at + 1.1);
                  if (q <= 0 || q >= 1) return null;
                  return (
                    <span
                      key={c.at}
                      className="absolute top-0 flex items-center gap-0.5 rounded-full border bg-white px-1.5 py-px font-mono text-[7px] font-semibold shadow-sm"
                      style={{
                        left: c.x,
                        borderColor: C.line,
                        color: C.ok,
                        opacity: q < 0.2 ? q / 0.2 : 1 - (q - 0.2) / 0.8,
                        transform: `translateY(${-8 - eo(q) * 26}px)`,
                      }}
                    >
                      <Icon name="eye" className="h-[7px] w-[7px]" />
                      {c.n}
                    </span>
                  );
                })}
                <div className="flex items-end justify-between gap-1">
                  <div className="font-mono text-[17px] font-semibold tabular-nums">{fmt(149_000 + v)}</div>
                  <svg viewBox="0 0 100 40" className="mb-1 h-[16px] w-[38px] overflow-visible" aria-hidden>
                    <path
                      d="M0 36 L14 33 L26 34 L38 27 L50 28 L62 19 L74 15 L86 8 L100 3"
                      fill="none"
                      stroke={C.orange}
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      pathLength={1}
                      strokeDasharray="1"
                      strokeDashoffset={1 - vP}
                    />
                  </svg>
                </div>
                <div className="mt-0.5 flex items-center justify-between text-[11px]" style={{ color: C.muted }}>
                  <span className="flex items-center gap-1">
                    <Icon name="eye" className="h-[10px] w-[10px]" />
                    {labels.viewsShort}
                  </span>
                  <span className="font-mono font-semibold" style={{ color: C.ok, opacity: v > 0 ? 1 : 0 }}>+{fmt(v)}</span>
                </div>
              </div>
              <div
                className={`${card} relative`}
                style={{
                  borderColor: money > 0 ? `rgba(201,66,8,${0.5 * money})` : C.line,
                  boxShadow: `0 0 0 ${3 * money}px rgba(245,104,15,${0.18 * money}), 0 6px 18px -12px rgba(13,22,48,0.25)`,
                  ...rise(t, 4.45),
                }}
              >
                <span
                  className="absolute -top-2 right-2 rounded-full px-1.5 py-px font-mono text-[8px] font-semibold text-white [background:var(--grad)]"
                  style={{ opacity: moneyChip * (1 - seg(t, 7.4, 7.9)), transform: `translateY(${-10 * eo(moneyChip)}px) scale(${0.8 + 0.2 * eo(moneyChip)})` }}
                >
                  +{fmt(VIEWS_TO)} {labels.ks}
                </span>
                <div className="flex items-baseline font-mono text-[17px] font-semibold tabular-nums" style={{ color: C.orange }}>
                  {fmt(earned)}
                  {ks}
                </div>
                <div className="mt-0.5 truncate text-[11px]" style={{ color: C.muted }}>{labels.earned}</div>
              </div>
            </div>
            <div className={`${card} px-3.5 py-3`} style={{ borderColor: C.line, ...rise(t, 4.6, 16) }}>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[14px] font-bold">{labels.clipsH}</span>
                <span className="flex items-center gap-1.5 text-[11px]" style={{ color: C.wait }}>
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: C.wait, opacity: 0.4 + 0.6 * Math.abs(Math.sin(t * 3)) }} />
                  {labels.checking}
                </span>
              </div>
              <div className={`${cols} border-b pb-1 text-[10px]`} style={{ borderColor: C.line, color: C.muted }}>
                <span>Clip</span>
                <span>{labels.statusH}</span>
                <span className="text-right">{labels.viewsShort}</span>
                <span className="text-right">{labels.earned}</span>
              </div>
              {[{ id: 7712042, camp: labels.pod, views: v, earned: e, hot: true }, ...rows].map((r, i) => (
                <div
                  key={r.id}
                  className={`${cols} border-b py-1.5 last:border-0 ${"hot" in r ? "-mx-2 rounded-[8px] px-2" : ""}`}
                  style={{ borderColor: C.line, background: "hot" in r ? "rgba(245,104,15,0.07)" : undefined, ...rise(t, 4.8 + i * 0.12, 10) }}
                >
                  <span className="min-w-0">
                    <span className="block truncate font-mono text-[11px]" style={{ color: C.orange }}>tiktok.com/@may.clips/video/{r.id}</span>
                    <span className="block truncate text-[10px]" style={{ color: C.muted }}>{r.camp} · TikTok</span>
                  </span>
                  <span>
                    <span className="inline-flex rounded-full border px-2 py-px text-[10px] font-semibold" style={{ borderColor: "rgba(4,120,87,0.35)", color: C.ok }}>
                      {labels.approved}
                    </span>
                  </span>
                  <span className="text-right font-mono text-[12px] tabular-nums">{fmt(r.views)}</span>
                  <span className="text-right font-mono text-[12px] font-semibold tabular-nums" style={{ color: C.orange }}>{fmt(r.earned)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PaidNotice({ labels }: { labels: StoryLabels }) {
  return (
    <div className={cornerTR}>
      <div className={`st-drop w-[256px] p-3 ${glass}`} style={d("3.6s")}>
        <div className="flex gap-2.5">
          <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[10px] bg-[#1d4ed8]">
            <Icon name="card" className="h-[18px] w-[18px]" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex justify-between text-[12px] text-white/65">
              <span className="font-semibold text-white">KBZPay</span>
              {labels.now}
            </span>
            <span className="mt-0.5 block text-[14px] font-semibold leading-snug">{labels.notif}</span>
          </span>
        </div>
        <div className="mt-2 flex justify-end">
          <ExampleChip text={labels.example} />
        </div>
      </div>
    </div>
  );
}
