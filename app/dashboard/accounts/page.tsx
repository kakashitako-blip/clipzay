import { listSocialAccounts } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getT } from "@/lib/i18n";
import { PLATFORM_LABEL, PLATFORMS } from "@/lib/config";
import { addAccountAction, checkAccountAction, removeAccountAction } from "../../actions";
import { ActionForm, CopyCode, Submit } from "../../components/client";
import { Empty, ExtLink, Status } from "../../components/ui";

export const dynamic = "force-dynamic";

export default async function Accounts() {
  const user = await requireUser("clipper");
  const { t } = await getT();
  const accounts = listSocialAccounts(user.id);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-black">{t("accounts")}</h1>

      <div className="card p-5">
        <ActionForm action={addAccountAction} reset className="flex flex-wrap items-end gap-2">
          <div>
            <label className="label">Platform</label>
            <select name="platform" className="input">
              {PLATFORMS.map((p) => (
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
      </div>

      {accounts.length === 0 ? (
        <Empty>{t("nothing_here")}</Empty>
      ) : (
        <ul className="space-y-3">
          {accounts.map((a) => (
            <li key={a.id} className="card p-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex-1">
                  <div className="text-xs text-muted">{PLATFORM_LABEL[a.platform]}</div>
                  <ExtLink href={a.profile_url}>@{a.handle}</ExtLink>
                </div>
                <Status s={a.status} t={t} />
                <ActionForm action={removeAccountAction} compact>
                  <input type="hidden" name="id" value={a.id} />
                  <Submit variant="danger" className="px-2 py-1 text-xs">
                    {t("remove")}
                  </Submit>
                </ActionForm>
              </div>
              {a.status === "pending" && (
                <div className="mt-3 rounded-lg bg-panel-2 p-3 text-sm">
                  <p className="mb-2 text-muted">{t("verify_help")}</p>
                  <ActionForm action={checkAccountAction} className="flex flex-wrap items-center gap-2">
                    <input type="hidden" name="id" value={a.id} />
                    <CopyCode code={a.verify_code} />
                    <Submit variant="ghost" className="py-1 text-xs">
                      {t("check")}
                    </Submit>
                  </ActionForm>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
