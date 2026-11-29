import Link from "next/link";
import { getT } from "@/lib/i18n";
import { signInAction } from "../actions";
import { ActionForm, Submit } from "../components/client";

export default async function Login() {
  const { t } = await getT();
  return (
    <div className="mx-auto max-w-sm">
      <div className="card p-6">
        <h1 className="text-2xl font-black">{t("login")}</h1>
        <ActionForm action={signInAction} className="mt-5 space-y-3">
          <div>
            <label className="label">{t("username")}</label>
            <input name="username" required autoComplete="username" className="input" />
          </div>
          <div>
            <label className="label">{t("password")}</label>
            <input name="password" type="password" required autoComplete="current-password" className="input" />
          </div>
          <Submit className="w-full">{t("login")}</Submit>
        </ActionForm>
      </div>
      <p className="mt-4 text-center text-sm text-muted">
        {t("no_account")}{" "}
        <Link href="/signup" className="text-lime hover:underline">
          {t("signup")}
        </Link>
      </p>
    </div>
  );
}
