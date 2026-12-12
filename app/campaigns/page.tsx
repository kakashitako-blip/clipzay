import Link from "next/link";
import { expireCampaigns, listActiveCampaigns, type Campaign } from "@/lib/db";
import { getT, type Key } from "@/lib/i18n";
import {
  ACTIVE_PLATFORMS,
  CATEGORIES,
  categoryOf,
  PLATFORM_LABEL,
  type Category,
  type Platform,
} from "@/lib/config";
import { CampaignCard, Empty, SampleNote } from "../components/ui";
import { SAMPLE_CAMPAIGNS } from "@/lib/campaign-sample";
import { Dropdown, SwapFade } from "../components/client";

export const dynamic = "force-dynamic";

const SORTS = ["budget", "rate", "new", "ending"] as const;
type Sort = (typeof SORTS)[number];

const left = (c: Campaign) => c.pool - c.spent;
const SORTERS: Record<Sort, (a: Campaign, b: Campaign) => number> = {
  budget: (a, b) => left(b) - left(a),
  rate: (a, b) => b.rate_per_1k - a.rate_per_1k || left(b) - left(a),
  new: (a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id,
  // campaigns with an end date first (soonest first), open-ended ones last
  ending: (a, b) =>
    (a.ends_at ?? "9999").localeCompare(b.ends_at ?? "9999") ||
    left(b) - left(a),
};

type SP = { sort?: string; p?: string; k?: string; c?: string };

export default async function Campaigns({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  expireCampaigns();
  const sp = await searchParams;
  const sort: Sort = SORTS.includes(sp.sort as Sort)
    ? (sp.sort as Sort)
    : "budget";
  const platform =
    ACTIVE_PLATFORMS.length > 1 && ACTIVE_PLATFORMS.includes(sp.p as Platform)
      ? (sp.p as Platform)
      : null;
  const kind = sp.k === "ugc" || sp.k === "clip" ? sp.k : null; // campaign type filter (clipping / UGC)
  const { t } = await getT();

  const live = listActiveCampaigns();
  // before launch: labelled, non-joinable examples so people see what campaigns will look like
  const sample = live.length === 0;
  const all = sample ? SAMPLE_CAMPAIGNS : live;
  // category chips: only categories that have a campaign under the chosen type (no empty shelves), "other" last
  const ofKind = all.filter((c) => !kind || c.kind === kind);
  const cats = [
    ...new Set([
      ...(kind ? CATEGORIES[kind] : [...CATEGORIES.clip, ...CATEGORIES.ugc]),
    ]),
  ].filter(
    (x) => x !== "other" && ofKind.some((c) => categoryOf(c) === x),
  ) as Category[];
  if (ofKind.some((c) => categoryOf(c) === "other") && cats.length)
    cats.push("other");
  const cat = cats.includes(sp.c as Category) ? (sp.c as Category) : null;
  const list = ofKind
    .filter((c) => !platform || c.platforms.split(",").includes(platform))
    .filter((c) => !cat || categoryOf(c) === cat)
    .sort(SORTERS[sort]);

  const href = (next: SP) => {
    const q = new URLSearchParams();
    const s = next.sort ?? sort;
    const p = "p" in next ? next.p : (platform ?? undefined);
    const k = "k" in next ? next.k : (kind ?? undefined);
    // a new type resets the category (its list differs)
    const c =
      "c" in next ? next.c : "k" in next ? undefined : (cat ?? undefined);
    if (s !== "budget") q.set("sort", s);
    if (p) q.set("p", p);
    if (k) q.set("k", k);
    if (c) q.set("c", c);
    const qs = q.toString();
    return `/campaigns${qs ? `?${qs}` : ""}`;
  };
  // active chip's fill is a named view-transition element, so it glides between options
  const chip = (href: string, active: boolean, vt: string, label: string) => (
    <Link
      key={href}
      href={href}
      className={`relative isolate whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs transition-colors duration-150 ${
        active
          ? "border border-transparent text-page"
          : "border border-line text-muted hover:border-lime/50 hover:text-fg"
      }`}
    >
      {active && (
        <span
          aria-hidden
          className="absolute -inset-px -z-10 rounded-full bg-fg"
          style={vt ? { viewTransitionName: vt } : undefined}
        />
      )}
      {label}
    </Link>
  );
  const sortLabel: Record<Sort, string> = {
    budget: t("sort_budget"),
    rate: t("sort_rate"),
    new: t("sort_new"),
    ending: t("sort_ending"),
  };
  // filters in force, each with the link that removes it
  const active = [
    kind && {
      label: kind === "ugc" ? "UGC" : t("kind_clip"),
      off: href({ k: undefined }),
    },
    cat && { label: t(`cat_${cat}` as Key), off: href({ c: undefined }) },
    platform && {
      label: PLATFORM_LABEL[platform],
      off: href({ p: undefined }),
    },
  ].filter((x): x is { label: string; off: string } => !!x);
  type Opt = [string, boolean, string];
  const group = (title: string, opts: Opt[]) => (
    <div>
      <p className="mb-2 text-xs text-muted">{title}</p>
      <div className="flex flex-wrap gap-2">
        {opts.map(([h, on, label]) => chip(h, on, "", label))}
      </div>
    </div>
  );

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">
          {t("live_campaigns")}
        </h1>
        {all.length > 0 && (
          <span className="text-xs text-muted">
            {list.length} / {all.length}
          </span>
        )}
      </div>

      {sample && <SampleNote t={t} text={t("cs_note")} />}

      {all.length > 0 && (
        // one toolbar: a Filter pop-over (type, category, platform), the active filters as removable chips, Sort on the right
        <div className="mb-6 flex items-center gap-2">
          <Dropdown
            className="shrink-0"
            summary={
              <span
                className={`inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs transition-colors duration-150 ${
                  active.length
                    ? "border-lime text-lime"
                    : "border-line text-fg hover:border-muted/50"
                }`}
              >
                <svg
                  aria-hidden
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" />
                  <circle cx="16" cy="6" r="2" />
                  <circle cx="10" cy="12" r="2" />
                  <circle cx="18" cy="18" r="2" />
                </svg>
                {t("filter")}
                {active.length > 0 && (
                  <span className="grid size-4 place-items-center rounded-full bg-grad font-mono text-[10px] leading-none text-white">
                    {active.length}
                  </span>
                )}
              </span>
            }
          >
            <div className="space-y-4">
              {group(t("kind_title"), [
                [href({ k: undefined }), !kind, t("all_kinds")],
                [href({ k: "clip" }), kind === "clip", t("kind_clip")],
                [href({ k: "ugc" }), kind === "ugc", "UGC"],
              ])}
              {cats.length > 1 &&
                group(t("cat_title"), [
                  [href({ c: undefined }), !cat, t("cat_all")],
                  ...cats.map((x): Opt => [
                    href({ c: x }),
                    x === cat,
                    t(`cat_${x}` as Key),
                  ]),
                ])}
              {ACTIVE_PLATFORMS.length > 1 &&
                group(t("platform"), [
                  [href({ p: undefined }), !platform, t("all_platforms")],
                  ...ACTIVE_PLATFORMS.map((p): Opt => [
                    href({ p }),
                    p === platform,
                    PLATFORM_LABEL[p],
                  ]),
                ])}
              {active.length > 0 && (
                <Link
                  href={href({ k: undefined, c: undefined, p: undefined })}
                  className="inline-block text-xs text-lime hover:underline"
                >
                  {t("clear_filters")}
                </Link>
              )}
            </div>
          </Dropdown>

          <div className="no-scrollbar flex min-w-0 flex-1 gap-2 overflow-x-auto">
            {active.map((f) => (
              <Link
                key={f.off}
                href={f.off}
                aria-label={`${f.label} ✕`}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-panel-2 px-3 py-1.5 text-xs text-fg transition-colors duration-150 hover:border-muted/50"
              >
                {f.label}
                <svg
                  aria-hidden
                  width="10"
                  height="10"
                  viewBox="0 0 10 10"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                >
                  <path d="M2 2l6 6M8 2l-6 6" />
                </svg>
              </Link>
            ))}
          </div>

          <Dropdown
            align="right"
            className="shrink-0"
            width="w-56 !p-2"
            summary={
              <span className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-1.5 text-xs text-muted transition-colors duration-150 hover:text-fg">
                <span className="hidden sm:inline">{t("sort_by")}:</span>
                <span className="sr-only sm:hidden">{t("sort_by")}</span>
                <svg
                  aria-hidden
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="sm:hidden"
                >
                  <path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4" />
                </svg>
                <span className={`text-fg ${active.length ? "hidden sm:inline" : ""}`}>{sortLabel[sort]}</span>
                <svg
                  aria-hidden
                  width="10"
                  height="10"
                  viewBox="0 0 10 10"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                >
                  <path d="M2 4l3 3 3-3" />
                </svg>
              </span>
            }
          >
            <div className="flex flex-col">
              {SORTS.map((s) => (
                <Link
                  key={s}
                  href={href({ sort: s })}
                  className={`rounded-xl px-3 py-2 text-sm transition-colors duration-150 hover:bg-panel-2 ${s === sort ? "font-semibold text-lime" : "text-fg"}`}
                >
                  {sortLabel[s]}
                </Link>
              ))}
            </div>
          </Dropdown>
        </div>
      )}

      {list.length ? (
        <SwapFade
          k={`${sort}-${platform ?? "all"}-${kind ?? "all"}-${cat ?? "all"}`}
        >
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {list.map((c) => (
              <CampaignCard key={c.id} c={c} t={t} />
            ))}
          </div>
        </SwapFade>
      ) : (
        <Empty>
          {all.length ? (
            <>
              {t("no_match")}{" "}
              <Link
                href="/campaigns"
                className="font-medium text-lime hover:underline"
              >
                {t("clear_filters")}
              </Link>
            </>
          ) : (
            t("no_campaigns")
          )}
        </Empty>
      )}
    </div>
  );
}
