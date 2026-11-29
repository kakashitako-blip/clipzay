import Link from "next/link";
import { notFound } from "next/navigation";
import {
  campaignLeaderboard,
  getCampaign,
  listClipsByClipper,
  listSocialAccounts,
} from "@/lib/db";
import { currentUser } from "@/lib/session";
import { getT } from "@/lib/i18n";
import { compact, mmk, PLATFORM_LABEL } from "@/lib/config";
import { submitClipAction } from "../../actions";
import { ActionForm, Submit } from "../../components/client";
import { Budget, ExtLink, PlatformChips, Status } from "../../components/ui";

export const dynamic = "force-dynamic";

export default async function CampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = getCampaign(Number(id));
  if (!c) notFound();
  const user = await currentUser();
  if (c.status === "draft" && user?.id !== c.brand_id && user?.role !== "admin") notFound();
  const { t } = await getT();
  const allowed = c.platforms.split(",");
  const accounts =
    user?.role === "clipper"
      ? listSocialAccounts(user.id).filter((a) => a.status === "verified" && allowed.includes(a.platform))
      : [];
  const mine = user?.role === "clipper" ? listClipsByClipper(user.id).filter((k) => k.campaign_id === c.id) : [];
  const board = campaignLeaderboard(c.id);

  return (
    <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
      <div className="space-y-6">
        <div className="card p-6">
          <div className="flex items-center gap-2 text-xs text-muted">
            {c.brand_name} <Status s={c.status} t={t} />
          </div>
          <h1 className="mt-1 text-2xl font-black">{c.title}</h1>
          <div className="mt-4 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-panel-2 p-3">
              <div className="font-mono text-xl font-black text-lime">{c.rate_per_1k.toLocaleString()}</div>
              <div className="text-[11px] text-muted">Ks {t("per_1k")}</div>
            </div>
            <div className="rounded-xl bg-panel-2 p-3">
              <div className="font-mono text-xl font-black">{compact(c.max_per_clip)}</div>
              <div className="text-[11px] text-muted">{t("max_per_clip")}</div>
            </div>
            <div className="rounded-xl bg-panel-2 p-3">
              <div className="font-mono text-xl font-black">{compact(c.min_views)}</div>
              <div className="text-[11px] text-muted">{t("min_views")}</div>
            </div>
          </div>
          <div className="mt-4">
            <Budget c={c} t={t} />
          </div>
          <div className="mt-4">
            <div className="label">{t("platforms")}</div>
            <PlatformChips csv={c.platforms} />
          </div>
          {c.ends_at && <div className="mt-3 text-xs text-muted">⏳ {c.ends_at.slice(0, 10)}</div>}
        </div>

        <div className="card space-y-5 p-6">
          <div>
            <h2 className="mb-2 font-bold">{t("brief")}</h2>
            <p className="whitespace-pre-line text-sm text-fg/90">{c.description}</p>
          </div>
          {c.rules && (
            <div>
              <h2 className="mb-2 font-bold">{t("rules")}</h2>
              <ul className="space-y-1 text-sm">
                {c.rules
                  .split("\n")
                  .filter(Boolean)
                  .map((r, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="text-lime">•</span>
                      {r.replace(/^[-•*]\s*/, "")}
                    </li>
                  ))}
              </ul>
            </div>
          )}
          <div>
            <h2 className="mb-2 font-bold">{t("source_footage")}</h2>
            <a href={c.source_url} target="_blank" rel="noopener noreferrer nofollow" className="btn btn-ghost">
              🎬 {t("open_footage")} ↗
            </a>
          </div>
          <p className="rounded-lg bg-panel-2 p-3 text-xs text-muted">{t("earnings_note")}</p>
          <p className="rounded-lg border border-rose/30 bg-rose/5 p-3 text-xs text-rose/90">⚠ {t("fraud_notice")}</p>
        </div>
      </div>

      <aside className="space-y-6">
        <div className="card p-5">
          <h2 className="mb-3 font-bold">✂️ {t("submit_clip")}</h2>
          {!user ? (
            <Link href="/signup?role=clipper" className="btn btn-primary w-full">
              {t("start_clipping")}
            </Link>
          ) : user.role !== "clipper" ? (
            <p className="text-sm text-muted">—</p>
          ) : c.status !== "active" ? (
            <Status s={c.status} t={t} />
          ) : accounts.length === 0 ? (
            <div className="space-y-3 text-sm text-muted">
              <p>{t("need_account_first")}</p>
              <Link href="/dashboard/accounts" className="btn btn-primary w-full">
                {t("link_account")}
              </Link>
            </div>
          ) : (
            <ActionForm action={submitClipAction} reset className="space-y-3">
              <input type="hidden" name="campaign_id" value={c.id} />
              <div>
                <label className="label">{t("posted_from")}</label>
                <select name="account_id" className="input">
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {PLATFORM_LABEL[a.platform]} · @{a.handle}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">{t("clip_link")}</label>
                <input name="url" required className="input" placeholder="https://vm.tiktok.com/…  or  tiktok.com/@you/video/…" />
              </div>
              <Submit className="w-full">{t("submit")}</Submit>
            </ActionForm>
          )}
        </div>

        {mine.length > 0 && (
          <div className="card p-5">
            <h2 className="mb-3 font-bold">{t("your_clips")}</h2>
            <ul className="space-y-3 text-sm">
              {mine.map((k) => (
                <li key={k.id} className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <ExtLink href={k.url} />
                    <div className="text-xs text-muted">
                      {compact(k.views)} {t("views")} · {mmk(k.earned)}
                    </div>
                  </div>
                  <Status s={k.status} t={t} />
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="card p-5">
          <h2 className="mb-3 font-bold">🏆 {t("top_clippers")}</h2>
          {board.length === 0 ? (
            <p className="text-sm text-muted">{t("nothing_here")}</p>
          ) : (
            <ol className="space-y-2 text-sm">
              {board.map((r, i) => (
                <li key={i} className="flex items-center gap-3">
                  <span className="w-5 font-mono text-muted">{i + 1}</span>
                  <span className="flex-1 truncate">{r.name}</span>
                  <span className="font-mono text-xs text-muted">{compact(r.views)}</span>
                  <span className="w-24 text-right font-mono text-xs text-lime">{mmk(r.earned)}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </aside>
    </div>
  );
}
