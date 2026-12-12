import Link from "next/link";
import { notFound } from "next/navigation";
import { getCampaign, getSetting, listClipsByCampaign, listDeposits, listPendingViewReports } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getT, type Key } from "@/lib/i18n";
import { CATEGORIES, categoryOf, compact, FEE_PCT, grossFor, MIN_DEPOSIT, mmk, refundDue, PAY_LABEL, PLATFORM_LABEL, receivingAccounts, mmDate, type DepositMethod } from "@/lib/config";
import { campaignCategoryAction, campaignStatusAction, changeCoverAction, depositAction } from "../../../actions";
import { coverSrc } from "@/lib/caption-tags";
import { ActionForm, Submit } from "../../../components/client";
import { Budget, Empty, ExtLink, Stat, Status } from "../../../components/ui";
import { ClipReviewList, FlaggedList, RiskBadge, ViewReportList } from "../../../components/review";
import { IconLabel } from "../../../components/icons";
import { ShowMore, shownFor, type SearchParams } from "../../../components/paging";

export const dynamic = "force-dynamic";

export default async function BrandCampaign({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const user = await requireUser("brand");
  const { id } = await params;
  const c = getCampaign(Number(id));
  if (!c || (c.brand_id !== user.id && user.role !== "admin")) notFound();
  const { t, lang } = await getT();
  const clips = listClipsByCampaign(c.id);
  const flagged = clips.filter((k) => k.status === "approved" && k.frozen);
  const pending = clips.filter((k) => k.status === "pending");
  const approved = clips.filter((k) => k.status === "approved");
  const reports = listPendingViewReports(c.brand_id).filter((r) => r.campaign_id === c.id);
  const deposits = listDeposits({ campaignId: c.id });
  const totalViews = approved.reduce((a, k) => a + k.views, 0);
  const mmqr = !!getSetting("mmqr_file");
  const mmqrName = getSetting("mmqr_name");
  const accounts = receivingAccounts();
  const payMethods: DepositMethod[] = [...(mmqr ? (["mmqr"] as const) : []), ...accounts.map((a) => a.method)];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">{c.title}</h1>
        <Status s={c.status} t={t} />
        <Link href={`/campaigns/${c.id}`} className="text-sm text-lime hover:underline">
          public page ↗
        </Link>
        <div className="ml-auto flex gap-2">
          {c.status !== "ended" &&
            (c.status === "active" ? (
              <ActionForm action={campaignStatusAction} compact>
                <input type="hidden" name="id" value={c.id} />
                <Submit name="status" value="paused" variant="ghost">
                  <IconLabel name="pause">{t("pause")}</IconLabel>
                </Submit>
              </ActionForm>
            ) : (
              c.pool > c.spent && (
                <ActionForm action={campaignStatusAction} compact>
                  <input type="hidden" name="id" value={c.id} />
                  <Submit name="status" value="active">
                    ▶ {t("resume")}
                  </Submit>
                </ActionForm>
              )
            ))}
          {c.status !== "ended" && (
            <ActionForm action={campaignStatusAction} compact>
              <input type="hidden" name="id" value={c.id} />
              <Submit name="status" value="ended" variant="danger">
                {t("end")}
              </Submit>
            </ActionForm>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label={t("pool")} value={mmk(c.pool, t("ks"))} />
        <Stat label={t("spent")} value={mmk(c.spent, t("ks"))} />
        <Stat label={t("views")} value={compact(totalViews)} />
        <Stat label={t("clips")} value={`${approved.length} / ${clips.length}`} />
      </div>
      <div className="card p-4">
        <Budget c={c} t={t} />
        {totalViews > 0 && (
          <div className="mt-2 text-xs text-muted">
            ≈ {mmk((c.spent / totalViews) * 1000, t("ks"))} / 1K views
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="min-w-0 space-y-6">
          {flagged.length > 0 && (
            <section className="card border-rose/40 p-5">
              <h2 className="mb-2 font-bold">
                <IconLabel name="flag">{t("flagged_clips")}</IconLabel> <span className="text-rose">({flagged.length})</span>
              </h2>
              <FlaggedList clips={flagged.slice(0, shownFor(sp, "flagged"))} t={t} lang={lang} isAdmin={user.role === "admin"} />
              <ShowMore sp={sp} param="flagged" shown={shownFor(sp, "flagged")} total={flagged.length} t={t} />
            </section>
          )}
          <section className="card p-5">
            <h2 className="mb-2 font-bold">
              {t("review_clips")} <span className="text-muted">({pending.length})</span>
            </h2>
            <ClipReviewList clips={pending.slice(0, shownFor(sp, "pending"))} t={t} lang={lang} />
            <ShowMore sp={sp} param="pending" shown={shownFor(sp, "pending")} total={pending.length} t={t} />
          </section>
          <section className="card p-5">
            <h2 className="mb-2 font-bold">
              {t("view_reports")} <span className="text-muted">({reports.length})</span>
            </h2>
            <ViewReportList reports={reports.slice(0, shownFor(sp, "reports"))} t={t} />
            <ShowMore sp={sp} param="reports" shown={shownFor(sp, "reports")} total={reports.length} t={t} />
          </section>
          <section className="card p-5">
            <h2 className="mb-2 font-bold">
              {t("approved")} <span className="text-muted">({approved.length})</span>
            </h2>
            {approved.length === 0 ? (
              <Empty>{t("nothing_here")}</Empty>
            ) : (
              <>
              <div className="overflow-x-auto">
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>{t("clip_col")}</th>
                      <th className="text-right">{t("views")}</th>
                      <th className="text-right">{t("earned")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {approved.slice(0, shownFor(sp, "approved")).map((k) => (
                      <tr key={k.id}>
                        <td>
                          <ExtLink href={k.url} />
                          <div className="text-xs text-muted">
                            {PLATFORM_LABEL[k.platform]} · @{k.handle} · {k.clipper_name}
                          </div>
                          <RiskBadge k={k} lang={lang} />
                        </td>
                        <td className="text-right font-mono">{k.views.toLocaleString()}</td>
                        <td className="text-right font-mono">{mmk(k.earned, t("ks"))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
                <ShowMore sp={sp} param="approved" shown={shownFor(sp, "approved")} total={approved.length} t={t} />
              </>
            )}
          </section>
        </div>

        <aside className="min-w-0 space-y-6">
          <section className="card p-5">
            <h2 className="font-bold">{t("cat_title")}</h2>
            {/* keyed on the saved value: React resets the form after the action, so remount it showing the new one */}
            <ActionForm key={categoryOf(c)} action={campaignCategoryAction} compact className="mt-3 flex gap-2">
              <input type="hidden" name="id" value={c.id} />
              <select name="category" defaultValue={categoryOf(c)} aria-label={t("cat_title")} className="input min-w-0 flex-1">
                {CATEGORIES[c.kind].map((k) => (
                  <option key={k} value={k}>
                    {t(`cat_${k}` as Key)}
                  </option>
                ))}
              </select>
              <Submit variant="ghost" className="shrink-0">{t("cat_save")}</Submit>
            </ActionForm>
          </section>
          <section className="card overflow-hidden">
            {coverSrc(c.cover) ? (
              <div className="aspect-[2/1] bg-panel-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={coverSrc(c.cover)!} alt="" className="h-full w-full object-cover" />
              </div>
            ) : (
              <div className="flex aspect-[2/1] items-center justify-center bg-panel-2 px-6 text-center text-xs leading-relaxed text-muted">
                {t("cover_none")}
              </div>
            )}
            <div className="space-y-3 p-5">
              <h2 className="font-bold"><IconLabel name="film">{t("cover_title")}</IconLabel></h2>
              <ActionForm action={changeCoverAction} reset className="space-y-3">
                <input type="hidden" name="id" value={c.id} />
                <input
                  name="cover"
                  type="file"
                  required
                  accept="image/png,image/jpeg,image/webp"
                  className="w-full text-xs text-muted file:mr-2 file:rounded-full file:border-0 file:bg-panel-2 file:px-3 file:py-1.5 file:text-fg"
                />
                <p className="text-xs text-muted">{t("cover_h")}</p>
                <Submit className="w-full py-2 text-sm">{t(c.cover ? "cover_change" : "cover_add")}</Submit>
              </ActionForm>
              {c.cover && (
                <ActionForm action={changeCoverAction} compact>
                  <input type="hidden" name="id" value={c.id} />
                  <input type="hidden" name="remove" value="1" />
                  <Submit variant="ghost" className="w-full py-2 text-xs text-muted">
                    {t("cover_remove")}
                  </Submit>
                </ActionForm>
              )}
            </div>
          </section>
          {c.status !== "ended" && (
            <section className="card space-y-4 p-5">
              <h2 className="font-bold"><IconLabel name="card">{t("fund")}</IconLabel></h2>
              {!mmqr && accounts.length === 0 ? (
                <p className="rounded-xl bg-panel-2 p-4 text-sm text-muted">{t("pay_soon")}</p>
              ) : (
                <>
                  {mmqr ? (
                    <div className="space-y-3">
                      <div className="mx-auto w-full max-w-[15rem] rounded-2xl border border-line bg-panel p-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/api/mmqr" alt="ShalClip MMQR" className="w-full" />
                        {mmqrName && <div className="mt-2 text-center text-xs font-semibold">{mmqrName}</div>}
                      </div>
                      <ol className="space-y-1.5 text-xs leading-relaxed text-fg/80">
                        <li>1. {t("mmqr_s1")}</li>
                        <li>2. {t("mmqr_s2")}</li>
                        <li>
                          3. {t("mmqr_s3")} <span className="rounded bg-panel-2 px-1.5 py-0.5 font-mono font-semibold text-fg">ShalClip C{c.id}</span>
                        </li>
                        <li>4. {t("mmqr_s4")}</li>
                      </ol>
                    </div>
                  ) : (
                    <p className="text-xs text-muted">{t("fund_help")}</p>
                  )}
                  {accounts.length > 0 && (
                    <ul className="space-y-2">
                      {accounts.map((a) => (
                        <li key={a.method} className="rounded-lg bg-panel-2 p-3 text-sm">
                          <div className="text-xs text-muted">{PAY_LABEL[a.method]}</div>
                          <div className="font-mono">{a.number}</div>
                          <div className="text-xs">{a.name}</div>
                        </li>
                      ))}
                    </ul>
                  )}
              <ActionForm action={depositAction} reset className="space-y-3">
                <input type="hidden" name="campaign_id" value={c.id} />
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="label">{t("amount")}</label>
                    <input name="amount" required inputMode="numeric" placeholder={String(grossFor(MIN_DEPOSIT))} className="input font-mono" />
                  </div>
                  <div>
                    <label className="label">{t("payout_method")}</label>
                    <select name="method" className="input">
                      {payMethods.map((m) => (
                        <option key={m} value={m}>
                          {PAY_LABEL[m]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="label">{t("txn_ref")}</label>
                  <input name="txn_ref" required className="input font-mono" />
                </div>
                <div>
                  <label className="label">{t("screenshot")}</label>
                  <input name="proof" type="file" accept="image/png,image/jpeg,image/webp" className="text-xs text-muted file:mr-2 file:rounded file:border-0 file:bg-panel-2 file:px-2 file:py-1 file:text-fg" />
                </div>
                <p className="text-[12px] text-muted">
                  {t("fee_on_top")
                    .replace("{pct}", String(FEE_PCT))
                    .replace("{pool}", mmk(100_000, t("ks")))
                    .replace("{pay}", mmk(grossFor(100_000), t("ks")))}
                </p>
                <Submit className="w-full">{t("fund")}</Submit>
              </ActionForm>
                </>
              )}
            </section>
          )}
          <section className="card p-5">
            <h2 className="mb-3 font-bold">{t("deposits")}</h2>
            {deposits.length === 0 ? (
              <Empty>{t("nothing_here")}</Empty>
            ) : (
              <ul className="divide-y divide-line text-sm">
                {deposits.map((d) => (
                  <li key={d.id} className="flex items-center justify-between py-2">
                    <div>
                      <div className="font-mono">{mmk(d.amount, t("ks"))}</div>
                      <div className="text-xs text-muted">
                        {d.method === "house" ? t("house_funded") : `${PAY_LABEL[d.method]} · #${d.txn_ref}`} · {mmDate(d.created_at)}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {d.status === "approved" && d.method !== "house" && (
                        <Link href={`/brand/receipts/${d.id}`} className="text-xs text-lime hover:underline">
                          {t("receipt")}
                        </Link>
                      )}
                      <Status s={d.status} t={t} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {c.status === "ended" && refundDue(c) > 0 && (
              <p className="mt-3 text-xs text-warn">
                {t("refund_due")}: {mmk(refundDue(c), t("ks"))}
              </p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
