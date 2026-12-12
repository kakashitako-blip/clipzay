import Link from "next/link";
import { expireCampaigns, listActiveCampaigns, type Campaign } from "@/lib/db";
import { getT, type Key } from "@/lib/i18n";
import { ACTIVE_PLATFORMS, CATEGORIES, categoryOf, PLATFORM_LABEL, type Category, type Platform } from "@/lib/config";
import { CampaignCard, Empty, SampleNote } from "../components/ui";
import { SAMPLE_CAMPAIGNS } from "@/lib/campaign-sample";
import { SwapFade } from "../components/client";

export const dynamic = "force-dynamic";

const SORTS = ["budget", "rate", "new", "ending"] as const;
type Sort = (typeof SORTS)[number];

const left = (c: Campaign) => c.pool - c.spent;
const SORTERS: Record<Sort, (a: Campaign, b: Campaign) => number> = {
  budget: (a, b) => left(b) - left(a),
  rate: (a, b) => b.rate_per_1k - a.rate_per_1k || left(b) - left(a),
  new: (a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id,
  // campaigns with an end date first (soonest first), open-ended ones last
  ending: (a, b) => (a.ends_at ?? "9999").localeCompare(b.ends_at ?? "9999") || left(b) - left(a),
};

type SP = { sort?: string; p?: string; k?: string; c?: string };

export default async function Campaigns({ searchParams }: { searchParams: Promise<SP> }) {
  expireCampaigns();
  const sp = await searchParams;
  const sort: Sort = SORTS.includes(sp.sort as Sort) ? (sp.sort as Sort) : "budget";
  const platform = ACTIVE_PLATFORMS.length > 1 && ACTIVE_PLATFORMS.includes(sp.p as Platform) ? (sp.p as Platform) : null;
  const kind = sp.k === "ugc" || sp.k === "clip" ? sp.k : null; // campaign type filter (clipping / UGC)
  const { t } = await getT();

  const live = listActiveCampaigns();
  // before launch: labelled, non-joinable examples so people see what campaigns will look like
  const sample = live.length === 0;
  const all = sample ? SAMPLE_CAMPAIGNS : live;
  // category chips: only categories that have a campaign under the chosen type (no empty shelves), "other" last
  const ofKind = all.filter((c) => !kind || c.kind === kind);
  const cats = [...new Set([...(kind ? CATEGORIES[kind] : [...CATEGORIES.clip, ...CATEGORIES.ugc])])].filter(
    (x) => x !== "other" && ofKind.some((c) => categoryOf(c) === x),
  ) as Category[];
  if (ofKind.some((c) => categoryOf(c) === "other") && cats.length) cats.push("other");
  const cat = cats.includes(sp.c as Category) ? (sp.c as Category) : null;
  const list = ofKind
    .filter((c) => !platform || c.platforms.split(",").includes(platform))
    .filter((c) => !cat || categoryOf(c) === cat)
    .sort(SORTERS[sort]);

  const href = (next: SP) => {
    const q = new URLSearchParams();
    const s = next.sort ?? sort;
    const p = "p" in next ? next.p : platform ?? undefined;
    const k = "k" in next ? next.k : kind ?? undefined;
    // a new type resets the category (its list differs)
    const c = "c" in next ? next.c : "k" in next ? undefined : cat ?? undefined;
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
        active ? "border border-transparent text-page" : "border border-line text-muted hover:border-lime/50 hover:text-fg"
      }`}
    >
      {active && <span aria-hidden className="absolute -inset-px -z-10 rounded-full bg-fg" style={{ viewTransitionName: vt }} />}
      {label}
    </Link>
  );
  const sortLabel: Record<Sort, string> = {
    budget: t("sort_budget"),
    rate: t("sort_rate"),
    new: t("sort_new"),
    ending: t("sort_ending"),
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">{t("live_campaigns")}</h1>
        {all.length > 0 && (
          <span className="text-xs text-muted">
            {list.length} / {all.length}
          </span>
        )}
      </div>

      {sample && <SampleNote t={t} text={t("cs_note")} />}

      {all.length > 0 && (
        <div className="mb-6 space-y-3">
          <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4">
            <span className="shrink-0 text-xs text-muted">{t("sort_by")}</span>
            {SORTS.map((s) => chip(href({ sort: s }), s === sort, "sort-pill", sortLabel[s]))}
          </div>
          <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4">
            <span className="shrink-0 text-xs text-muted">{t("kind_title")}</span>
            {chip(href({ k: undefined }), !kind, "kind-pill", t("all_kinds"))}
            {chip(href({ k: "clip" }), kind === "clip", "kind-pill", t("kind_clip"))}
            {chip(href({ k: "ugc" }), kind === "ugc", "kind-pill", "UGC")}
          </div>
          {cats.length > 1 && (
            <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4">
              <span className="shrink-0 text-xs text-muted">{t("cat_title")}</span>
              {chip(href({ c: undefined }), !cat, "cat-pill", t("cat_all"))}
              {cats.map((x) => chip(href({ c: x }), x === cat, "cat-pill", t(`cat_${x}` as Key)))}
            </div>
          )}
          {ACTIVE_PLATFORMS.length > 1 && (
            <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4">
              <span className="shrink-0 text-xs text-muted">{t("platform")}</span>
              {chip(href({ p: undefined }), !platform, "plat-pill", t("all_platforms"))}
              {ACTIVE_PLATFORMS.map((p) => chip(href({ p }), p === platform, "plat-pill", PLATFORM_LABEL[p]))}
            </div>
          )}
        </div>
      )}

      {list.length ? (
        <SwapFade k={`${sort}-${platform ?? "all"}-${kind ?? "all"}-${cat ?? "all"}`}>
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
              <Link href="/campaigns" className="font-medium text-lime hover:underline">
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
