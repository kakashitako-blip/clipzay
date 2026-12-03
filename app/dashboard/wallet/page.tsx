import {
  availableBalance,
  heldEarnings,
  ledger,
  listWithdrawals,
} from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getT } from "@/lib/i18n";
import {
  MIN_WITHDRAW,
  mmk,
  PAY_LABEL,
  PAY_METHODS,
  PAYOUT_DAY,
  mmDate,
} from "@/lib/config";
import { savePayoutAction, withdrawAction } from "../../actions";
import { ActionForm, Submit } from "../../components/client";
import { Empty, Status } from "../../components/ui";
import { Icon } from "../../components/icons";

export const dynamic = "force-dynamic";

export default async function Wallet() {
  const user = await requireUser("clipper");
  const { t } = await getT();
  const bal = availableBalance(user.id);
  const held = heldEarnings(user.id);
  const rows = ledger(user.id);
  const wds = listWithdrawals({ userId: user.id });

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">{t("wallet")}</h1>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <div className="card p-6">
            <div className="text-sm text-muted">{t("balance")}</div>
            <div className="mt-1 font-mono text-4xl font-semibold text-lime">
              {mmk(bal, t("ks"))}
            </div>
            {held.amount > 0 && (
              <div className="mt-2 text-xs text-muted">
                <Icon name="lock" className="mr-1 -mt-0.5 h-3.5 w-3.5" />
                {t("on_hold")}:{" "}
                <span className="font-mono text-fg">
                  {mmk(held.amount, t("ks"))}
                </span>{" "}
                · {t("unlocks")} {mmDate(held.next)}
              </div>
            )}
            <ActionForm
              action={withdrawAction}
              reset
              className="mt-5 flex items-end gap-2"
            >
              <div className="flex-1">
                <label className="label">
                  {t("amount")} · min {mmk(MIN_WITHDRAW, t("ks"))}
                </label>
                <input
                  name="amount"
                  required
                  inputMode="numeric"
                  defaultValue={bal >= MIN_WITHDRAW ? bal : ""}
                  className="input font-mono"
                />
              </div>
              <Submit>{t("withdraw")}</Submit>
            </ActionForm>
            <p className="mt-3 text-xs text-muted">
              <Icon name="calendar" className="mr-1 -mt-0.5 h-3.5 w-3.5" />
              {t("payout_schedule").replace("{day}", PAYOUT_DAY)}
            </p>
          </div>

          <div className="card p-6">
            <h2 className="mb-3 font-bold">{t("payout_details")}</h2>
            <ActionForm action={savePayoutAction} className="space-y-3">
              <div>
                <label className="label">{t("payout_method")}</label>
                <select
                  name="method"
                  defaultValue={user.payout_method ?? "kbzpay"}
                  className="input"
                >
                  {PAY_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {PAY_LABEL[m]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">{t("payout_account")}</label>
                <input
                  name="account"
                  required
                  defaultValue={user.payout_account ?? user.phone ?? ""}
                  className="input font-mono"
                />
              </div>
              <div>
                <label className="label">{t("payout_name")}</label>
                <input
                  name="name"
                  required
                  defaultValue={user.payout_name ?? ""}
                  className="input"
                />
              </div>
              <Submit variant="ghost">{t("save")}</Submit>
            </ActionForm>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card p-5">
            <h2 className="mb-3 font-bold">{t("withdrawals")}</h2>
            {wds.length === 0 ? (
              <Empty>{t("nothing_here")}</Empty>
            ) : (
              <ul className="divide-y divide-line text-sm">
                {wds.map((w) => (
                  <li
                    key={w.id}
                    className="flex items-center justify-between gap-2 py-2"
                  >
                    <div>
                      <div className="font-mono">{mmk(w.amount, t("ks"))}</div>
                      <div className="text-xs text-muted">
                        {PAY_LABEL[w.method]} · {w.account} ·{" "}
                        {mmDate(w.created_at)}
                        {w.txn_ref && <> · #{w.txn_ref}</>}
                      </div>
                    </div>
                    <Status s={w.status} t={t} />
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="card p-5">
            <h2 className="mb-3 font-bold">{t("history")}</h2>
            {rows.length === 0 ? (
              <Empty>{t("nothing_here")}</Empty>
            ) : (
              <ul className="divide-y divide-line text-sm">
                {rows.map((r) => (
                  <li key={r.id} className="flex justify-between gap-3 py-2">
                    <div className="min-w-0">
                      <div>
                        {r.kind === "earning" ? "＋ " + (r.note ?? "") : r.note}
                      </div>
                      <div className="text-xs text-muted">
                        {mmDate(r.created_at)}
                        {r.amount > 0 &&
                          r.available_at &&
                          r.available_at >
                            new Date()
                              .toISOString()
                              .replace("T", " ")
                              .slice(0, 19) && (
                            <>
                              {" "}
                              · <Icon
                                name="lock"
                                className="-mt-0.5 h-3 w-3"
                              />{" "}
                              {mmDate(r.available_at)}
                            </>
                          )}
                      </div>
                    </div>
                    <div
                      className={`shrink-0 whitespace-nowrap font-mono ${r.amount > 0 ? "text-lime" : "text-muted"}`}
                    >
                      {r.amount > 0 ? "+" : ""}
                      {mmk(r.amount, t("ks"))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
