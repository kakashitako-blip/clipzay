import Link from "next/link";
import { expireCampaigns, listActiveCampaigns, type Campaign } from "@/lib/db";
import { getT } from "@/lib/i18n";
import { PLATFORMS, PLATFORM_LABEL, type Platform } from "@/lib/config";
import { CampaignCard, Empty, SampleNote } from "../components/ui";
import { SAMPLE_CAMPAIGNS } from "@/lib/campaign-sample";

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

type SP = { sort?: string; p?: string };

export default async function Campaigns({ searchParams }: { searchParams: Promise<SP> }) {
  expireCampaigns();
  const sp = await searchParams;
  const sort: Sort = SORTS.includes(sp.sort as Sort) ? (sp.sort as Sort) : "budget";
  const platform = PLATFORMS.includes(sp.p as Platform) ? (sp.p as Platform) : null;
  const { t } = await getT();

  const live = listActiveCampaigns();
  // before launch: labelled, non-joinable examples so people see what campaigns will look like
  const sample = live.length === 0;
  const all = sample ? SAMPLE_CAMPAIGNS : live;
  const list = all
    .filter((c) => !platform || c.platforms.split(",").includes(platform))
    .sort(SORTERS[sort]);

  const href = (next: SP) => {
    const q = new URLSearchParams();
    const s = next.sort ?? sort;
    const p = "p" in next ? next.p : platform ?? undefined;
    if (s !== "budget") q.set("sort", s);
    if (p) q.set("p", p);
    const qs = q.toString();
    return `/campaigns${qs ? `?${qs}` : ""}`;
  };
  const chip = (active: boolean) =>
    `whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs transition ${
      active ? "bg-fg text-white" : "border border-line text-muted hover:border-lime/50 hover:text-fg"
    }`;
  const sortLabel: Record<Sort, string> = {
    budget: t("sort_budget"),
    rate: t("sort_rate"),
    new: t("sort_new"),
    ending: t("sort_ending"),
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-black">{t("live_campaigns")}</h1>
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
            {SORTS.map((s) => (
              <Link key={s} href={href({ sort: s })} className={chip(s === sort)}>
                {sortLabel[s]}
              </Link>
            ))}
          </div>
          <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4">
            <span className="shrink-0 text-xs text-muted">{t("platform")}</span>
            <Link href={href({ p: undefined })} className={chip(!platform)}>
              {t("all_platforms")}
            </Link>
            {PLATFORMS.map((p) => (
              <Link key={p} href={href({ p })} className={chip(p === platform)}>
                {PLATFORM_LABEL[p]}
              </Link>
            ))}
          </div>
        </div>
      )}

      {list.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((c) => (
            <CampaignCard key={c.id} c={c} t={t} />
          ))}
        </div>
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
