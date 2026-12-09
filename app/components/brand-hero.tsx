"use client";
// Brands hero visual (2026-12-09): one campaign fanning out into many clips, with the campaign's live numbers.
// Night stage (look A): phone-shaped clip cards leaning a few degrees, an opaque panel in front. Counts up once when seen.
import { useEffect, useRef, useState } from "react";

export type LiveLabels = { live: string; views: string; clips: string; spent: string; ks: string };

const CARDS = [
  { src: "/hero-cards/travel-vlogger.webp", views: "21.4K", rot: -14, x: -46, y: 26 },
  { src: "/hero-cards/talk-podcast.webp", views: "38.9K", rot: -7, x: -23, y: 8 },
  { src: "/hero-cards/mlbb-streamer.webp", views: "96.1K", rot: 0, x: 0, y: 0 },
  { src: "/hero-cards/reality-show.webp", views: "52.7K", rot: 7, x: 23, y: 8 },
  { src: "/hero-cards/movie-trailer.webp", views: "44.3K", rot: 14, x: 46, y: 26 },
];

const DUR = 1800;
const easeOut = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

export function CampaignLive({ views, clips, spent, pool, labels }: { views: number; clips: number; spent: number; pool: number; labels: LiveLabels }) {
  const box = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(0); // 0 → 1 count-up progress
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setSeen(true); setP(1); return; }
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      setSeen(true);
      const t0 = performance.now() + 450; // let the cards land first
      const tick = (now: number) => {
        const x = (now - t0) / DUR;
        setP(easeOut(x));
        if (x < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.3 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, []);

  const ease = "ease-[cubic-bezier(.16,1,.3,1)]";

  return (
    <div ref={box} className="relative mx-auto h-[380px] w-full max-w-[620px] [--s:1.6] sm:h-[460px] sm:[--s:2.6] lg:h-[520px] xl:[--s:3]">
      {/* the fan of clips */}
      <div className="absolute inset-x-0 top-0 h-[300px] sm:h-[360px] lg:h-[400px]">
        {CARDS.map((c, i) => (
          <div
            key={c.src}
            className={`absolute left-1/2 top-0 w-[30%] max-w-[150px] transition-[opacity,translate,rotate] duration-700 ${ease} ${seen ? "opacity-100" : "opacity-0"}`}
            style={{
              translate: seen ? `calc(-50% + ${c.x}% * var(--s)) ${c.y}px` : "-50% 40px",
              rotate: seen ? `${c.rot}deg` : "0deg",
              transitionDelay: `${[160, 80, 0, 80, 160][i]}ms`,
              zIndex: 10 - Math.abs(i - 2),
            }}
          >
            <div className="relative aspect-[9/16] overflow-hidden rounded-[26px] bg-[#111829] shadow-[0_18px_50px_-18px_rgba(0,0,0,.9)] ring-1 ring-white/15">
              <img src={c.src} alt="" className="h-full w-full object-cover" />
              <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/75 to-transparent" />
              <div className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5 font-mono text-[11px] font-semibold text-white sm:text-xs">
                <span className="size-1.5 rounded-full bg-[#25F4EE]" />
                {c.views}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* the campaign's numbers */}
      <div
        className={`absolute inset-x-2 bottom-0 z-20 rounded-[22px] bg-[#111829] p-5 shadow-[0_18px_50px_-18px_rgba(0,0,0,.9)] ring-1 ring-white/12 transition-[opacity,translate] duration-700 ${ease} sm:inset-x-8 sm:p-6 ${seen ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"}`}
        style={{ transitionDelay: "260ms" }}
      >
        <div className="flex items-center gap-2 text-[13px] text-white/60">
          <span className="relative flex size-2">
            <span className="absolute inset-0 animate-ping rounded-full bg-[#34D399]/60 motion-reduce:hidden" />
            <span className="relative size-2 rounded-full bg-[#34D399]" />
          </span>
          {labels.live}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-4">
          <div>
            <div className="font-mono text-[26px] font-semibold leading-none tracking-tight text-white tabular-nums sm:text-[30px]">{fmt(views * p)}</div>
            <div className="mt-1.5 text-[12px] text-white/55">{labels.views}</div>
          </div>
          <div>
            <div className="font-mono text-[26px] font-semibold leading-none tracking-tight text-white tabular-nums sm:text-[30px]">{fmt(clips * p)}</div>
            <div className="mt-1.5 text-[12px] text-white/55">{labels.clips}</div>
          </div>
        </div>
        <div className="mt-5">
          <div className="flex items-baseline justify-between gap-3 text-[12px] text-white/55">
            <span>{labels.spent}</span>
            <span className="font-mono tabular-nums">
              <span className="text-[#FF8A3D]">{fmt(spent * p)}</span> / {fmt(pool)} {labels.ks}
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-[linear-gradient(90deg_in_oklch,#FFA21F,#EF4A0D)]" style={{ width: `${(spent / pool) * 100 * p}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
}
