import Link from "next/link";
import { redirect } from "next/navigation";
import {
  availableBalance,
  clipperTrust,
  expireCampaigns,
  heldEarnings,
  listFlaggedClips,
  listBrandCampaigns,
  listClipsByClipper,
  listClipsUnderReview,
  listPendingClips,
  listPendingViewReports,
  listSocialAccounts,
  canSwitchRole,
} from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getT, type Key } from "@/lib/i18n";
import { compact, mmk, PLATFORM_LABEL } from "@/lib/config";
import { reportViewsAction, submitProofAction, switchRoleAction } from "../actions";
import { ActionForm, Submit } from "../components/client";
import { Budget, Empty, ExtLink, Stat, Status, TagWarning } from "../components/ui";
import { ClipReviewList, FlaggedList, ViewReportList } from "../components/review";
import { AppealBox } from "../components/appeal";
import { Icon, IconLabel } from "../components/icons";
import { TelegramCard } from "../components/telegram";
import { ShowMore, shownFor, type SearchParams } from "../components/paging";

export const dynamic = "force-dynamic";

export default async function Dashboard({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const user = await requireUser();
  if (user.role === "admin") redirect("/admin");
  expireCampaigns();
  const { t, lang } = await getT();

  if (user.role === "brand") {
    const flagged = listFlaggedClips(user.id);
    const campaigns = listBrandCampaigns(user.id);
    const pending = listPendingClips(user.id);
    const reports = listPendingViewReports(user.id);
    return (
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-semibold tracking-tight">{t("my_campaigns")}</h1>
          <Link href="/brand/new" className="btn btn-primary">
            + {t("new_campaign")}
          </Link>
        </div>
        <TelegramCard userId={user.id} role="brand" t={t} nudge />
        {canSwitchRole(user.id) && <SwitchRole to="clipper" t={t} />}
        {campaigns.length === 0 ? (
          <Empty>{t("nothing_here")}</Empty>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {campaigns.map((c) => (
              <Link key={c.id} href={`/brand/campaigns/${c.id}`} className="card space-y-3 p-5 hover:border-lime/50">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold">{c.title}</h3>
                  <Status s={c.status} t={t} />
                </div>
                <Budget c={c} t={t} />
                <div className="text-xs text-muted">
                  {t("spent")}: <span className="font-mono text-fg">{mmk(c.spent, t("ks"))}</span> / {mmk(c.pool, t("ks"))}
                </div>
              </Link>
            ))}
          </div>
        )}
        {flagged.length > 0 && (
          <section className="card border-rose/40 p-5">
            <h2 className="mb-2 font-bold">
              <IconLabel name="flag">{t("flagged_clips")}</IconLabel> <span className="text-rose">({flagged.length})</span>
            </h2>
            <FlaggedList clips={flagged.slice(0, shownFor(sp, "flagged"))} t={t} lang={lang} isAdmin={false} />
            <ShowMore sp={sp} param="flagged" shown={shownFor(sp, "flagged")} total={flagged.length} t={t} />
          </section>
        )}
        <section className="card p-5">
          <h2 className="mb-2 font-bold">
            {t("review_clips")} <span className="text-muted">({pending.length})</span>
          </h2>
          <ClipReviewList clips={pending.slice(0, shownFor(sp, "pending"))} t={t} lang={lang} showCampaign />
          <ShowMore sp={sp} param="pending" shown={shownFor(sp, "pending")} total={pending.length} t={t} />
        </section>
        <section className="card p-5">
          <h2 className="mb-2 font-bold">
            {t("view_reports")} <span className="text-muted">({reports.length})</span>
          </h2>
          <ViewReportList reports={reports.slice(0, shownFor(sp, "reports"))} t={t} />
          <ShowMore sp={sp} param="reports" shown={shownFor(sp, "reports")} total={reports.length} t={t} />
        </section>
      </div>
    );
  }

  // clipper
  const clips = listClipsByClipper(user.id);
  const accounts = listSocialAccounts(user.id);
  const totalViews = clips.filter((k) => k.status === "approved").reduce((a, k) => a + k.views, 0);
  const totalEarned = clips.reduce((a, k) => a + k.earned, 0);
  const held = heldEarnings(user.id);
  const trust = clipperTrust(user.id);
  const underReview = listClipsUnderReview(user.id);
  const shownClips = clips.slice(0, shownFor(sp, "clips"));

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-semibold tracking-tight">{t("dashboard")}</h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label={t("balance")} value={mmk(availableBalance(user.id), t("ks"))} />
        <Stat label={t("on_hold")} value={mmk(held.amount, t("ks"))} />
        <Stat label={t("views")} value={compact(totalViews)} />
        <Stat label={t("earned")} value={mmk(totalEarned, t("ks"))} />
      </div>

      <TelegramCard userId={user.id} role="clipper" t={t} nudge />
      {canSwitchRole(user.id) && <SwitchRole to="brand" t={t} />}

      {user.banned === 1 && (
        <div className="rounded-2xl border border-rose/40 bg-rose/5 px-4 py-3 text-sm font-medium text-rose"><IconLabel name="ban">{t("banned_banner")}</IconLabel></div>
      )}

      {underReview.length > 0 && (
        <section className="space-y-3 rounded-[1.4rem] border border-wait/40 bg-wait/10 p-5">
          <p className="text-sm font-medium text-wait"><Icon name="alert" className="mr-1.5 -mt-0.5 h-4 w-4" />{t("review_banner").replace("{n}", String(underReview.length))}</p>
          {underReview.map((k) => (
            <div key={k.id} className="rounded-xl bg-panel p-4 text-sm">
              <ExtLink href={k.url} />
              <div className="text-xs text-muted">{k.campaign_title}</div>
              {k.proof_status === "requested" && (
                <>
                  <div className="mt-2 font-semibold"><IconLabel name="clip">{t("proof_needed")}</IconLabel></div>
                  <p className="mt-1 text-xs text-fg/80">{k.proof_request}</p>
                  <ActionForm action={submitProofAction} reset className="mt-3 space-y-2">
                    <input type="hidden" name="clip_id" value={k.id} />
                    <label className="label">{t("proof_upload")}</label>
                    <input
                      name="files"
                      type="file"
                      multiple
                      required
                      accept="image/png,image/jpeg,image/webp"
                      className="w-full text-xs text-muted file:mr-2 file:rounded-full file:border-0 file:bg-panel-2 file:px-3 file:py-1.5 file:text-fg"
                    />
                    <textarea name="note" rows={2} placeholder={t("proof_note_ph")} className="input text-xs" />
                    <Submit className="py-2 text-xs">{t("proof_send")}</Submit>
                  </ActionForm>
                </>
              )}
              {k.proof_status === "submitted" && <p className="mt-2 text-xs text-ok"><IconLabel name="check">{t("proof_waiting")}</IconLabel></p>}
            </div>
          ))}
        </section>
      )}

      {!trust.trusted && (
        <div className="rounded-2xl bg-panel-2 px-4 py-3 text-sm text-muted">
          <Icon name="shieldCheck" className="mr-1.5 -mt-0.5 h-4 w-4" />
          {t("new_clipper_note")
            .replace("{cap}", mmk(trust.cap, t("ks")))
            .replaceAll("{need}", String(trust.need))
            .replace("{passed}", String(trust.passed))}
        </div>
      )}

      {accounts.filter((a) => a.status === "verified").length === 0 && (
        <div className="card flex flex-wrap items-center justify-between gap-3 border-lime/40 p-5">
          <p className="text-sm">{t("need_account_first")}</p>
          <Link href="/dashboard/accounts" className="btn btn-primary">
            {t("link_account")}
          </Link>
        </div>
      )}

      <section className="card p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-bold">{t("clips")}</h2>
          <div className="flex items-center gap-4 text-sm">
            <Link href="/guide" className="text-muted hover:text-fg hover:underline">
              {t("nav_guide")}
            </Link>
            <Link href="/campaigns" className="text-lime hover:underline">
              {t("campaigns")} →
            </Link>
          </div>
        </div>
        {clips.length === 0 ? (
          <Empty>{t("nothing_here")}</Empty>
        ) : (
          <div>
          {/* phones: one card per clip (the 5-column table only fits from sm up) */}
          <ul className="-mx-1 divide-y divide-line sm:hidden">
            {shownClips.map((k) => (
              <li key={k.id} className="space-y-2 px-1 py-4 first:pt-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <ExtLink href={k.url} className="block truncate text-sm" />
                    <div className="truncate text-xs text-muted">
                      {k.campaign_title} · {PLATFORM_LABEL[k.platform]}
                    </div>
                  </div>
                  <div className="shrink-0">
                    {k.status === "approved" && k.frozen ? <Status s="pending" t={() => t("flagged")} /> : <Status s={k.status} t={t} />}
                  </div>
                </div>
                <div className="flex items-baseline justify-between text-sm">
                  <span className="text-muted">
                    <span className="font-mono text-fg">{k.views.toLocaleString()}</span> {t("views")}
                  </span>
                  <span className="whitespace-nowrap font-mono font-semibold text-lime">{mmk(k.earned, t("ks"))}</span>
                </div>
                {k.reject_reason && <div className="text-xs text-rose">{k.reject_reason}</div>}
                {k.status === "pending" && <TagWarning k={k} t={t} />}
                <AppealBox k={k} t={t} />
                {k.status !== "rejected" && (
                  <details className="group rounded-xl bg-panel-2 px-3 py-2 text-xs">
                    <summary className="cursor-pointer list-none py-1 font-medium text-fg">
                      {t("report_views")} <span className="text-muted group-open:hidden">＋</span>
                    </summary>
                    <div className="pt-2">
                      <ReportViewsForm id={k.id} t={t} />
                    </div>
                  </details>
                )}
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto sm:block">
            <table className="tbl">
              <thead>
                <tr>
                  <th>{t("clip_col")}</th>
                  <th>{t("status")}</th>
                  <th className="text-right">{t("views")}</th>
                  <th className="text-right">{t("earned")}</th>
                  <th>{t("report_views")}</th>
                </tr>
              </thead>
              <tbody>
                {shownClips.map((k) => (
                  <tr key={k.id}>
                    <td className="max-w-64">
                      <ExtLink href={k.url} />
                      <div className="text-xs text-muted">
                        {k.campaign_title} · {PLATFORM_LABEL[k.platform]}
                      </div>
                      {k.reject_reason && <div className="text-xs text-rose">{k.reject_reason}</div>}
                      {k.status === "pending" && <TagWarning k={k} t={t} />}
                      <AppealBox k={k} t={t} />
                    </td>
                    <td>
                      {k.status === "approved" && k.frozen ? <Status s="pending" t={() => t("flagged")} /> : <Status s={k.status} t={t} />}
                    </td>
                    <td className="text-right font-mono">{k.views.toLocaleString()}</td>
                    <td className="text-right font-mono text-lime">{mmk(k.earned, t("ks"))}</td>
                    <td>
                      {k.status !== "rejected" && (
                        <ReportViewsForm id={k.id} t={t} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
            <ShowMore sp={sp} param="clips" shown={shownFor(sp, "clips")} total={clips.length} t={t} />
            <p className="mt-3 text-xs text-muted">
              {t("report_views_help")} {t("insights_help")}
            </p>
            <p className="mt-2 text-xs text-muted">{t("sticky_views_note")}</p>
            <p className="mt-2 rounded-lg border border-rose/30 bg-rose/5 p-3 text-xs text-rose/90"><Icon name="alert" className="mr-1.5 -mt-0.5 h-3.5 w-3.5" />{t("fraud_notice")}</p>
          </div>
        )}
      </section>
    </div>
  );
}

/** Manual view report (views, likes, comments + an analytics screenshot). Used by the table and the phone cards. */
function ReportViewsForm({ id, t }: { id: number; t: Awaited<ReturnType<typeof getT>>["t"] }) {
  return (
    <ActionForm action={reportViewsAction} reset compact className="flex flex-wrap items-center gap-1.5">
      <input type="hidden" name="clip_id" value={id} />
      <input name="views" required inputMode="numeric" placeholder={t("views")} className="input w-20 py-1 text-xs" />
      <input name="likes" required inputMode="numeric" placeholder={t("likes")} className="input w-16 py-1 text-xs" />
      <input name="comments" required inputMode="numeric" placeholder={t("comments")} className="input w-20 py-1 text-xs" />
      <input name="proof" type="file" required accept="image/png,image/jpeg,image/webp" className="w-40 text-xs text-muted file:mr-2 file:rounded file:border-0 file:bg-panel-2 file:px-2 file:py-1 file:text-fg" />
      <Submit variant="ghost" className="py-1 text-xs">
        ↑
      </Submit>
    </ActionForm>
  );
}

function SwitchRole({ to, t }: { to: "brand" | "clipper"; t: (k: Key) => string }) {
  const k = to === "brand" ? "brand" : "clipper";
  return (
    <section className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="font-semibold">{t(`sw_${k}_h` as Key)}</h2>
        <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted">{t(`sw_${k}_d` as Key)}</p>
      </div>
      <ActionForm action={switchRoleAction} className="shrink-0">
        <input type="hidden" name="to" value={to} />
        <Submit variant="ghost">{t(`sw_${k}_btn` as Key)}</Submit>
      </ActionForm>
    </section>
  );
}
