import { listSocialAccounts } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getT, type Key } from "@/lib/i18n";
import { ACTIVE_PLATFORMS, BIO_VERIFY, PLATFORM_LABEL } from "@/lib/config";
import { tiktokLoginConfigured } from "@/lib/tiktok-auth";
import { addAccountAction, checkAccountAction, removeAccountAction } from "../../actions";
import { ActionForm, CopyCode, Submit } from "../../components/client";
import { compact } from "@/lib/config";
import { Empty, ExtLink, Status } from "../../components/ui";
import { IconLabel } from "../../components/icons";

export const dynamic = "force-dynamic";

const TT_MSG: Record<string, { key: Key; good: boolean }> = {
  ok: { key: "tt_ok", good: true },
  ok_noviews: { key: "tt_ok_noviews", good: true },
  denied: { key: "tt_denied", good: false },
  state: { key: "tt_state", good: false },
  noprofile: { key: "tt_noprofile", good: false },
  error: { key: "tt_error", good: false },
  off: { key: "tt_off", good: false },
  tiktok_linked_elsewhere: { key: "tt_linked_elsewhere", good: false },
  handle_taken: { key: "tt_handle_taken", good: false },
};

function TikTokMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden fill="currentColor">
      <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5 2.6 2.6 0 0 1-2.6-2.6 2.6 2.6 0 0 1 3.37-2.48V9.66a5.73 5.73 0 0 0-.77-.05A5.68 5.68 0 0 0 4.2 15.3 5.68 5.68 0 0 0 9.86 21a5.68 5.68 0 0 0 5.68-5.68V9.01a7.33 7.33 0 0 0 4.29 1.38V7.3s-1.88.09-3.23-1.48Z" />
    </svg>
  );
}

export default async function Accounts({ searchParams }: { searchParams: Promise<{ tt?: string }> }) {
  const user = await requireUser("clipper");
  const { t } = await getT();
  const { tt } = await searchParams;
  const msg = tt && Object.hasOwn(TT_MSG, tt) ? TT_MSG[tt] : undefined;
  const accounts = listSocialAccounts(user.id).filter((a) => ACTIVE_PLATFORMS.includes(a.platform));
  const loginOn = tiktokLoginConfigured();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">{t("accounts")}</h1>

      {msg && (
        <div className={`rounded-2xl px-4 py-3 text-sm ${msg.good ? "bg-ok/10 text-ok" : "bg-rose/5 text-rose"}`}>
          {t(msg.key)}
        </div>
      )}

      <div className="rounded-[1.6rem] bg-night p-6 text-white">
        <p className="text-sm leading-relaxed text-white/75">{t("tt_why")}</p>
        {loginOn ? (
          <a href="/api/auth/tiktok/start" className="btn mt-5 w-full bg-white py-3.5 text-base text-[#0d1630] hover:bg-white/90">
            <TikTokMark /> {t("tt_continue")}
          </a>
        ) : (
          <div className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-white/10 py-3.5 text-sm text-white/60">
            <TikTokMark /> {t("tt_off")}
          </div>
        )}
      </div>

      {BIO_VERIFY && (
      <details className="card p-5" open={!loginOn || undefined}>
        <summary className="cursor-pointer text-sm font-medium">{t("tt_or_bio")}</summary>
        <ActionForm action={addAccountAction} reset className="mt-4 flex flex-wrap items-end gap-2">
          <div>
            <label className="label">{t("platform")}</label>
            <select name="platform" className="input">
              {ACTIVE_PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {PLATFORM_LABEL[p]}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1">
            <label className="label">{t("handle")}</label>
            <input name="handle" required placeholder="@yourname" className="input" />
          </div>
          <Submit>{t("add")}</Submit>
        </ActionForm>
      </details>
      )}

      {accounts.length === 0 ? (
        <Empty>{t("nothing_here")}</Empty>
      ) : (
        <ul className="space-y-3">
          {accounts.map((a) => (
            <li key={a.id} className="card p-4">
              <div className="flex flex-wrap items-center gap-3">
                {a.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.avatar_url} alt="" referrerPolicy="no-referrer" className="h-10 w-10 rounded-full object-cover" />
                ) : (
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-panel-2 text-muted">
                    <TikTokMark />
                  </span>
                )}
                <div className="min-w-[10rem] flex-1">
                  <div className="text-xs text-muted">
                    {PLATFORM_LABEL[a.platform]}
                    {a.display_name && <> · {a.display_name}</>}
                  </div>
                  <ExtLink href={a.profile_url} className="block truncate font-medium">@{a.handle}</ExtLink>
                  {a.follower_count !== null && (
                    <div className="mt-0.5 text-xs text-muted">
                      <span className="font-mono text-fg">{compact(a.follower_count)}</span> {t("followers")}
                      {a.video_count !== null && (
                        <>
                          {" "}· <span className="font-mono text-fg">{compact(a.video_count)}</span> {t("videos")}
                        </>
                      )}
                    </div>
                  )}
                </div>
                {a.verified_via === "tiktok_login" ? (
                  <span className="pill border-lime/40 text-lime"><IconLabel name="check">{t("tt_linked")}</IconLabel></span>
                ) : (
                  <Status s={a.status} t={t} />
                )}
                <ActionForm action={removeAccountAction} compact>
                  <input type="hidden" name="id" value={a.id} />
                  <Submit variant="danger" className="px-3 py-1 text-xs">
                    {t("remove")}
                  </Submit>
                </ActionForm>
              </div>
              {a.status === "pending" && (
                <div className="mt-3 rounded-xl bg-panel-2 p-3 text-sm">
                  <p className="mb-2 text-muted">{t("verify_help")}</p>
                  <ActionForm action={checkAccountAction} className="flex flex-wrap items-center gap-2">
                    <input type="hidden" name="id" value={a.id} />
                    <CopyCode code={a.verify_code} />
                    <Submit variant="ghost" className="py-1 text-xs">
                      {t("check")}
                    </Submit>
                  </ActionForm>
                  {loginOn && a.platform === "tiktok" && (
                    <a href="/api/auth/tiktok/start" className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-lime hover:underline">
                      <TikTokMark /> {t("tt_continue")} →
                    </a>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
