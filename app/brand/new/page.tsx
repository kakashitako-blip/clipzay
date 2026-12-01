import { requireUser } from "@/lib/session";
import { getT } from "@/lib/i18n";
import { ACTIVE_PLATFORMS, PLATFORM_LABEL } from "@/lib/config";
import { createCampaignAction } from "../../actions";
import { ActionForm, Submit } from "../../components/client";

export default async function NewCampaign() {
  await requireUser("brand");
  const { t } = await getT();
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-2xl font-black">{t("new_campaign")}</h1>
      <ActionForm action={createCampaignAction} className="card space-y-4 p-6">
        <div>
          <label className="label">{t("title")}</label>
          <input name="title" required maxLength={90} placeholder="e.g. Best moments from my PUBG stream" className="input" />
        </div>
        <div>
          <label className="label">{t("description")}</label>
          <textarea name="description" required rows={4} className="input" />
        </div>
        <div>
          <label className="label">{t("rules")}</label>
          <textarea name="rules" rows={3} placeholder={t("rules_ph")} className="input" />
        </div>
        <div>
          <label className="label">{t("source_url")}</label>
          <input name="source_url" type="url" required placeholder="https://drive.google.com/…" className="input" />
        </div>
        <fieldset>
          <legend className="label">{t("platforms")}</legend>
          <div className="flex flex-wrap gap-2">
            {ACTIVE_PLATFORMS.length === 1 ? (
              <span className="pill border-lime px-3 py-1.5 text-sm text-lime">
                <input type="hidden" name={`p_${ACTIVE_PLATFORMS[0]}`} value="on" />
                {PLATFORM_LABEL[ACTIVE_PLATFORMS[0]]}
              </span>
            ) : (
              ACTIVE_PLATFORMS.map((p) => (
                <label key={p} className="pill cursor-pointer gap-2 px-3 py-1.5 text-sm has-[:checked]:border-lime has-[:checked]:text-lime">
                  <input type="checkbox" name={`p_${p}`} defaultChecked={p === "tiktok"} className="accent-lime" />
                  {PLATFORM_LABEL[p]}
                </label>
              ))
            )}
          </div>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label">{t("rate")}</label>
            <input name="rate" required inputMode="numeric" defaultValue="1500" className="input font-mono" />
          </div>
          <div>
            <label className="label">{t("cap")}</label>
            <input name="cap" required inputMode="numeric" defaultValue="150000" className="input font-mono" />
          </div>
          <div>
            <label className="label">{t("min_views")}</label>
            <input name="min_views" inputMode="numeric" defaultValue="5000" className="input font-mono" />
          </div>
        </div>
        <div>
          <label className="label">{t("ends_at")}</label>
          <input name="ends_at" type="date" className="input" />
        </div>
        <Submit className="w-full">{t("create")}</Submit>
      </ActionForm>
    </div>
  );
}
