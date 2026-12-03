"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { IconLabel } from "./icons";

export type CarouselClip = {
  id: string;
  handle: string;
  name: string;
  kindLabel: string;
  caption: string;
  views: string;
  likes: string;
  duration: string | null;
};

// Fanned carousel (centre card big, neighbours smaller, lower and tilted).
// Tap a side card to bring it forward; tap Watch on the centre card to play it with TikTok's embed player.
// Videos only load on tap, so the page stays light on Myanmar mobile data.
export function ClipCarousel({
  clips,
  watchLabel,
  viewAllLabel,
}: {
  clips: CarouselClip[];
  watchLabel: string;
  viewAllLabel: string;
}) {
  const n = clips.length;
  const [i, setI] = useState(Math.min(2, n - 1));
  const [playing, setPlaying] = useState<string | null>(null);
  const touchX = useRef<number | null>(null);

  const go = useCallback(
    (d: number) => {
      setPlaying(null);
      setI((v) => (v + d + n) % n);
    },
    [n],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  if (!n) return null;

  return (
    <div>
      <div
        className="relative mx-auto h-[430px] [--step:128px] sm:h-[520px] sm:[--step:230px] lg:[--step:250px]"
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
          touchX.current = null;
        }}
      >
        {clips.map((c, k) => {
          let off = k - i;
          if (off > n / 2) off -= n;
          if (off < -n / 2) off += n;
          const abs = Math.abs(off);
          const visible = abs <= 2;
          const center = off === 0;
          return (
            <div
              key={`${c.id}-${k}`}
              role={center ? undefined : "button"}
              aria-label={center ? undefined : c.name}
              tabIndex={visible && !center ? 0 : -1}
              onClick={() => !center && go(off)}
              onKeyDown={(e) => !center && e.key === "Enter" && go(off)}
              className="absolute left-1/2 top-0 w-[210px] overflow-hidden rounded-[1.6rem] bg-night shadow-[0_18px_50px_-18px_rgba(13,22,48,0.55)] transition-all duration-500 ease-[cubic-bezier(.2,.8,.2,1)] sm:w-[268px]"
              style={{
                aspectRatio: "9 / 15.5",
                transform: `translateX(calc(-50% + ${off} * var(--step))) translateY(${abs * 26}px) scale(${1 - abs * 0.12}) rotate(${off * 2.5}deg)`,
                zIndex: 10 - abs,
                opacity: visible ? (abs === 2 ? 0.75 : 1) : 0,
                pointerEvents: visible ? "auto" : "none",
                cursor: center ? "default" : "pointer",
              }}
            >
              {playing === c.id && center ? (
                <iframe
                  title={c.name}
                  src={`https://www.tiktok.com/player/v1/${c.id}?autoplay=1&loop=1&music_info=0&description=0&rel=0&native_context_menu=0`}
                  className="h-full w-full"
                  allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
                />
              ) : (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/thumb/${c.id}`}
                    alt=""
                    loading={abs <= 1 ? "eager" : "lazy"}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/85" />
                  <div className="absolute left-3 right-3 top-3 flex items-center justify-between">
                    <span className="rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-md">
                      {c.kindLabel}
                    </span>
                    <span className="rounded-full bg-white px-2.5 py-1 font-mono text-[10px] font-bold text-[#0d1630]">▶ {c.views}</span>
                  </div>
                  <div className="absolute inset-x-0 bottom-0 p-3.5 text-white sm:p-4">
                    <div className="truncate text-[15px] font-semibold leading-tight sm:text-base">{c.name}</div>
                    <div className="truncate text-[11px] text-white/60">@{c.handle}</div>
                    {c.caption && <p className="mt-1.5 line-clamp-2 text-[11px] leading-snug text-white/75">{c.caption}</p>}
                    <div className="mt-2.5 flex gap-1.5">
                      <span className="rounded-full border border-white/25 px-2 py-0.5 text-[10px]"><IconLabel name="heart" className="gap-1">{c.likes}</IconLabel></span>
                      {c.duration && <span className="rounded-full border border-white/25 px-2 py-0.5 text-[10px]"><IconLabel name="clock" className="gap-1">{c.duration}</IconLabel></span>}
                    </div>
                    <button
                      type="button"
                      tabIndex={center ? 0 : -1}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (center) setPlaying(c.id);
                        else go(off);
                      }}
                      className="mt-3 w-full rounded-full bg-white py-2.5 text-sm font-semibold text-[#0d1630] transition hover:bg-white/90"
                    >
                      {watchLabel}
                    </button>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex items-center justify-center gap-5">
        <button
          type="button"
          aria-label="Previous"
          onClick={() => go(-1)}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-line text-muted transition hover:border-fg hover:text-fg"
        >
          ←
        </button>
        <Link href="/campaigns" className="text-sm font-medium text-fg hover:underline">
          {viewAllLabel}
        </Link>
        <button
          type="button"
          aria-label="Next"
          onClick={() => go(1)}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-fg text-fg transition hover:bg-fg hover:text-page"
        >
          →
        </button>
      </div>
    </div>
  );
}
