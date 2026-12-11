import Link from "next/link";
import { redirect } from "next/navigation";
import {
  expireCampaigns,
  listAllCampaigns,
  listDeposits,
  listFlaggedClips,
  listOpenAppeals,
  listPendingClips,
  listPendingViewReports,
  listWithdrawals,
  pendingSocialAccounts,
  platformStats,
} from "@/lib/db";
import { currentUser } from "@/lib/session";
import { getT } from "@/lib/i18n";
import { compact, mmk, PAY_LABEL, PLATFORM_LABEL, refundDue } from "@/lib/config";
import {
  decideAccountAction,
  decideDepositAction,
  decideWithdrawalAction,
  houseFundAction,
  refreshViewsAction,
  refundAction,
} from "../actions";
import { ActionForm, Submit } from "../components/client";
import { Empty, ExtLink, ProofLink, Stat, Status } from "../components/ui";
import { ClipReviewList, FlaggedList, ViewReportList } from "../components/review";
import { ShowMore, shownFor, type SearchParams } from "../components/paging";
import { AppealList } from "../components/appeal";
import { IconLabel } from "../components/icons";

export const dynamic = "force-dynamic";

function Section({ title, count, children }: { title: React.ReactNode; count?: number; children: React.ReactNode }) {
  return (
    <section className="card p-5">
      <h2 className="mb-2 font-bold">
        {title} {count !== undefined && <span className={count ? "text-wait" : "text-muted"}>({count})</span>}
      </h2>
      {children}
    </section>
  );
}

export default async function Admin({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const user = await currentUser();
  if (!user || user.role !== "admin") redirect("/");
  expireCampaigns();
  const { t, lang } = await getT();
  const s = platformStats();
  const flagged = listFlaggedClips();
  const appeals = listOpenAppeals();
  const deposits = listDeposits({ status: "pending" });
  const withdrawals = listWithdrawals({ status: "pending" });
  const accounts = pendingSocialAccounts();
  const reports = listPendingViewReports();
  const clips = listPendingClips();
  const campaigns = listAllCampaigns();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="mr-auto text-3xl font-semibold tracking-tight">{t("admin")}</h1>
        <Link href="/admin/money" className="btn btn-primary py-2 text-sm">
          {t("mo_title")}
        </Link>
        <ActionForm action={refreshViewsAction} className="text-right">
          <Submit variant="ghost">↻ {t("refresh_views")}</Submit>
        </ActionForm>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label={t("fee")} value={mmk(s.fees, t("ks"))} />
        <Stat label={t("earned")} value={mmk(s.earned, t("ks"))} />
        <Stat label={t("paid")} value={mmk(s.paid, t("ks"))} />
        <Stat label={t("views")} value={compact(s.views)} />
      </div>

      <Section title={<IconLabel name="flag">{t("flagged_clips")}</IconLabel>} count={flagged.length}>
        <FlaggedList clips={flagged.slice(0, shownFor(sp, "flagged"))} t={t} lang={lang} isAdmin />
        <ShowMore sp={sp} param="flagged" shown={shownFor(sp, "flagged")} total={flagged.length} t={t} />
      </Section>

      <Section title={<IconLabel name="scale">{t("appeals")}</IconLabel>} count={appeals.length}>
        <AppealList clips={appeals} t={t} />
      </Section>

      <Section title={<IconLabel name="card">{t("deposits")}</IconLabel>} count={deposits.length}>
        {deposits.length === 0 ? (
          <Empty>{t("nothing_here")}</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {deposits.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                <div className="min-w-0 flex-1 basis-72">
                  <div>
                    <span className="font-mono text-lime">{mmk(d.amount, t("ks"))}</span> · {d.method === "house" ? t("house_funded") : PAY_LABEL[d.method]} ·{" "}
                    <span className="font-mono">#{d.txn_ref}</span> <ProofLink file={d.proof} label={t("screenshot")} />
                    {d.dup_ref ? <span className="pill ml-1 border-rose/50 text-rose"><IconLabel name="alert">{t("dup_ref")}</IconLabel></span> : null}
                  </div>
                  <div className="text-xs text-muted">
                    @{d.username} · {d.campaign_title} · {d.created_at}
                  </div>
                </div>
                <ActionForm action={decideDepositAction} compact className="flex gap-2">
                  <input type="hidden" name="id" value={d.id} />
                  <input name="note" placeholder="note" className="input w-32 py-1.5 text-xs" />
                  <Submit name="decision" value="approve" className="py-1.5 text-xs">
                    {t("approve")}
                  </Submit>
                  <Submit name="decision" value="reject" variant="danger" className="py-1.5 text-xs">
                    {t("reject")}
                  </Submit>
                </ActionForm>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={<IconLabel name="banknote">{t("withdrawals")}</IconLabel>} count={withdrawals.length}>
        {withdrawals.length === 0 ? (
          <Empty>{t("nothing_here")}</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {withdrawals.map((w) => (
              <li key={w.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                <div className="min-w-0 flex-1 basis-72">
                  <div>
                    <span className="font-mono text-lime">{mmk(w.amount, t("ks"))}</span> → {PAY_LABEL[w.method]}{" "}
                    <span className="font-mono">{w.account}</span> ({w.account_name})
                  </div>
                  <div className="text-xs text-muted">
                    @{w.username} · {w.created_at}
                  </div>
                  {w.banned === 1 && <span className="pill mt-1 border-rose/50 text-rose"><IconLabel name="ban">{t("badge_banned")}</IconLabel></span>}
                  {w.under_review === 1 && <span className="pill mt-1 border-wait/60 text-wait"><IconLabel name="alert">{t("badge_review")}</IconLabel></span>}
                </div>
                <ActionForm action={decideWithdrawalAction} compact className="flex flex-wrap gap-2">
                  <input type="hidden" name="id" value={w.id} />
                  <input name="txn_ref" placeholder={t("txn_ref")} className="input w-32 py-1.5 text-xs" />
                  <input name="note" placeholder="note" className="input w-28 py-1.5 text-xs" />
                  <Submit name="decision" value="paid" className="py-1.5 text-xs">
                    {t("mark_paid")}
                  </Submit>
                  <Submit name="decision" value="reject" variant="danger" className="py-1.5 text-xs">
                    {t("reject")}
                  </Submit>
                </ActionForm>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title={<IconLabel name="idCard">{t("social_accounts")}</IconLabel>} count={accounts.length}>
          {accounts.length === 0 ? (
            <Empty>{t("nothing_here")}</Empty>
          ) : (
            <ul className="divide-y divide-line">
              {accounts.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                  <div className="min-w-0 flex-1 basis-72">
                    <ExtLink href={a.profile_url}>@{a.handle}</ExtLink>
                    <div className="text-xs text-muted">
                      {PLATFORM_LABEL[a.platform]} · @{a.username} · code <span className="font-mono text-fg">{a.verify_code}</span>
                    </div>
                  </div>
                  <ActionForm action={decideAccountAction} compact className="flex gap-2">
                    <input type="hidden" name="id" value={a.id} />
                    <Submit name="decision" value="verify" className="py-1.5 text-xs">
                      {t("approve")}
                    </Submit>
                    <Submit name="decision" value="reject" variant="danger" className="py-1.5 text-xs">
                      {t("reject")}
                    </Submit>
                  </ActionForm>
                </li>
              ))}
            </ul>
          )}
        </Section>
        <Section title={<IconLabel name="camera">{t("view_reports")}</IconLabel>} count={reports.length}>
          <ViewReportList reports={reports.slice(0, shownFor(sp, "reports"))} t={t} />
          <ShowMore sp={sp} param="reports" shown={shownFor(sp, "reports")} total={reports.length} t={t} />
        </Section>
      </div>

      <Section title={<IconLabel name="scissors">{t("review_clips")}</IconLabel>} count={clips.length}>
        <ClipReviewList clips={clips.slice(0, shownFor(sp, "pending"))} t={t} lang={lang} showCampaign />
        <ShowMore sp={sp} param="pending" shown={shownFor(sp, "pending")} total={clips.length} t={t} />
      </Section>

      <Section title={t("house_title")}>
        <p className="mb-3 text-xs text-muted">{t("house_help")}</p>
        {campaigns.some((c) => c.status !== "ended") ? (
          <ActionForm action={houseFundAction} reset className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,2fr)_auto] sm:items-end">
            <div>
              <label className="label">Campaign</label>
              <select name="campaign_id" required className="input">
                {campaigns
                  .filter((c) => c.status !== "ended")
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} · {c.brand_name} ({t(c.status)})
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="label">{t("amount")}</label>
              <input name="amount" required inputMode="numeric" placeholder="100000" className="input font-mono" />
            </div>
            <div>
              <label className="label">{t("house_note")}</label>
              <input name="note" maxLength={200} placeholder="Beta" className="input" />
            </div>
            <Submit>{t("house_add")}</Submit>
          </ActionForm>
        ) : (
          <Empty>{t("nothing_here")}</Empty>
        )}
      </Section>

      <Section title={t("campaigns")}>
        <div className="overflow-x-auto">
          <table className="tbl">
            <thead>
              <tr>
                <th>Campaign</th>
                <th>{t("status")}</th>
                <th className="text-right">{t("pool")}</th>
                <th className="text-right">{t("spent")}</th>
                <th className="text-right">{t("fee")}</th>
                <th className="text-right">{t("house_col")}</th>
                <th className="text-right">{t("refund_due")}</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map((c) => {
                const due = c.status === "ended" ? refundDue(c) : 0;
                return (
                  <tr key={c.id}>
                    <td>
                      <a href={`/brand/campaigns/${c.id}`} className="hover:text-lime">
                        {c.title}
                      </a>
                      <div className="text-xs text-muted">{c.brand_name}</div>
                    </td>
                    <td>
                      <Status s={c.status} t={t} />
                    </td>
                    <td className="text-right font-mono">{mmk(c.pool, t("ks"))}</td>
                    <td className="text-right font-mono">{mmk(c.spent, t("ks"))}</td>
                    <td className="text-right font-mono">{mmk(c.fee, t("ks"))}</td>
                    <td className="text-right font-mono">{c.house > 0 ? mmk(c.house, t("ks")) : <span className="text-muted">—</span>}</td>
                    <td className="text-right">
                      {due > 0 ? (
                        <ActionForm action={refundAction} compact className="flex items-center justify-end gap-2">
                          <input type="hidden" name="id" value={c.id} />
                          <span className="font-mono text-warn">{mmk(due, t("ks"))}</span>
                          <Submit variant="ghost" className="px-2 py-1 text-xs">
                            {t("refund")}
                          </Submit>
                        </ActionForm>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
