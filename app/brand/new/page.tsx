import Link from "next/link";
import { requireUser } from "@/lib/session";
import { getT } from "@/lib/i18n";
import { ACTIVE_PLATFORMS, CATEGORIES, PLATFORM_LABEL, type CampaignKind } from "@/lib/config";
import type { Key } from "@/lib/i18n";
import { createCampaignAction } from "../../actions";
import { ActionForm, Submit } from "../../components/client";

type SP = { k?: string };

// Two separate forms: the brand picks Clipping or UGC first (a link, ?k=ugc), and only that type's fields are shown.
export default async function NewCampaign({ searchParams }: { searchParams: Promise<SP> }) {
  const me = await requireUser("brand");
  const { t } = await getT();
  const kind: CampaignKind = (await searchParams).k === "ugc" ? "ugc" : "clip";
  const ugc = kind === "ugc";

  const Section = ({ n, title }: { n: number; title: string }) => (
    <h2 className="flex items-center gap-2 border-t border-line pt-5 text-sm font-semibold">
      <span className="grid size-5 place-items-center rounded-full bg-lime/15 font-mono text-[11px] text-lime">{n}</span>
      {title}
    </h2>
  );

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-3xl font-semibold tracking-tight">{t("new_campaign")}</h1>

      <div className="card space-y-4 p-6">
        <div>
          <p className="label">{t("kind_title")}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {(["clip", "ugc"] as const).map((k) => {
              const on = k === kind;
              return (
                <Link
                  key={k}
                  href={k === "ugc" ? "/brand/new?k=ugc" : "/brand/new"}
                  replace
                  scroll={false}
                  aria-current={on ? "true" : undefined}
                  className={`flex gap-3 rounded-2xl border p-4 transition-colors duration-150 ${on ? "border-lime bg-lime/[0.04]" : "border-line hover:border-muted/50"}`}
                >
                  <span className={`mt-1 grid size-4 shrink-0 place-items-center rounded-full border ${on ? "border-lime" : "border-muted/60"}`}>
                    {on && <span className="size-2 rounded-full bg-lime" />}
                  </span>
                  <span>
                    <span className="block text-sm font-semibold">{t(k === "clip" ? "kind_clip" : "kind_ugc")}</span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-muted">{t(k === "clip" ? "kind_clip_d" : "kind_ugc_d")}</span>
                  </span>
                </Link>
              );
            })}
          </div>
          {ugc && (
            <Link href="/ugc" target="_blank" className="mt-2 inline-block text-xs text-lime hover:underline">
              {t("ugc_what")}
            </Link>
          )}
        </div>

        {/* key: switching type remounts the form, so nothing typed for the other type is sent */}
        <ActionForm key={kind} action={createCampaignAction} className="space-y-4">
          <input type="hidden" name="kind" value={kind} />

          <Section n={1} title={t(ugc ? "sec_product" : "sec_content")} />
          <div>
            <label className="label">{t(ugc ? "brand_label" : "brand_label_clip")}</label>
            <input name="brand_label" required minLength={2} maxLength={60} defaultValue={me.display_name} className="input" />
            <p className="mt-1.5 text-xs text-muted">{t(ugc ? "brand_label_h" : "brand_label_clip_h")}</p>
          </div>
          <fieldset>
            <legend className="label">{t("cat_title")}</legend>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES[kind].map((c) => (
                <label
                  key={c}
                  className="cursor-pointer rounded-full border border-line px-3.5 py-1.5 text-sm text-muted transition-colors duration-150 hover:border-muted/50 hover:text-fg has-[:checked]:border-lime has-[:checked]:bg-lime/[0.06] has-[:checked]:text-lime has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-lime"
                >
                  <input type="radio" name={`category_${kind}`} value={c} className="sr-only" />
                  {t(`cat_${c}` as Key)}
                </label>
              ))}
            </div>
            {!ugc && <p className="mt-1.5 text-xs text-muted">{t("cat_rights")}</p>}
          </fieldset>
          <div>
            <label className="label">{t("title")}</label>
            <input name="title" required maxLength={90} placeholder={t(ugc ? "ugc_title_ph" : "clip_title_ph")} className="input" />
          </div>
          {ugc ? (
            <div>
              <label className="label">{t("product_link")}</label>
              <input name="source_url" type="url" placeholder="https://facebook.com/…" className="input" />
              <p className="mt-1.5 text-xs text-muted">{t("product_link_h")}</p>
            </div>
          ) : (
            <>
              <div>
                <label className="label">{t("source_links")}</label>
                <div className="space-y-2">
                  <input name="source_url" type="url" required placeholder="https://facebook.com/… · https://drive.google.com/…" className="input" />
                  {[1, 2, 3].map((i) => (
                    <input key={i} name={`source_${i}`} type="url" placeholder={t("source_more_ph")} className="input" />
                  ))}
                </div>
                <p className="mt-1.5 text-xs text-muted">{t("source_links_h")}</p>
              </div>
              <fieldset>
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
            </>
          )}
          <div>
            <label className="label">{t(ugc ? "ugc_cover" : "cover")}</label>
            <input
              name="cover"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="w-full text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-panel-2 file:px-4 file:py-2 file:text-fg"
            />
            <p className="mt-1.5 text-xs text-muted">{t("cover_h")}</p>
          </div>

          <Section n={2} title={t(ugc ? "sec_video" : "sec_clipper")} />
          <div>
            <label className="label">{t(ugc ? "ugc_desc" : "description")}</label>
            <textarea name="description" required rows={4} placeholder={t(ugc ? "ugc_desc_ph" : "clip_desc_ph")} className="input" />
          </div>
          <div>
            <label className="label">{t("rules")}</label>
            <textarea name="rules" rows={3} placeholder={t(ugc ? "ugc_rules_ph" : "rules_ph")} className="input" />
          </div>
          <div>
            <label className="label">{t("caption_tags")}</label>
            <input name="caption_tags" maxLength={200} placeholder="@yourname #yourhashtag" autoCapitalize="none" spellCheck={false} className="input font-mono" />
            <p className="mt-1.5 text-xs text-muted">{t("caption_tags_h")}</p>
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

          <Section n={3} title={t("sec_pay")} />
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label">{t("rate")}</label>
              <input name="rate" inputMode="numeric" defaultValue="1500" className="input font-mono" />
            </div>
            <div>
              <label className="label">{t(ugc ? "cap_video" : "cap")}</label>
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
    </div>
  );
}
