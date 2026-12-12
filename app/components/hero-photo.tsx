"use client";
// Hero block: one cinematic photo (AI, a fictional person; 2026-12-12 owner picked the night tea-shop clipper, poster details,
// no big type) and a payout story told by three tilted glass cards: clip approved, views count up, then the payout.
import { Fragment, useEffect, useRef, useState } from "react";

export type PKind = {
  label: string;
  views: number;
  rate: number;
  poster: string;
};
export type PLabels = {
  line1: string;
  line2: string;
  approved: string;
  clipOf: string; // "{k} clip · TikTok"
  views: string;
  viewsSub: string;
  payout: string;
  payoutSub: string;
};

const PER = 7000;
const AT = { a: 500, b: 1400, c: 2900, out: PER - 450 };
const COUNT = [1500, 2700];
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
const easeOut = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

function useClock() {
  const box = useRef<HTMLDivElement>(null);
  const [st, setSt] = useState({ i: 0, t: AT.c + 400 });
  useEffect(() => {
    const freeze =
      process.env.NODE_ENV === "production"
        ? null
        : new URLSearchParams(location.search).get("t"); // dev screenshots: ?t=ms pins one moment
    if (freeze !== null) {
      setSt({ i: 0, t: +freeze });
      return;
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0,
      seen = false,
      i = 0,
      start = performance.now(),
      pausedAt = 0;
    const tick = (now: number) => {
      let t = now - start;
      if (t >= PER) {
        start = now;
        t = 0;
        i += 1;
      }
      const q = Math.floor(t / 33) * 33;
      setSt((o) => (o.i === i && o.t === q ? o : { i, t: q }));
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => {
      const was = seen;
      seen = e.isIntersecting;
      if (seen && !was) {
        if (pausedAt) start += performance.now() - pausedAt;
        pausedAt = 0;
        raf = requestAnimationFrame(tick);
      }
      if (!seen && was) {
        pausedAt = performance.now();
        cancelAnimationFrame(raf);
      }
    });
    setSt({ i: 0, t: 0 });
    if (box.current) io.observe(box.current);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);
  return { box, ...st };
}

// Chrome breaks Burmese inside words; keep each space-separated word whole.
const NoBreak = ({ text }: { text: string }) => (
  <>
    {text.split(" ").map((w, j) => (
      <Fragment key={j}>
        {j ? " " : ""}
        <span className="whitespace-nowrap">{w}</span>
      </Fragment>
    ))}
  </>
);

const glass =
  "rounded-[22px] bg-[#0b1226]/55 ring-1 ring-white/15 backdrop-blur-xl shadow-[0_18px_50px_-18px_rgba(0,0,0,.8)]";

function Card({
  on,
  out,
  big,
  children,
}: {
  on: boolean;
  out: boolean;
  big?: boolean;
  children: React.ReactNode;
}) {
  const shown = on && !out;
  return (
    <div
      className={`${glass} flex items-center gap-3 transition-[opacity,translate,scale] ${big ? "px-4 py-4 sm:px-5" : "px-3.5 py-3"} ${
        shown
          ? "translate-y-0 scale-100 opacity-100 duration-500 ease-[cubic-bezier(.16,1,.3,1)]"
          : `${out ? "duration-300" : "duration-0"} translate-y-3 ${big ? "scale-[.96]" : ""} opacity-0`
      }`}
    >
      {children}
    </div>
  );
}

export function PayoutScene({
  img,
  pos,
  mobilePos,
  flip,
  items,
  labels,
}: {
  img: string;
  pos: string;
  mobilePos: string;
  flip?: boolean;
  items: PKind[];
  labels: PLabels;
}) {
  const { box, i, t } = useClock();
  const k = items[i % items.length];
  const out = t >= AT.out;
  const views = k.views * easeOut((t - COUNT[0]) / (COUNT[1] - COUNT[0]));
  const pay = Math.round((k.views / 1000) * k.rate);
  const checkOn = t >= AT.c + 250;

  return (
    <div
      ref={box}
      className="relative mt-10 overflow-hidden rounded-[26px] bg-night ring-1 ring-white/10 lg:mt-12"
    >
      <div className="relative aspect-[9/15] sm:aspect-[16/10] lg:aspect-[21/9]">
        {/* photo, slow drift */}
        <div className={`absolute inset-0 ${flip ? "-scale-x-100" : ""}`}>
          <img
            src={img}
            alt=""
            className="h-full w-full animate-[kb_22s_ease-in-out_infinite_alternate] object-cover [object-position:var(--mp)] sm:[object-position:var(--p)]"
            style={{ ["--p" as string]: pos, ["--mp" as string]: mobilePos }}
          />
        </div>
        {/* legibility: night from the left (desktop) / from the bottom (phone) */}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(5,8,15,.8)_0%,rgba(5,8,15,.35)_22%,transparent_36%,transparent_44%,rgba(5,8,15,.92)_78%)] sm:bg-[linear-gradient(90deg,rgba(5,8,15,.94)_0%,rgba(5,8,15,.72)_34%,rgba(5,8,15,.1)_62%,transparent_80%),linear-gradient(0deg,rgba(5,8,15,.55),transparent_35%)]" />

        {/* words */}
        <div className="absolute inset-x-0 top-0 p-6 sm:inset-y-0 sm:right-auto sm:flex sm:max-w-[42%] lg:max-w-[38%] sm:flex-col sm:justify-center sm:p-10 lg:p-14">
          <p className="text-balance text-[28px] font-bold leading-[1.25] tracking-[-0.02em] text-white sm:text-4xl lg:leading-[1.2] xl:text-5xl">
            <NoBreak text={labels.line1} />
            <br />
            <span className="text-white/70">
              <NoBreak text={labels.line2} />
            </span>
          </p>
          <ul className="mt-5 hidden flex-wrap gap-x-4 gap-y-1 text-[14px] sm:flex">
            {items.map((x, j) => (
              <li
                key={x.label}
                className={`transition-colors duration-300 ${j === i % items.length ? "text-white" : "text-white/35"}`}
              >
                {x.label}
              </li>
            ))}
          </ul>
        </div>

        {/* poster details, desktop only */}
        <div aria-hidden className="pointer-events-none hidden sm:block">
          <p className="absolute right-[3%] top-[6%] text-right font-mono text-[12px] leading-relaxed tracking-[.12em] text-white/75 [text-shadow:0_1px_10px_rgba(5,8,15,.9)]">
            VOL. 01
            <br />
            CLIP · POST · GET PAID
          </p>
          <span className="absolute left-[44%] top-[10%] text-3xl font-light leading-none text-white/80">
            +
          </span>
          <p className="absolute bottom-[8%] right-[1.3%] font-mono text-[11px] tracking-[.22em] text-white/55 [writing-mode:vertical-rl]">
            SHALCLIP.COM
          </p>
        </div>

        {/* the payout story */}
        <div className="absolute inset-x-4 bottom-4 flex flex-col gap-2.5 sm:inset-x-auto sm:bottom-[7%] sm:right-[4%] sm:w-[280px] sm:-rotate-[2.5deg] lg:w-[300px]">
          {/* phones show only the payout card, so the phone in her hand stays clear */}
          <div className="hidden sm:contents">
            <Card on={t >= AT.a} out={out}>
              <img
                src={k.poster}
                alt=""
                className="h-12 w-9 shrink-0 rounded-lg object-cover"
              />
              <div className="min-w-0">
                <div className="text-[14px] font-bold text-white">
                  {labels.approved}
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 text-[12px] text-white/60">
                  <span className="size-1.5 shrink-0 rounded-full bg-[#25F4EE]" />
                  <span className="truncate">
                    {labels.clipOf.replace("{k}", k.label)}
                  </span>
                </div>
              </div>
              <span className="ml-auto size-2 shrink-0 rounded-full bg-[#34D399]" />
            </Card>

            <Card on={t >= AT.b} out={out}>
              <div className="min-w-0">
                <div className="font-mono text-[22px] font-semibold leading-none tracking-tight text-white tabular-nums">
                  {fmt(views)}{" "}
                  <span className="text-[13px] font-normal text-white/60">
                    {labels.views}
                  </span>
                </div>
                <div className="mt-1.5 text-[12px] text-white/60">
                  {labels.viewsSub}
                </div>
              </div>
              <div className="ml-auto flex h-8 items-end gap-[3px]">
                {[0.35, 0.5, 0.42, 0.7, 0.62, 0.9, 1].map((h, j) => (
                  <span
                    key={j}
                    className="w-[4px] rounded-full bg-white/70 transition-[height] duration-500 ease-[cubic-bezier(.16,1,.3,1)]"
                    style={{
                      height: `${Math.max(12, h * 100 * easeOut((t - COUNT[0] - j * 120) / 900))}%`,
                    }}
                  />
                ))}
              </div>
            </Card>
          </div>

          <Card on={t >= AT.c} out={out} big>
            <span
              className={`grid size-10 shrink-0 place-items-center rounded-full transition-colors duration-300 ${checkOn ? "bg-[#34D399]/20" : "bg-white/10"}`}
            >
              <svg
                viewBox="0 0 24 24"
                className="size-5"
                fill="none"
                stroke="#34D399"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path
                  d="M5 12.5l4.5 4.5L19 7.5"
                  pathLength={1}
                  strokeDasharray="1"
                  strokeDashoffset={checkOn ? 0 : 1}
                  className="transition-[stroke-dashoffset] duration-500 ease-[cubic-bezier(.16,1,.3,1)]"
                />
              </svg>
            </span>
            <div className="min-w-0">
              <div className="text-[13px] text-white/60">{labels.payout}</div>
              <div className="mt-0.5 font-mono text-[28px] font-semibold leading-none tracking-tight text-[#FF8A3D] tabular-nums sm:text-[30px]">
                + {fmt(pay)} <span className="text-[16px]">Ks</span>
              </div>
              <div className="mt-1.5 text-[12px] text-white/55">
                {labels.payoutSub}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
