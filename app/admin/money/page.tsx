import Link from "next/link";
import { redirect } from "next/navigation";
import { getSetting, moneyOverview, payoutSheet } from "@/lib/db";
import { currentUser } from "@/lib/session";
import { getT } from "@/lib/i18n";
import { mmDate, mmk, PAY_LABEL, PAYOUT_DAY, type DepositMethod } from "@/lib/config";
import { DAY_MY } from "@/lib/faq";
import { savePaymentSettingsAction } from "../../actions";
import { ActionForm, Submit } from "../../components/client";
import { Empty } from "../../components/ui";

export const dynamic = "force-dynamic";

// Admin money desk: what the ShalClip account should hold (to check against the bank), the Friday payout sheet,
// and payment setup (MMQR + company details for receipts).
export default async function Money() {
  const user = await currentUser();
  if (!user || user.role !== "admin") redirect("/");
  const { t, lang } = await getT();
  const m = moneyOverview();
  const day = lang === "my" ? (DAY_MY[PAYOUT_DAY] ?? PAYOUT_DAY) : PAYOUT_DAY;
  const sheet = payoutSheet();
  const ks = (n: number) => mmk(n, t("ks"));
  const mmqr = getSetting("mmqr_file");

  const Row = ({ label, value, sub, strong }: { label: string; value: number; sub?: string; strong?: boolean }) => (
    <div className={`flex items-baseline justify-between gap-4 py-2 ${strong ? "border-t-2 border-fg pt-3" : "border-b border-line"}`}>
      <div>
        <div className={strong ? "font-bold" : "text-sm"}>{label}</div>
        {sub && <div className="text-xs text-muted">{sub}</div>}
      </div>
      <div className={`shrink-0 whitespace-nowrap font-mono ${strong ? "text-lg font-bold" : "text-sm"}`}>{ks(value)}</div>
    </div>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-semibold tracking-tight">{t("mo_title")}</h1>
        <Link href="/admin" className="text-sm text-lime hover:underline">
          ← {t("admin")}
        </Link>
      </div>

      <section className="card p-5">
        <h2 className="font-bold">{t("mo_should")}</h2>
        <p className="mb-3 mt-1 text-xs text-muted">{t("mo_should_h")}</p>
        <Row label={t("mo_unspent")} sub={m.refundDue > 0 ? `${t("mo_refund_due")}: ${ks(m.refundDue)}` : undefined} value={m.brandUnspent} />
        <Row label={t("mo_owed")} sub={`${t("mo_held")}: ${ks(m.clipperHeld)} · ${t("mo_pending_w")}: ${ks(m.pendingWithdrawals)}`} value={m.clipperOwed} />
        <Row label={t("mo_fee")} value={m.fee} />
        {m.houseLeft > 0 && <Row label={t("mo_house_left")} value={m.houseLeft} />}
        <Row label={t("mo_total")} value={m.shouldHold} strong />
        <div className={`mt-4 grid grid-cols-1 gap-2 text-center text-xs ${m.house > 0 ? "sm:grid-cols-4" : "sm:grid-cols-3"}`}>
          <div className="rounded-xl bg-panel-2 p-3">
            <div className="text-muted">{t("mo_in")}</div>
            <div className="mt-1 font-mono text-sm text-fg">{ks(m.deposited)}</div>
          </div>
          {m.house > 0 && (
            <div className="rounded-xl bg-panel-2 p-3">
              <div className="text-muted">{t("mo_house")}</div>
              <div className="mt-1 font-mono text-sm text-fg">{ks(m.house)}</div>
            </div>
          )}
          <div className="rounded-xl bg-panel-2 p-3">
            <div className="text-muted">{t("mo_out")}</div>
            <div className="mt-1 font-mono text-sm text-fg">{ks(m.paidOut)}</div>
          </div>
          <div className="rounded-xl bg-panel-2 p-3">
            <div className="text-muted">{t("mo_refunded")}</div>
            <div className="mt-1 font-mono text-sm text-fg">{ks(m.refunded)}</div>
          </div>
        </div>
        {m.pendingDeposits.n > 0 && (
          <p className="mt-3 text-xs text-wait">
            {t("mo_pending_d").replace("{n}", String(m.pendingDeposits.n))}: {ks(m.pendingDeposits.total)}
          </p>
        )}
      </section>

      <section className="card p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-bold">
              {t("mo_payouts")} <span className="text-muted">({sheet.length})</span>
            </h2>
            <p className="text-xs text-muted">{t("mo_payouts_h").replace("{day}", day)}</p>
          </div>
          {sheet.length > 0 && (
            <a href="/api/admin/payouts" className="btn btn-ghost py-2 text-xs">
              ⬇ CSV
            </a>
          )}
        </div>
        {sheet.length === 0 ? (
          <Empty>{t("nothing_here")}</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Clipper</th>
                  <th>{t("payout_method")}</th>
                  <th className="text-right">{t("amount")}</th>
                </tr>
              </thead>
              <tbody>
                {sheet.map((w) => (
                  <tr key={w.id}>
                    <td className="font-mono text-xs">{w.id}</td>
                    <td>
                      {w.display_name} <span className="text-xs text-muted">@{w.username}</span>
                      {w.banned ? <span className="ml-1 text-xs text-rose">BANNED</span> : null}
                      <div className="text-xs text-muted">{mmDate(w.created_at)}</div>
                    </td>
                    <td>
                      {PAY_LABEL[w.method as DepositMethod] ?? w.method}
                      <div className="font-mono text-xs">{w.account}</div>
                      <div className="text-xs text-muted">{w.account_name}</div>
                    </td>
                    <td className="text-right font-mono">{ks(w.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-muted">{t("mo_payouts_after")}</p>
      </section>

      <section className="card p-5">
        <h2 className="font-bold">{t("mo_setup")}</h2>
        <p className="mb-4 mt-1 text-xs text-muted">{t("mo_setup_h")}</p>
        <ActionForm action={savePaymentSettingsAction} className="space-y-4">
          <div className="flex flex-wrap items-start gap-4">
            {mmqr ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src="/api/mmqr" alt="MMQR" className="h-32 w-32 rounded-xl border border-line bg-white object-contain p-1" />
            ) : (
              <div className="flex h-32 w-32 items-center justify-center rounded-xl border border-dashed border-line text-center text-xs text-muted">
                {t("mo_no_qr")}
              </div>
            )}
            <div className="min-w-[12rem] flex-1 space-y-2">
              <label className="label">MMQR</label>
              <input
                name="mmqr"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="w-full text-xs text-muted file:mr-2 file:rounded-full file:border-0 file:bg-panel-2 file:px-3 file:py-1.5 file:text-fg"
              />
              <label className="label">{t("mo_qr_name")}</label>
              <input name="mmqr_name" defaultValue={getSetting("mmqr_name") ?? ""} placeholder="ShalClip Co., Ltd." className="input" />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">{t("mo_company")}</label>
              <input name="company_name" defaultValue={getSetting("company_name") ?? ""} placeholder="ShalClip Co., Ltd." className="input" />
            </div>
            <div>
              <label className="label">{t("phone")}</label>
              <input name="company_phone" defaultValue={getSetting("company_phone") ?? ""} placeholder="09…" className="input" />
            </div>
          </div>
          <div>
            <label className="label">{t("mo_address")}</label>
            <textarea name="company_address" rows={2} defaultValue={getSetting("company_address") ?? ""} className="input" />
          </div>
          <Submit className="w-full">{t("save")}</Submit>
        </ActionForm>
        {mmqr && (
          <ActionForm action={savePaymentSettingsAction} compact className="mt-2">
            <input type="hidden" name="remove_mmqr" value="1" />
            <Submit variant="ghost" className="w-full py-2 text-xs text-muted">
              {t("mo_remove_qr")}
            </Submit>
          </ActionForm>
        )}
      </section>
    </div>
  );
}
