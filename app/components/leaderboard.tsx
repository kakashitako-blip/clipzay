import type { Leader } from "@/lib/db";
import { compact, mmk } from "@/lib/config";
import { IconLabel, RankBadge } from "./icons";

export function Avatar({ l, size }: { l: Leader; size: string }) {
  return l.avatar_url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={l.avatar_url} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" className={`${size} shrink-0 rounded-full object-cover`} />
  ) : (
    <span className={`${size} flex shrink-0 items-center justify-center rounded-full bg-grad font-semibold text-white`}>
      {l.display_name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}

export type StatusLabels = { trusted: string; fresh: string; trustedHint: string; freshHint: string };

/** Trusted = passed the new-clipper rule (clips through the 7-day hold); New = still under the new-clipper cap. */
export function StatusChip({ trusted, labels, dark = false }: { trusted: boolean; labels: StatusLabels; dark?: boolean }) {
  const cls = trusted
    ? dark
      ? "border-emerald-300/40 text-emerald-300"
      : "border-ok/35 text-ok"
    : dark
      ? "border-white/25 text-white/60"
      : "border-line text-muted";
  return (
    <span title={trusted ? labels.trustedHint : labels.freshHint} className={`pill shrink-0 py-0 text-[11px] ${cls}`}>
      {trusted ? <IconLabel name="check" className="gap-1">{labels.trusted}</IconLabel> : labels.fresh}
    </span>
  );
}

/** One leaderboard row (rank 4+, the home-page teaser, and the "your rank" bar). */
export function LeaderRow({
  l,
  rank,
  you,
  youLabel,
  labels,
  unit = "Ks",
}: {
  l: Leader;
  rank: number;
  you?: boolean;
  youLabel?: string;
  labels?: StatusLabels;
  unit?: string;
}) {
  return (
    <li className={`reveal flex items-center gap-2.5 px-3 py-3 sm:gap-3 sm:px-4 ${you ? "bg-lime/5" : ""}`}>
      <span className="w-6 shrink-0 text-center font-mono text-sm text-muted sm:w-7">{rank <= 3 ? <RankBadge rank={rank} /> : rank}</span>
      <Avatar l={l} size="h-9 w-9 text-sm" />
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-1.5 text-sm font-medium">
          <span className="min-w-0 truncate">{l.display_name}</span>
          {you && <span className="shrink-0 rounded-full bg-grad px-1.5 py-0.5 text-[11px] font-semibold text-white">{youLabel}</span>}
        </div>
        {(labels || l.handle) && (
          <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-muted">
            {labels && <StatusChip trusted={l.trusted} labels={labels} />}
            {l.handle && <span className="min-w-0 truncate">@{l.handle}</span>}
          </div>
        )}
      </div>
      <div className="hidden w-14 text-right text-xs text-muted sm:block">{l.clips}</div>
      <div className="w-12 shrink-0 text-right font-mono text-xs text-muted sm:w-16">{compact(l.views)}</div>
      <div className="w-24 shrink-0 whitespace-nowrap text-right font-mono text-xs font-semibold sm:w-28 sm:text-sm">{mmk(l.earned, unit)}</div>
    </li>
  );
}
