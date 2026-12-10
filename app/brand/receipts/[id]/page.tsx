import Link from "next/link";
import { notFound } from "next/navigation";
import { getSetting, receiptFor } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getT } from "@/lib/i18n";
import { FEE_PCT, mmDate, mmk, PAY_LABEL, type DepositMethod } from "@/lib/config";
import { PrintButton } from "../../../components/client";

export const dynamic = "force-dynamic";

// Receipt for an approved campaign deposit. Print → "Save as PDF" gives the brand a file to keep.
export default async function Receipt({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("brand");
  const { id } = await params;
  const r = receiptFor(Number(id), user.role === "admin" ? null : user.id);
  if (!r) notFound();
  const { t } = await getT();
  const company = getSetting("company_name") || "ShalClip";
  const address = getSetting("company_address");
  const phone = getSetting("company_phone");
  const fee = r.fee ?? Math.round((r.amount * FEE_PCT) / 100); // no stored fee = approved before 2026-12-10 (fee taken out of the deposit)
  const no = `R-${String(r.id).padStart(5, "0")}`;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {/* print only the receipt itself */}
      <style>{`@media print { header, footer, nav, .no-print { display: none !important } body { background: #fff } main { padding: 0 !important } }`}</style>
      <div className="no-print flex items-center justify-between">
        <Link href={`/brand/campaigns/${r.campaign_id}`} className="text-sm text-lime hover:underline">
          ← {r.title}
        </Link>
        <PrintButton label={t("rc_print")} />
      </div>

      <article className="card space-y-6 p-8 print:border-0 print:p-0">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-2xl font-semibold tracking-tight">
              <span className="text-lime">Shal</span>Clip
            </div>
            <div className="mt-2 text-xs leading-relaxed text-muted">
              {company}
              {address && <div className="whitespace-pre-line">{address}</div>}
              {phone && <div>{phone}</div>}
              <div>shalclip.com</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-lg font-bold">{t("rc_title")}</div>
            <div className="mt-1 font-mono text-sm">{no}</div>
            <div className="text-xs text-muted">{mmDate(r.decided_at ?? r.created_at)}</div>
            <span className="mt-2 inline-block rounded-full border border-ok/40 px-3 py-1 text-xs font-semibold text-ok">{t("rc_paid")}</span>
          </div>
        </div>

        <div className="rounded-xl bg-panel-2 p-4 text-sm print:border print:border-line print:bg-white">
          <div className="text-xs text-muted">{t("rc_billed_to")}</div>
          <div className="mt-0.5 font-semibold">{r.display_name}</div>
          <div className="text-xs text-muted">
            @{r.username}
            {r.phone ? ` · ${r.phone}` : ""}
          </div>
        </div>

        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-muted">
              <th className="pb-2 font-medium">{t("rc_item")}</th>
              <th className="pb-2 text-right font-medium">{t("amount")}</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-line">
              <td className="py-3">
                <div className="font-medium">{t("rc_line")}</div>
                <div className="text-xs text-muted">
                  {r.title} · C{r.campaign_id}
                </div>
              </td>
              <td className="py-3 text-right font-mono">{mmk(r.amount, t("ks"))}</td>
            </tr>
            <tr className="text-xs text-muted">
              <td className="pt-3">
                {t("rc_incl_fee")} ({FEE_PCT}%)
              </td>
              <td className="pt-3 text-right font-mono">{mmk(fee, t("ks"))}</td>
            </tr>
            <tr className="text-xs text-muted">
              <td className="pt-1">{t("rc_pool")}</td>
              <td className="pt-1 text-right font-mono">{mmk(r.amount - fee, t("ks"))}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-fg">
              <td className="pt-3 font-bold">{t("rc_total")}</td>
              <td className="pt-3 text-right font-mono text-lg font-bold">{mmk(r.amount, t("ks"))}</td>
            </tr>
          </tfoot>
        </table>

        <div className="grid gap-1 text-xs text-muted sm:grid-cols-2">
          <div>
            {t("payout_method")}: <span className="text-fg">{PAY_LABEL[r.method as DepositMethod] ?? r.method}</span>
          </div>
          <div>
            {t("txn_ref")}: <span className="font-mono text-fg">{r.txn_ref}</span>
          </div>
        </div>
        <p className="border-t border-line pt-4 text-[12px] leading-relaxed text-muted">{t("rc_note")}</p>
      </article>
    </div>
  );
}
