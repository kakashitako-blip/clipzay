import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { currentUser } from "@/lib/session";
import Link from "next/link";
import { errText, getT } from "@/lib/i18n";
import { HOLD_DAYS } from "@/lib/config";
import { GoogleButton, PasswordInput, SignedInRedirect } from "../components/client";
import { googleConfigured } from "@/lib/google-auth";
import { AuthShell, Field, fieldInput, StagePanel } from "../components/auth";

export default async function Login({ searchParams }: { searchParams: Promise<{ tt?: string; e?: string; u?: string }> }) {
  // Already signed in → dashboard. Not while handling this page's own form submit (the re-render after sign-in):
  // the form then does a full page load to the right place, which iOS Chrome can't drop like a soft redirect.
  if ((await currentUser()) && !(await headers()).get("next-action")) redirect("/dashboard");
  const { tt, e, u } = await searchParams;
  const { t, lang } = await getT();
  const err = e && ["wrong_login", "too_many", "google_failed", "closed"].includes(e) ? errText(e, lang) : null;
  return (
    <AuthShell
      panel={
        <StagePanel
          eyebrow={t("pl_eyebrow")}
          pre={t("pl_pre")}
          em={t("pl_em")}
          items={[
            [t("pc_1"), t("pc_1d")],
            [t("pc_2"), t("pc_2d")],
            [t("pc_3"), t("pc_3d").replace("{d}", String(HOLD_DAYS))],
          ]}
        />
      }
    >
      <div className="flex h-full flex-col justify-center">
        <SignedInRedirect />
        <h1 className="text-3xl font-semibold tracking-tight">{t("li_title")}</h1>
        <p className="mt-1.5 text-sm text-muted">{t("li_sub")}</p>
        {tt === "finish" && (
          // TikTok opened its callback in this browser (not the one they started in): one sign-in here finishes it
          <p className="mt-5 rounded-2xl border border-lime/30 bg-lime/[0.06] px-4 py-3 text-sm leading-relaxed text-fg">{t("li_tt_finish")}</p>
        )}
        {googleConfigured() && (
          <div className="mt-7">
            <GoogleButton label={t("g_continue")} />
          </div>
        )}
        {googleConfigured() ? (
          // Old username accounts (and admins) still sign in here; new accounts are Google only.
          <details className="group mt-6" open={!!(e || u || tt === "finish")}>
            <summary className="cursor-pointer list-none text-center text-[14px] text-muted transition-colors hover:text-fg [&::-webkit-details-marker]:hidden">
              {t("li_username")}
            </summary>
        <form method="post" action="/api/auth/login" className={googleConfigured() ? "mt-4 space-y-5" : "mt-7 space-y-5"}>
          <Field id="username" label={t("username")} icon="at">
            <input id="username" name="username" required defaultValue={u ?? ""} autoComplete="username" autoCapitalize="none" spellCheck={false} className={fieldInput} />
          </Field>
          <Field id="password" label={t("password")} icon="lock">
            <PasswordInput id="password" name="password" autoComplete="current-password" className={fieldInput} showLabel={t("pw_show")} hideLabel={t("pw_hide")} />
          </Field>
          {err && (
            <p className="text-sm text-rose" role="alert">
              {err}
            </p>
          )}
          <button className="btn btn-ghost h-12 w-full text-[15px]">
            {t("login")}
          </button>
        </form>
          </details>
        ) : (
        <form method="post" action="/api/auth/login" className={googleConfigured() ? "mt-4 space-y-5" : "mt-7 space-y-5"}>
          <Field id="username" label={t("username")} icon="at">
            <input id="username" name="username" required defaultValue={u ?? ""} autoComplete="username" autoCapitalize="none" spellCheck={false} className={fieldInput} />
          </Field>
          <Field id="password" label={t("password")} icon="lock">
            <PasswordInput id="password" name="password" autoComplete="current-password" className={fieldInput} showLabel={t("pw_show")} hideLabel={t("pw_hide")} />
          </Field>
          {err && (
            <p className="text-sm text-rose" role="alert">
              {err}
            </p>
          )}
          <button className="btn btn-accent h-12 w-full text-[15px]">
            {t("login")}
          </button>
        </form>
        )}
        <p className="mt-8 border-t border-line pt-6 text-center text-sm text-muted">
          {t("no_account")}{" "}
          <Link href="/signup" className="font-semibold text-lime hover:underline">
            {t("signup")}
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
