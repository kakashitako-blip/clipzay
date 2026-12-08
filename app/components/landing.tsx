"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";

const reduced = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

/* ---------------------------------------------------------------- hero: what you can clip */
export type HeroClip = { video: string; poster: string; caps?: string[]; badge?: HeroBadge };
export type HeroKind = { label: string; clips: HeroClip[] };

/** Left: the kinds of video. Right: four clips of the picked kind, edge to edge like one video cut
 *  into four, no captions (owner, 2026-12-08). Only the picked kind's four clips load. */
// Hero clip overlays: each clip carries ONE small glass card, and the four clips of a tab get four different kinds
// (caption / live views / earnings / TikTok link) in different corners, so the strip never reads as four copies.
// Captions follow MOTION.md "calm": one block per phrase, fade-up 300 ms, 150 ms fade out, one key word highlighted.
export type HeroBadge =
  | { type: "cap"; pos: BadgePos }
  | { type: "views"; pos: BadgePos; n: number }
  | { type: "earn"; pos: BadgePos; ks: string }
  | { type: "link"; pos: BadgePos; url: string };
type BadgePos = "tl" | "tr" | "bl" | "br" | "b";
export type HeroLabels = { views: string; earned: string; paid: string; link: string; sent: string; note: string };

const glassSm = "rounded-[12px] border border-white/15 bg-[#111829]/55 text-white backdrop-blur-xl shadow-[0_18px_50px_-18px_rgba(0,0,0,0.7)]";
const badgeAt: Record<BadgePos, string> = {
  tl: "left-2.5 top-2.5 origin-top-left lg:left-4 lg:top-4",
  tr: "right-2.5 top-2.5 origin-top-right lg:right-4 lg:top-4",
  bl: "left-2.5 bottom-2.5 origin-bottom-left lg:left-4 lg:bottom-4",
  br: "right-2.5 bottom-2.5 origin-bottom-right lg:right-4 lg:bottom-4",
  b: "inset-x-[7%] bottom-[8%] flex justify-center",
};
const compact = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}K` : `${Math.round(n)}`);

function Check({ size = 20 }: { size?: number }) {
  return (
    <span className="flex shrink-0 items-center justify-center rounded-full bg-[#34d399]/15 text-[#34d399]" style={{ width: size, height: size }}>
      <Icon name="check" className="h-[60%] w-[60%]" strokeWidth={2.8} />
    </span>
  );
}

function ClipView({ clip, labels }: { clip: HeroClip; labels: HeroLabels }) {
  const vid = useRef<HTMLVideoElement>(null);
  const [st, setSt] = useState({ i: 0, out: false, p: 0 });
  const caps = clip.caps ?? [];
  const badge = clip.badge;
  useEffect(() => {
    const v = vid.current;
    if (!v) return;
    let raf = 0;
    const tick = () => {
      const d = v.duration;
      if (d > 0) {
        const n = Math.max(1, caps.length);
        const seg = d / n;
        const i = Math.min(n - 1, Math.floor(v.currentTime / seg));
        const out = caps.length > 1 && v.currentTime - i * seg > seg - 0.15; // last 150 ms of a phrase: fade out
        const p = Math.round((v.currentTime / d) * 50) / 50; // loop progress, in 2% steps, drives the view counter
        setSt((o) => (o.i === i && o.out === out && o.p === p ? o : { i, out, p }));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [caps.length]);

  let card: React.ReactNode = null;
  if (badge?.type === "cap" && caps[st.i]) {
    card = (
      <p key={st.i} className={`cap-in max-w-full px-3 py-1.5 text-center text-[12px] font-bold leading-[1.7] transition-opacity duration-150 sm:text-[13px] lg:text-[clamp(13px,1.1vw,17px)] ${glassSm} ${st.out ? "opacity-0" : ""}`}>
        {caps[st.i].split(/(\[[^\]]+\])/).filter(Boolean).map((part, j) =>
          part.startsWith("[") ? (
            <span key={j} className="whitespace-nowrap text-[#ffa463]">{part.slice(1, -1)}</span>
          ) : (
            // Chrome splits Burmese inside words; keep each space-separated word whole
            part.split(/(\s+)/).map((w, k) => (/^\s*$/.test(w) ? w : <span key={`${j}-${k}`} className="whitespace-nowrap">{w}</span>))
          ),
        )}
      </p>
    );
  } else if (badge?.type === "views") {
    card = (
      <div className={`cap-in px-3 py-2 ${glassSm}`} style={{ animationDelay: "350ms" }}>
        <div className="flex items-center gap-1.5 text-[11px] text-white/65">
          <span className="h-1.5 w-1.5 rounded-full bg-[#25f4ee]" />
          TikTok · {labels.views}
        </div>
        <div className="mt-0.5 font-mono text-[18px] font-semibold tabular-nums leading-tight lg:text-[20px]">{compact(badge.n * (0.55 + 0.45 * st.p))}</div>
      </div>
    );
  } else if (badge?.type === "earn") {
    card = (
      <div className={`cap-in flex items-center gap-2.5 px-3 py-2 ${glassSm}`} style={{ animationDelay: "350ms" }}>
        <div>
          <div className="text-[11px] text-white/65">{labels.earned}</div>
          <div className="whitespace-nowrap font-mono text-[15px] font-semibold leading-tight text-[#ff8a3d] lg:text-[18px]">{badge.ks} Ks</div>
        </div>
        <span className="flex items-center gap-1 rounded-full bg-[#34d399]/15 p-0.5 text-[11px] text-[#6ee7b7] sm:pr-2">
          <Check size={16} />
          <span className="whitespace-nowrap max-sm:hidden">{labels.paid}</span>
        </span>
      </div>
    );
  } else if (badge?.type === "link") {
    card = (
      <div className={`cap-in w-[190px] p-2.5 lg:w-[210px] ${glassSm}`} style={{ animationDelay: "350ms" }}>
        <div className="text-[11px] text-white/60">{labels.link}</div>
        <div className="mt-1 flex h-[28px] items-center overflow-hidden whitespace-nowrap rounded-[8px] bg-[#192136] px-2 font-mono text-[11px]">{badge.url}</div>
        <div className="mt-1.5 flex items-center gap-1.5 text-[12px]">
          <Check size={18} />
          {labels.sent}
        </div>
      </div>
    );
  }
  return (
    <>
      <video ref={vid} src={clip.video} poster={clip.poster} autoPlay muted loop playsInline preload="auto" className="h-full w-full object-cover" />
      {card && (
        <div aria-hidden className={`pointer-events-none absolute max-sm:scale-[.82] ${badge ? badgeAt[badge.pos] : ""}`}>
          {card}
        </div>
      )}
    </>
  );
}

export function HeroKinds({ heading, items, labels }: { heading: string; items: HeroKind[]; labels: HeroLabels }) {
  const [on, setOn] = useState(0);
  const clips = items[on].clips;
  // one white chip that glides to the picked tab (MOTION.md carousel move: 500 ms ease-move, here 320 ms for a small hop)
  const list = useRef<HTMLDivElement>(null);
  const btns = useRef<(HTMLButtonElement | null)[]>([]);
  const [pill, setPill] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  useEffect(() => {
    const place = () => {
      const b = btns.current[on];
      if (b) setPill({ x: b.offsetLeft, y: b.offsetTop, w: b.offsetWidth, h: b.offsetHeight });
    };
    place();
    addEventListener("resize", place);
    return () => removeEventListener("resize", place);
  }, [on]);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 pt-8 lg:grid-cols-[180px_minmax(0,1fr)] lg:gap-8">
      <div>
        <div className="flex items-center gap-2.5 text-[15px] font-semibold text-white"><span className="h-2.5 w-2.5 bg-white/40" />{heading}</div>
        <div ref={list} role="tablist" className="relative -mx-5 mt-4 flex gap-1.5 overflow-x-auto px-5 pb-1 lg:mx-0 lg:mt-6 lg:flex-col lg:items-start lg:overflow-visible lg:px-0">
          {pill && (
            <span aria-hidden className="absolute left-0 top-0 bg-white transition-[transform,width,height] duration-300 ease-[cubic-bezier(.2,.8,.2,1)]"
              style={{ transform: `translate(${pill.x}px, ${pill.y}px)`, width: pill.w, height: pill.h }} />
          )}
          {items.map((x, i) => (
            <button key={x.label} ref={(el) => { btns.current[i] = el; }} type="button" role="tab" aria-selected={on === i} onClick={() => setOn(i)}
              className={`press relative shrink-0 px-3 py-1.5 text-[15px] transition-[color,background-color,translate] duration-200 focus-visible:outline-white/60 ${
                on === i ? `${pill ? "" : "bg-white "}font-semibold text-[#0d1630]` : "bg-white/[0.07] text-white/70 hover:bg-white/[0.14] hover:text-white lg:hover:translate-x-1"
              }`}>{x.label}</button>
          ))}
        </div>
      </div>
      {/* hover: the clip under the cursor pops forward, the others step back */}
      <div className="group/strip -mx-5 flex snap-x snap-mandatory overflow-x-auto sm:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible">
        {clips.map((c, i) => (
          <div key={`${on}-${i}`} className="clip-pop relative aspect-[4/5] w-[46%] shrink-0 snap-start sm:w-[30%] lg:w-auto">
            <div className="clip-in h-full w-full overflow-hidden bg-white/5" style={{ animationDelay: `${i * 70}ms` }}>
              <ClipView clip={c} labels={labels} />
            </div>
          </div>
        ))}
        <p className="col-span-4 mt-3 hidden text-[12px] text-white/50 lg:block">{labels.note}</p>
      </div>
      <p className="-mt-3 text-[12px] text-white/50 lg:hidden">{labels.note}</p>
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
    <div ref={box} className="pm @container relative aspect-video overflow-hidden bg-[#0a0f1e] text-left text-white" aria-hidden>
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
const glass = "pop rounded-[14px] border border-white/15 bg-[#111829]/60 backdrop-blur-xl shadow-[0_18px_50px_-18px_rgba(0,0,0,0.7)]";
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
