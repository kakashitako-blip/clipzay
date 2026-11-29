import Link from "next/link";
import { getT } from "@/lib/i18n";
import { signUpAction } from "../actions";
import { ActionForm, Submit } from "../components/client";

export default async function Signup({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const { role } = await searchParams;
  const { t } = await getT();
  return (
    <div className="mx-auto max-w-md">
      <div className="card p-6">
        <h1 className="text-2xl font-black">{t("signup")}</h1>
        <ActionForm action={signUpAction} className="mt-5 space-y-4">
          <fieldset>
            <legend className="label">{t("i_am")}</legend>
            <div className="grid gap-2">
              {(
                [
                  ["clipper", "✂️", t("role_clipper")],
                  ["brand", "📣", t("role_brand")],
                ] as const
              ).map(([v, icon, label]) => (
                <label
                  key={v}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-line bg-panel-2 p-3 text-sm has-[:checked]:border-lime has-[:checked]:bg-lime/5"
                >
                  <input type="radio" name="role" value={v} defaultChecked={(role ?? "clipper") === v} className="accent-lime" />
                  <span className="text-lg">{icon}</span>
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label className="label">{t("display_name")}</label>
            <input name="display_name" required maxLength={40} className="input" />
          </div>
          <div>
            <label className="label">{t("username")}</label>
            <input name="username" required pattern="[A-Za-z0-9_]{3,20}" autoComplete="username" className="input" />
          </div>
          <div>
            <label className="label">{t("password")}</label>
            <input name="password" type="password" required minLength={8} autoComplete="new-password" className="input" />
          </div>
          <div>
            <label className="label">{t("phone")}</label>
            <input name="phone" inputMode="tel" placeholder="09…" className="input" />
          </div>
          <Submit className="w-full">{t("signup")}</Submit>
        </ActionForm>
      </div>
      <p className="mt-4 text-center text-sm text-muted">
        {t("have_account")}{" "}
        <Link href="/login" className="text-lime hover:underline">
          {t("login")}
        </Link>
      </p>
    </div>
  );
}
