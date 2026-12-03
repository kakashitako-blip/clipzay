import Link from "next/link";
import { listSocialAccounts } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getT, type Key } from "@/lib/i18n";
import { ACTIVE_PLATFORMS, PAY_LABEL, PLATFORM_LABEL, mmDate } from "@/lib/config";
import { tiktokLoginConfigured } from "@/lib/tiktok-auth";
import { changePasswordAction, updateProfileAction } from "../../actions";
import { ActionForm, Submit } from "../../components/client";
import { Status } from "../../components/ui";
import { IconLabel } from "../../components/icons";
import { TelegramCard } from "../../components/telegram";

export const dynamic = "force-dynamic";

export default async function Profile() {
  const user = await requireUser();
  const { t } = await getT();
  const accounts = listSocialAccounts(user.id).filter((a) => ACTIVE_PLATFORMS.includes(a.platform));
  const avatar = accounts.find((a) => a.avatar_url)?.avatar_url;
  const isClipper = user.role === "clipper";

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">{t("pf_title")}</h1>

      {user.banned ? <div className="rounded-2xl bg-rose/5 px-4 py-3 text-sm text-rose"><IconLabel name="ban">{t("banned_banner")}</IconLabel></div> : null}

      <section className="flex items-center gap-4 rounded-[1.6rem] bg-night p-6 text-white">
        {avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatar} alt="" referrerPolicy="no-referrer" className="h-16 w-16 rounded-full object-cover" />
        ) : (
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-grad text-2xl font-semibold text-white">
            {user.display_name.trim().charAt(0).toUpperCase()}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="truncate text-xl font-semibold">{user.display_name}</div>
          <div className="text-sm text-white/60">@{user.username}</div>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-white/10 px-2.5 py-1">{t(`pf_role_${user.role}` as Key)}</span>
            <span className="rounded-full bg-emerald-400/15 px-2.5 py-1 text-emerald-300">● {t("pf_logged_in")}</span>
          </div>
        </div>
        <div className="hidden text-right text-xs text-white/50 sm:block">
          {t("pf_member_since")}
          <div className="mt-0.5 font-mono text-white/80">{mmDate(user.created_at)}</div>
        </div>
      </section>

      <TelegramCard userId={user.id} role={user.role} t={t} />

      {isClipper && (
        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-bold">{t("pf_tiktok")}</h2>
            <Link href="/dashboard/accounts" className="shrink-0 whitespace-nowrap text-sm font-medium text-lime hover:underline">
              {t("pf_manage")} →
            </Link>
          </div>
          {accounts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line p-5 text-center text-sm text-muted">
              <p>{t("pf_no_tiktok")}</p>
              <a
                href={tiktokLoginConfigured() ? "/api/auth/tiktok/start" : "/dashboard/accounts"}
                className="btn btn-primary mt-3"
              >
                {t("tt_continue")}
              </a>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {accounts.map((a) => (
                <li key={a.id} className="flex items-center gap-3 py-3">
                  {a.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={a.avatar_url} alt="" referrerPolicy="no-referrer" className="h-9 w-9 rounded-full object-cover" />
                  ) : (
                    <span className="h-9 w-9 rounded-full bg-panel-2" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">@{a.handle}</div>
                    <div className="text-xs text-muted">
                      {PLATFORM_LABEL[a.platform]}
                      {a.display_name && <> · {a.display_name}</>}
                    </div>
                  </div>
                  {a.verified_via === "tiktok_login" ? (
                    <span className="pill border-lime/40 text-lime"><IconLabel name="check">{t("pf_connected")}</IconLabel></span>
                  ) : (
                    <Status s={a.status} t={t} />
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {isClipper && (
        <section className="card p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="font-bold">{t("pf_payout")}</h2>
            <Link href="/dashboard/wallet" className="shrink-0 whitespace-nowrap text-sm font-medium text-lime hover:underline">
              {t("pf_manage")} →
            </Link>
          </div>
          {user.payout_method && user.payout_account ? (
            <div className="text-sm">
              <span className="font-medium">{PAY_LABEL[user.payout_method]}</span>
              <span className="mx-2 font-mono">{user.payout_account}</span>
              <span className="text-muted">{user.payout_name}</span>
            </div>
          ) : (
            <p className="text-sm text-muted">{t("pf_payout_none")}</p>
          )}
        </section>
      )}

      {user.role !== "clipper" && (
        <Link href="/dashboard" className="card block p-5 font-medium hover:bg-panel-2">
          {t("pf_campaigns")} →
        </Link>
      )}

      <section className="card p-5">
        <h2 className="mb-3 font-bold">{t("pf_edit")}</h2>
        <ActionForm action={updateProfileAction} className="space-y-3">
          <div>
            <label className="label">{t("display_name")}</label>
            <input name="display_name" required minLength={2} maxLength={40} defaultValue={user.display_name} className="input w-full" />
          </div>
          <div>
            <label className="label">{t("phone")}</label>
            <input name="phone" maxLength={20} defaultValue={user.phone ?? ""} className="input w-full" />
          </div>
          <Submit>{t("save")}</Submit>
        </ActionForm>
      </section>

      <section className="card p-5">
        <h2 className="mb-3 font-bold">{t("pf_password")}</h2>
        <ActionForm action={changePasswordAction} reset className="space-y-3">
          <div>
            <label className="label">{t("pf_current_pw")}</label>
            <input name="current" type="password" required autoComplete="current-password" className="input w-full" />
          </div>
          <div>
            <label className="label">{t("pf_new_pw")}</label>
            <input name="next" type="password" required minLength={8} autoComplete="new-password" className="input w-full" />
          </div>
          <Submit>{t("pf_password")}</Submit>
        </ActionForm>
      </section>
    </div>
  );
}
