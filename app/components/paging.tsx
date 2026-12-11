import Link from "next/link";
import type { Key } from "@/lib/i18n";

type T = (k: Key) => string;
export type SearchParams = Record<string, string | string[] | undefined>;

/** Long lists (review queues, a busy clipper's clips) render this many rows at first, then this many more per tap.
 *  A brand with 500 clips waiting got a 1.7 MB page; on Myanmar mobile data that never finishes loading. */
export const PAGE_SIZE = 30;

/** Rows of list `param` to show: `?param=60` shows 60 (rounded up to a step, capped). */
export function shownFor(sp: SearchParams, param: string): number {
  const raw = sp[param];
  const n = Number(Array.isArray(raw) ? raw[0] : raw);
  if (!Number.isFinite(n) || n <= PAGE_SIZE) return PAGE_SIZE;
  return Math.min(Math.ceil(n / PAGE_SIZE) * PAGE_SIZE, 3000);
}

/** "Showing 30 of 530 · Show 30 more". The link only changes the query string and keeps the scroll position. */
export function ShowMore({ sp, param, shown, total, t }: { sp: SearchParams; param: string; shown: number; total: number; t: T }) {
  if (total <= shown) return null;
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) if (typeof v === "string") q.set(k, v);
  q.set(param, String(shown + PAGE_SIZE));
  const next = Math.min(PAGE_SIZE, total - shown);
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
      <span className="text-xs text-muted">
        {t("shown_of").replace("{a}", shown.toLocaleString()).replace("{b}", total.toLocaleString())}
      </span>
      <Link href={`?${q}`} scroll={false} prefetch={false} className="btn btn-ghost py-2 text-sm">
        {t("show_more").replace("{n}", String(next))}
      </Link>
    </div>
  );
}
