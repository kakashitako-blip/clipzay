import Link from "next/link";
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
      <h1 className="mb-6 text-3xl font-semibold tracking-tight">{t("new_campaign")}</h1>
      <ActionForm action={createCampaignAction} className="group card space-y-4 p-6">
        {/* campaign type: the fields below switch with it (pure CSS, :has) */}
        <fieldset>
          <legend className="label">{t("kind_title")}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {(["clip", "ugc"] as const).map((k) => (
              <label
                key={k}
                className="flex cursor-pointer gap-3 rounded-2xl border border-line p-4 has-[:checked]:border-lime has-[:checked]:bg-lime/[0.04]"
              >
                <input type="radio" name="kind" value={k} defaultChecked={k === "clip"} className="mt-1 accent-lime" />
                <span>
                  <span className="block text-sm font-semibold">{t(k === "clip" ? "kind_clip" : "kind_ugc")}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-muted">{t(k === "clip" ? "kind_clip_d" : "kind_ugc_d")}</span>
                </span>
              </label>
            ))}
          </div>
          <Link href="/ugc" target="_blank" className="mt-2 inline-block text-xs text-lime hover:underline">
            {t("ugc_what")}
          </Link>
        </fieldset>
        <div>
          <label className="label">{t("title")}</label>
          <input name="title" required maxLength={90} placeholder="e.g. Best moments from my PUBG stream" className="input" />
        </div>
        <div>
          <label className="label">{t("cover")}</label>
          <input
            name="cover"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="w-full text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-panel-2 file:px-4 file:py-2 file:text-fg"
          />
          <p className="mt-1.5 text-xs text-muted">{t("cover_h")}</p>
        </div>
        <div>
          <label className="label">{t("description")}</label>
          <textarea name="description" required rows={4} className="input" />
        </div>
        <div>
          <label className="label">{t("rules")}</label>
          <textarea name="rules" rows={3} placeholder={t("rules_ph")} className="input" />
        </div>
        <fieldset className="group-has-[input[name=kind][value=ugc]:checked]:hidden">
          <legend className="label">{t("content_mode")}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {(["any", "specific"] as const).map((m) => (
              <label
                key={m}
                className="flex cursor-pointer gap-3 rounded-2xl border border-line p-4 has-[:checked]:border-lime has-[:checked]:bg-lime/[0.04]"
              >
                <input type="radio" name="content_mode" value={m} defaultChecked={m === "any"} className="mt-1 accent-lime" />
                <span>
                  <span className="block text-sm font-semibold">{t(m === "any" ? "mode_any" : "mode_specific")}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-muted">{t(m === "any" ? "mode_any_d" : "mode_specific_d")}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label className="label">
            <span className="group-has-[input[name=kind][value=ugc]:checked]:hidden">{t("source_links")}</span>
            <span className="hidden group-has-[input[name=kind][value=ugc]:checked]:inline">{t("product_link")}</span>
          </label>
          <div className="space-y-2">
            <input name="source_url" type="url" placeholder="https://facebook.com/… · https://drive.google.com/…" className="input" />
            {[1, 2, 3].map((i) => (
              <input key={i} name={`source_${i}`} type="url" placeholder={t("source_more_ph")} className="input" />
            ))}
          </div>
          <p className="mt-1.5 text-xs text-muted group-has-[input[name=kind][value=ugc]:checked]:hidden">{t("source_links_h")}</p>
        </div>
        <div className="group-has-[input[name=kind][value=ugc]:checked]:hidden">
          <label className="label">{t("caption_tags")}</label>
          <input name="caption_tags" maxLength={200} placeholder="@yourname #yourhashtag" autoCapitalize="none" spellCheck={false} className="input font-mono" />
          <p className="mt-1.5 text-xs text-muted">{t("caption_tags_h")}</p>
        </div>
        <fieldset className="group-has-[input[name=kind][value=ugc]:checked]:hidden">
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
        <div className="hidden group-has-[input[name=kind][value=ugc]:checked]:block">
          <label className="label">{t("price_per_video")}</label>
          <input name="price" inputMode="numeric" defaultValue="50000" className="input font-mono" />
          <p className="mt-1.5 text-xs text-muted">{t("ugc_price_h")}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3 group-has-[input[name=kind][value=ugc]:checked]:hidden">
          <div>
            <label className="label">{t("rate")}</label>
            <input name="rate" inputMode="numeric" defaultValue="1500" className="input font-mono" />
          </div>
          <div>
            <label className="label">{t("cap")}</label>
            <input name="cap" inputMode="numeric" defaultValue="150000" className="input font-mono" />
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
