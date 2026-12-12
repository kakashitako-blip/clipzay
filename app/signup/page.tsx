import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { currentUser } from "@/lib/session";
import Link from "next/link";
import { errText, getT } from "@/lib/i18n";
import { HOLD_DAYS, PRIVATE_MODE } from "@/lib/config";
import { GoogleButton, PasswordInput, SignedInRedirect } from "../components/client";
import { googleConfigured } from "@/lib/google-auth";
import { AuthShell, Field, fieldInput, Icon, StagePanel } from "../components/auth";

export default async function Signup({ searchParams }: { searchParams: Promise<{ role?: string; e?: string; u?: string }> }) {
  // Already signed in → dashboard. Not while handling this page's own form submit (the re-render after sign-in):
  // the form then does a full page load to the right place, which iOS Chrome can't drop like a soft redirect.
  if ((await currentUser()) && !(await headers()).get("next-action")) redirect("/dashboard");
  const { role, e, u } = await searchParams;
  const { t, lang } = await getT();
  const err = e && ["bad_username", "bad_password", "bad_display", "username_taken", "too_many"].includes(e) ? errText(e, lang) : null;
  const d = (s: string) => s.replace("{d}", String(HOLD_DAYS));
  const g = googleConfigured(); // Google is the only way to make a new account once it is set up

  const panel = (
    <>
      <StagePanel
        className="for-clipper"
        eyebrow={t("pc_eyebrow")}
        pre={t("pc_pre")}
        em={t("pc_em")}
        items={[
          [t("pc_1"), t("pc_1d")],
          [t("pc_2"), t("pc_2d")],
          [t("pc_3"), d(t("pc_3d"))],
        ]}
      >
        <ExampleCard label={t("ex_label")} big={`12,400 ${t("ks")}`} line={`12,400 ${t("ex_views")} · ${t("ex_rate")}`} />
      </StagePanel>
      <StagePanel
        className="for-brand"
        eyebrow={t("pb_eyebrow")}
        pre={t("pb_pre")}
        em={t("pb_em")}
        items={[
          [t("pb_1"), t("pb_1d")],
          [t("pb_2"), d(t("pb_2d"))],
          [t("pb_3"), t("pb_3d")],
        ]}
      >
        <ExampleCard label={t("ex_label")} big={`500,000 ${t("ks")}`} line={`${t("ex_budget")} → 500K ${t("ex_reach")}`} />
      </StagePanel>
    </>
  );

  return (
    <AuthShell panel={panel}>
      <SignedInRedirect />
      {PRIVATE_MODE ? (
        <>
          <h1 className="text-3xl font-semibold tracking-tight">{t("soon_title")}</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-muted">{t("soon_body")}</p>
          <div className="mt-8 border-t border-line pt-6">
            <p className="text-sm text-muted">{t("soon_have")}</p>
            <Link href="/login" className="btn btn-accent mt-3 h-12 w-full text-[15px]">
              {t("login")}
            </Link>
          </div>
          <p className="mt-6 text-center text-[12px] leading-relaxed text-muted">
            <Link href="/terms" className="underline decoration-line underline-offset-2 hover:text-fg">
              {t("terms")}
            </Link>{" "}
            ·{" "}
            <Link href="/privacy" className="underline decoration-line underline-offset-2 hover:text-fg">
              {t("privacy")}
            </Link>
          </p>
        </>
      ) : (
        <>
        <h1 className="text-3xl font-semibold tracking-tight">{t("su_title")}</h1>
        <p className="mt-1.5 text-sm text-muted">{t("su_sub")}</p>

        <form method="post" action={g ? undefined : "/api/auth/signup"} className="mt-7 space-y-5">
          <fieldset>
            <legend className="sr-only">{t("i_am")}</legend>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  ["clipper", "scissors", t("su_role_clipper"), t("su_role_clipper_d")],
                  ["brand", "megaphone", t("su_role_brand"), t("su_role_brand_d")],
                ] as const
              ).map(([v, icon, title, desc]) => (
                <label
                  key={v}
                  className="relative flex cursor-pointer flex-col gap-2 rounded-2xl border border-line bg-panel p-4 transition-[border-color,background,box-shadow] duration-150 hover:border-muted/50 has-[:checked]:border-lime has-[:checked]:bg-lime/[0.04] has-[:checked]:shadow-[0_0_0_4px_rgba(242,98,15,0.14)] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-lime"
                >
                  <input type="radio" name="role" value={v} defaultChecked={(role ?? "clipper") === v} className="peer sr-only" />
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-panel-2 text-fg transition-colors peer-checked:bg-lime/10 peer-checked:text-lime">
                    <Icon name={icon} className="h-5 w-5" />
                  </span>
                  <span className="text-[15px] font-semibold leading-tight">{title}</span>
                  <span className="text-xs leading-snug text-muted">{desc}</span>
                  <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full border border-line text-transparent transition-colors peer-checked:border-lime peer-checked:bg-grad peer-checked:text-white">
                    <Icon name="check" className="h-3 w-3" />
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {g ? (
            <GoogleButton label={t("g_continue")} />
          ) : (
            <>
          <Field id="display_name" label={t("display_name")} icon="user">
            <input id="display_name" name="display_name" required maxLength={40} autoComplete="name" className={fieldInput} />
          </Field>
          <Field id="username" label={t("username")} icon="at" hint={t("su_user_hint")}>
            <input id="username" name="username" required defaultValue={u ?? ""} pattern="[A-Za-z0-9_]{3,20}" autoComplete="username" autoCapitalize="none" spellCheck={false} className={fieldInput} />
          </Field>
          <Field id="password" label={t("password")} icon="lock" hint={t("su_pass_hint")}>
            <PasswordInput id="password" name="password" minLength={8} autoComplete="new-password" className={fieldInput} showLabel={t("pw_show")} hideLabel={t("pw_hide")} />
          </Field>
          <Field id="phone" label={t("phone")} icon="phone">
            <input id="phone" name="phone" inputMode="tel" autoComplete="tel" placeholder="09…" className={fieldInput} />
          </Field>

          {err && (
            <p className="text-sm text-rose" role="alert">
              {err}
            </p>
          )}
          <button className="btn btn-accent h-12 w-full text-[15px]">
            {t("su_cta")}
          </button>
            </>
          )}
          <p className="text-center text-[12px] leading-relaxed text-muted">
            {t("su_agree")}{" "}
            <Link href="/terms" className="underline decoration-line underline-offset-2 hover:text-fg">
              {t("terms")}
            </Link>{" "}
            ·{" "}
            <Link href="/privacy" className="underline decoration-line underline-offset-2 hover:text-fg">
              {t("privacy")}
            </Link>
          </p>
        </form>

        <p className="mt-8 border-t border-line pt-6 text-center text-sm text-muted">
          {t("have_account")}{" "}
          <Link href="/login" className="font-semibold text-lime hover:underline">
            {t("login")}
          </Link>
        </p>
        </>
      )}
    </AuthShell>
  );
}

/** Glass "podium" card (look C) with a worked example — always labelled. */
function ExampleCard({ label, big, line }: { label: string; big: string; line: string }) {
  return (
    <div className="rounded-2xl bg-gradient-to-b from-white/10 to-white/[0.03] p-5 ring-1 ring-white/15">
      <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/45">{label}</span>
      <div className="mt-1.5 font-mono text-3xl font-medium tracking-tight text-white">{big}</div>
      <div className="mt-1 text-xs text-white/55">{line}</div>
      <div className="bar mt-4 bg-white/10">
        <span style={{ width: "62%" }} />
      </div>
    </div>
  );
}
