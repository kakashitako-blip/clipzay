import Link from "next/link";
import { Fragment } from "react";
import { ACTIVE_PLATFORMS, compact, DEMO_MODE, mmk, PLATFORM_LABEL, type Platform } from "@/lib/config";
import type { Campaign, Clip } from "@/lib/db";
import { coverSrc, missingCaptionTags } from "@/lib/caption-tags";
import type { Key } from "@/lib/i18n";

type T = (k: Key) => string;

/** Headline text that only wraps at spaces. Burmese has no spaces inside words, so browsers otherwise break mid-word (အကောင်း|ဆုံး). */
export function Words({ text }: { text: string }) {
  const parts = text.split(" ");
  return (
    <>
      {/* the space sits OUTSIDE the no-wrap span, so a long headline can still break between words */}
      {parts.map((w, i) => (
        <Fragment key={i}>
          <span className="whitespace-nowrap">{w}</span>
          {i < parts.length - 1 ? " " : ""}
        </Fragment>
      ))}
    </>
  );
}

/** Headline highlight word: same font, bold, Shal Blue (Light Blue on dark grounds) — one rule for English and Burmese.
 * The serif-italic highlight was dropped on 2026-12-01 (owner's call); see MOTION.md §2. */
export function Em({ children, dark = false }: { children: string; dark?: boolean }) {
  return <span className={dark ? "hl hl-dark" : "hl"}>{children}</span>;
}

const PLATFORM_DOT: Record<Platform, string> = {
  tiktok: "#25f4ee",
  youtube: "#ff4d3d",
};

export function PlatformChips({ csv }: { csv: string }) {
  return (
    <div className="flex flex-wrap gap-1">
      {csv.split(",").filter((p) => ACTIVE_PLATFORMS.includes(p as Platform)).map((p) => (
        <span key={p} className="pill gap-1.5 text-muted">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: PLATFORM_DOT[p as Platform] }} />
          {PLATFORM_LABEL[p as Platform] ?? p}
        </span>
      ))}
    </div>
  );
}

const STATUS_STYLE: Record<string, string> = {
  // pending = blue, done = green, rejected = rose. Never the brand orange: it would read as "important", not a state.
  pending: "border-wait/40 text-wait",
  approved: "border-ok/40 text-ok",
  verified: "border-ok/40 text-ok",
  accepted: "border-ok/40 text-ok",
  paid: "border-ok/40 text-ok",
  active: "border-ok/40 text-ok",
  rejected: "border-rose/40 text-rose",
  paused: "border-warn/40 text-warn",
  ended: "border-line text-muted",
  draft: "border-line text-muted",
};

export function Status({ s, t }: { s: string; t: T }) {
  return <span className={`pill ${STATUS_STYLE[s] ?? ""}`}>{t(s as Key) ?? s}</span>;
}

export function Budget({ c, t }: { c: Campaign; t: T }) {
  const left = Math.max(0, c.pool - c.spent);
  const pct = c.pool > 0 ? Math.min(100, (c.spent / c.pool) * 100) : 0;
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs text-muted">
        <span>
          <span className="font-mono text-fg">{mmk(left, t("ks"))}</span> {t("budget_left")}
        </span>
        <span>{pct.toFixed(0)}%</span>
      </div>
      <div className="bar">
        <span style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/** Shown when a campaign has no cover: the brand's initial on the site's night + orange glow, so no card is blank.
 *  The glow sits in a different corner per campaign so a grid of them doesn't look copy-pasted. */
export function CoverFallback({ id, brand = "" }: { id: number; brand?: string }) {
  const spots = ["20% 30%", "80% 25%", "30% 80%", "75% 75%"];
  const at = spots[Math.abs(id) % spots.length];
  const initial = Array.from(brand.trim())[0]?.toUpperCase() ?? "S";
  return (
    <div
      aria-hidden
      className="flex h-full w-full items-center justify-center bg-night text-white"
      style={{ background: `radial-gradient(60% 90% at ${at}, rgba(245,104,15,.55), transparent 70%), var(--night)` }}
    >
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl [background:var(--grad)] text-2xl font-bold shadow-lg">{initial}</span>
    </div>
  );
}

export function CampaignCard({ c, t }: { c: Campaign; t: T }) {
  const sample = c.id < 0; // launch-preview example (lib/campaign-sample.ts): labelled; its detail page is viewable but not joinable
  const cover = coverSrc(c.cover);
  const body = (
    <>
      <div className="-mx-5 -mt-5 mb-1 aspect-[2/1] overflow-hidden rounded-t-[1.4rem] bg-panel-2">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
        ) : (
          <CoverFallback id={c.id} brand={c.brand_name} />
        )}
      </div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
            {c.brand_name}
            {sample && !DEMO_MODE && <span className="pill border-warn/40 bg-warn/10 py-0 text-[11px] text-warn">{t("ex_label")}</span>}
          </div>
          <h3 className="mt-0.5 font-bold leading-snug group-hover:text-lime">{c.title}</h3>
        </div>
        <div className="shrink-0 text-right">
          <div className="font-mono text-xl font-semibold text-lime">{c.rate_per_1k.toLocaleString()}</div>
          <div className="text-[11px] text-muted">{t("ks")} {t("per_1k")}</div>
        </div>
      </div>
      <PlatformChips csv={c.platforms} />
      <div className="mt-auto space-y-2">
        <Budget c={c} t={t} />
        <div className="flex gap-3 text-[12px] text-muted">
          <span>
            {t("max_per_clip")}: <span className="text-fg">{mmk(c.max_per_clip, t("ks"))}</span>
          </span>
          {c.min_views > 0 && (
            <span>
              {t("min_views")}: <span className="text-fg">{compact(c.min_views)}</span>
            </span>
          )}
        </div>
      </div>
    </>
  );
  return (
    <Link href={`/campaigns/${c.id}`} className="reveal card group flex flex-col gap-3 p-5 hover:border-lime/50">
      {body}
    </Link>
  );
}

/** Banner above launch-preview content: says plainly that it's an example. */
export function SampleNote({ t, text }: { t: T; text: string }) {
  if (DEMO_MODE) return null;
  return (
    <div className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl border border-warn/30 bg-warn/[0.06] px-4 py-3 text-sm">
      <span className="pill border-warn/40 bg-panel text-warn">{t("lb_sample_badge")}</span>
      <span className="text-fg/80">{text}</span>
    </div>
  );
}

export function Stat({ label, value }: { label: string; value: string }) {
  // "300,750 ကျပ်" → big number + small unit, so a 2-column phone grid keeps it on one line
  const m = /^(.*\d) (\D+)$/.exec(value);
  return (
    <div className="card p-4">
      <div className="font-mono text-xl font-semibold sm:text-2xl">
        {m ? (
          <>
            {m[1]} <span className="text-sm font-semibold text-muted">{m[2]}</span>
          </>
        ) : (
          value
        )}
      </div>
      <div className="mt-1 text-xs text-muted">{label}</div>
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">{children}</div>;
}

export function ProofLink({ file, label = "screenshot" }: { file: string | null; label?: string }) {
  if (!file) return null;
  return (
    <a href={`/api/uploads/${file}`} target="_blank" className="text-xs text-lime underline">
      {label} ↗
    </a>
  );
}

export function ExtLink({ href, children, className = "break-all" }: { href: string; children?: React.ReactNode; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow" className={`${className} text-lime hover:underline`}>
      {children ?? href.replace(/^https?:\/\/(www\.)?/, "").slice(0, 48)}
    </a>
  );
}

/** Warns when a clip's caption lacks a tag the campaign requires (nothing shown if the caption couldn't be read). */
export function TagWarning({ k, t }: { k: Pick<Clip, "caption" | "caption_tags">; t: T }) {
  const miss = missingCaptionTags(k.caption_tags ?? "", k.caption);
  if (!miss.length) return null;
  return (
    <div className="mt-1 text-xs text-warn">
      {t("tags_missing")} <span className="font-mono">{miss.join(" ")}</span>
    </div>
  );
}
