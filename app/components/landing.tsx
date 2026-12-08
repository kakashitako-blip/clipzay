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
            <div className="flex items-center gap-1.5 pt-1.5 font-mono text-[11px] tracking-[0.08em] text-white/50">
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
          <div className="flex items-center gap-1.5 text-[11px] text-white/60">
            <span className="h-1.5 w-1.5 rounded-full bg-[#25f4ee]" />
            {labels.podKind}
          </div>
          <div className="mt-0.5 truncate text-[13px] font-semibold leading-snug">{labels.pod}</div>
          <div className="mt-0.5 font-mono text-[12px] text-[#ff8a3d]">{labels.rate1}</div>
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
        <div className="flex items-center gap-1.5 text-[11px] text-white/70">
          <span className="h-1.5 w-1.5 rounded-full bg-[#25f4ee]" />
          {labels.posting}
        </div>
        <div className="mt-2 h-[3px] overflow-hidden rounded-full bg-white/10">
          <div className="st-bar h-full rounded-full [background:var(--grad)]" style={d("1.4s")} />
        </div>
        <div className="st-in mt-2 flex items-center gap-1.5 text-[12px] font-medium" style={d("3.3s")}>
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
        <div className="text-[11px] text-white/60">{labels.link}</div>
        <div className="mt-1.5 flex h-[34px] items-center overflow-hidden rounded-[10px] bg-[#192136] px-2.5 font-mono text-[11px]">
          <span className="st-type" style={{ animationDelay: "1.7s" }}>tiktok.com/@may.clips/video/7451</span>
        </div>
        <div className="st-in mt-2.5 flex items-center gap-2 text-[12px]" style={d("3s")}>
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
  return <span className="rounded-full bg-white/12 px-2 py-0.5 text-[10px] font-medium text-white/80">{text}</span>;
}

// the real clipper dashboard (same cards and table as /dashboard, dark theme), drawn at 640x360 and scaled to the tile
const DW = 640;
function DashScreen({ active, labels }: { active: boolean; labels: StoryLabels }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(0);
  const [p, setP] = useState(0);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setK(e.contentRect.width / DW));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const [cycle, setCycle] = useState(0); // loops like the video tiles: count up, hold, start again
  useEffect(() => {
    if (!active) return;
    if (reduced()) {
      setP(1);
      return;
    }
    let raf = 0;
    let hold = 0;
    setP(0);
    const t0 = performance.now() + 900;
    const tick = (now: number) => {
      const q = Math.min(1, Math.max(0, (now - t0) / 4200));
      setP(1 - Math.pow(1 - q, 2));
      if (q < 1) raf = requestAnimationFrame(tick);
      else hold = window.setTimeout(() => setCycle((c) => c + 1), 2600);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(hold);
    };
  }, [active, cycle]);
  const v = Math.round(VIEWS_TO * p);
  const e = Math.floor(v / 1000) * 1000;
  const held = 43_800;
  const views = 149_000 + v;
  const earned = 112_000 + e;
  const ks = <span className="ml-1 text-[10px] font-semibold text-[#8f98b5]">{labels.ks}</span>;
  const stat = (label: string, val: React.ReactNode, extra?: React.ReactNode) => (
    <div className="rounded-[14px] border border-[#243049] bg-[#111829] px-3 py-2.5">
      <div className="flex items-baseline font-mono text-[17px] font-semibold tabular-nums text-[#e8ecf6]">{val}</div>
      <div className="mt-0.5 flex items-center justify-between text-[10px] text-[#8f98b5]">
        {label}
        {extra}
      </div>
    </div>
  );
  const rows = [
    { id: 7712001, camp: labels.trailer, views: 61_300, earned: 61_300 },
    { id: 7712002, camp: labels.podKind, views: 48_200, earned: 38_560 },
  ];
  return (
    <div ref={wrap} className="absolute inset-0 overflow-hidden bg-[#05080f]">
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: DW, height: DW * 0.5625, transform: `scale(${k})` }}>
        {/* browser bar */}
        <div className="flex h-[26px] items-center gap-1.5 border-b border-[#243049] bg-[#111829] px-3">
          <span className="h-2 w-2 rounded-full bg-white/15" />
          <span className="h-2 w-2 rounded-full bg-white/15" />
          <span className="h-2 w-2 rounded-full bg-white/15" />
          <span className="mx-auto rounded-full bg-[#192136] px-3 py-0.5 font-mono text-[9px] text-[#8f98b5]">shalclip.com/dashboard</span>
        </div>
        <div key={cycle} className="dash-cam space-y-3 bg-[#0a0f1e] px-4 pb-4 pt-3" style={{ height: DW * 0.5625 - 26 }}>
          <div className="flex items-center justify-between">
            <span className="text-[17px] font-semibold tracking-tight text-[#e8ecf6]">{labels.dash}</span>
            <span className="flex items-center gap-2 text-[11px] text-[#e8ecf6]">
              <span className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white [background:var(--grad)]">M</span>
              @may.clips
              <ExampleChip text={labels.example} />
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {stat(labels.balance, <>{fmt(earned - held)}{ks}</>)}
            {stat(labels.onHold, <>{fmt(held)}{ks}</>)}
            {stat(
              labels.viewsShort,
              fmt(views),
              <span className="font-mono font-semibold text-[#34d399]" style={{ opacity: p > 0 ? 1 : 0 }}>+{fmt(v)}</span>,
            )}
            {stat(labels.earned, <span className="text-[#ff8a3d]">{fmt(earned)}{ks}</span>)}
          </div>
          <div className="rounded-[14px] border border-[#243049] bg-[#111829] px-3.5 py-3">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[13px] font-bold text-[#e8ecf6]">{labels.clipsH}</span>
              <span className="flex items-center gap-1.5 text-[10px] text-[#8fb3ff]">
                <span className="relative flex h-1.5 w-1.5">
                  {p < 1 && <span className="absolute inset-0 animate-ping rounded-full bg-[#8fb3ff]" />}
                  <span className="h-1.5 w-1.5 rounded-full bg-[#8fb3ff]" />
                </span>
                {labels.checking}
              </span>
            </div>
            <div className="grid grid-cols-[1fr_74px_78px_86px] border-b border-[#243049] pb-1 text-[9px] text-[#8f98b5]">
              <span>Clip</span>
              <span>{labels.statusH}</span>
              <span className="text-right">{labels.viewsShort}</span>
              <span className="text-right">{labels.earned}</span>
            </div>
            {[{ id: 7712042, camp: labels.pod, views: v, earned: e, hot: true }, ...rows].map((r) => (
              <div
                key={r.id}
                className={`grid grid-cols-[1fr_74px_78px_86px] items-center border-b border-[#243049] py-1.5 last:border-0 ${"hot" in r ? "st-drop -mx-2 rounded-[8px] bg-[#ff8a3d]/[.07] px-2" : ""}`}
                style={"hot" in r ? d("250ms") : undefined}
              >
                <span className="min-w-0">
                  <span className="block truncate font-mono text-[10px] text-[#ff8a3d]">tiktok.com/@may.clips/video/{r.id}</span>
                  <span className="block truncate text-[9px] text-[#8f98b5]">{r.camp} · TikTok</span>
                </span>
                <span>
                  <span className="inline-flex rounded-full border border-[#34d399]/40 px-2 py-px text-[9px] font-semibold text-[#34d399]">{labels.approved}</span>
                </span>
                <span className="text-right font-mono text-[11px] tabular-nums text-[#e8ecf6]">{fmt(r.views)}</span>
                <span className="text-right font-mono text-[11px] tabular-nums text-[#ff8a3d]">{fmt(r.earned)}</span>
              </div>
            ))}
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
            <span className="flex justify-between text-[11px] text-white/65">
              <span className="font-semibold text-white">KBZPay</span>
              {labels.now}
            </span>
            <span className="mt-0.5 block text-[13px] font-semibold leading-snug">{labels.notif}</span>
          </span>
        </div>
        <div className="mt-2 flex justify-end">
          <ExampleChip text={labels.example} />
        </div>
      </div>
    </div>
  );
}
