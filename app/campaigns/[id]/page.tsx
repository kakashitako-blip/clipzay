import Link from "next/link";
import { notFound } from "next/navigation";
import {
  campaignLeaderboard,
  campaignSources,
  getCampaign,
  listClipsByClipper,
  listSocialAccounts,
  listUgcVideos,
} from "@/lib/db";
import { currentUser } from "@/lib/session";
import { getT } from "@/lib/i18n";
import { ACTIVE_PLATFORMS, compact, isLocked, mmk, UGC_MAX_MB, PLATFORM_LABEL, type Platform, mmDate } from "@/lib/config";
import { sampleCampaign, sampleCampaignBoard } from "@/lib/campaign-sample";
import { coverSrc } from "@/lib/caption-tags";
import { submitClipAction } from "../../actions";
import { ActionForm, Submit } from "../../components/client";
import { UgcUpload } from "../../components/ugc-upload";
import {
  Budget,
  CoverFallback,
  ExtLink,
  PlatformChips,
  SampleNote,
  Status,
} from "../../components/ui";
import { Icon, IconLabel } from "../../components/icons";

export const dynamic = "force-dynamic";

export default async function CampaignPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const n = Number(id);
  // negative ids = launch-preview example campaigns (lib/campaign-sample.ts): viewable, not joinable
  const sample = n < 0 ? sampleCampaign(n) : undefined;
  const c = sample ?? getCampaign(n);
  if (!c) notFound();
  const user = await currentUser();
  if (c.status === "draft" && user?.id !== c.brand_id && user?.role !== "admin")
    notFound();
  const { t } = await getT();
  const allowed = c.platforms.split(",").filter((p) => ACTIVE_PLATFORMS.includes(p as Platform));
  const accounts =
    user?.role === "clipper"
      ? listSocialAccounts(user.id).filter(
          (a) => a.status === "verified" && allowed.includes(a.platform),
        )
      : [];
  const mine =
    !sample && user?.role === "clipper"
      ? listClipsByClipper(user.id).filter((k) => k.campaign_id === c.id)
      : [];
  const board: {
    name: string;
    views: number;
    earned: number;
    avatar?: string | null;
  }[] = sample ? sampleCampaignBoard(c) : campaignLeaderboard(c.id);
  const ugc = c.kind === "ugc";
  const locked = isLocked(c);
  const myVideos = ugc && !sample && user?.role === "clipper" ? listUgcVideos({ campaignId: c.id, creatorId: user.id }) : [];

  return (
    <>
      {sample && <SampleNote t={t} text={t("cs_note")} />}
      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        {/* min-w-0: long links/text must not stretch the grid column past the phone screen */}
        <div className="min-w-0 space-y-6">
          <div className="card overflow-hidden p-6">
            <div className="-mx-6 -mt-6 mb-5 aspect-[2/1] bg-panel-2">
              {coverSrc(c.cover) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={coverSrc(c.cover)!} alt="" decoding="async" className="h-full w-full object-cover" />
              ) : (
                <CoverFallback id={c.id} brand={c.brand_name} />
              )}
            </div>
            <div className="flex items-center gap-2 text-xs text-muted">
              {c.brand_name} <Status s={c.status} t={t} />
              {ugc && <span className="pill border-line px-2 py-0.5 text-[11px] text-fg">UGC</span>}
              {locked && <span className="pill border-warn/40 px-2 py-0.5 text-[11px] text-warn">{t("locked")}</span>}
            </div>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight">{c.title}</h1>
            {ugc ? (
            <div className="mt-4 grid grid-cols-2 gap-2 text-center sm:gap-3">
              <div className="rounded-xl bg-panel-2 px-2 py-3 sm:p-3">
                <div className="font-mono text-lg font-semibold sm:text-xl text-lime">{c.rate_per_1k.toLocaleString()}</div>
                <div className="mt-0.5 text-xs leading-snug text-muted">{t("ks")} · {t("per_video")}</div>
              </div>
              <div className="rounded-xl bg-panel-2 px-2 py-3 sm:p-3">
                <div className="font-mono text-lg font-semibold sm:text-xl">{Math.max(0, Math.floor((c.pool - c.spent) / c.rate_per_1k)).toLocaleString()}</div>
                <div className="mt-0.5 text-xs leading-snug text-muted">{t("videos_left")}</div>
              </div>
            </div>
            ) : (
            <div className="mt-4 grid grid-cols-3 gap-2 text-center sm:gap-3">
              <div className="rounded-xl bg-panel-2 px-2 py-3 sm:p-3">
                <div className="font-mono text-lg font-semibold sm:text-xl text-lime">
                  {c.rate_per_1k.toLocaleString()}
                </div>
                <div className="mt-0.5 text-xs leading-snug text-muted">{t("ks")} {t("per_1k")}</div>
              </div>
              <div className="rounded-xl bg-panel-2 px-2 py-3 sm:p-3">
                <div className="font-mono text-lg font-semibold sm:text-xl">
                  {compact(c.max_per_clip)}
                </div>
                <div className="mt-0.5 text-xs leading-snug text-muted">
                  {t("max_per_clip")}
                </div>
              </div>
              <div className="rounded-xl bg-panel-2 px-2 py-3 sm:p-3">
                <div className="font-mono text-lg font-semibold sm:text-xl">
                  {compact(c.min_views)}
                </div>
                <div className="mt-0.5 text-xs leading-snug text-muted">{t("min_views")}</div>
              </div>
            </div>
            )}
            <div className="mt-4">
              <Budget c={c} t={t} />
            </div>
            {!ugc && (
            <div className="mt-4">
              <div className="label">{t("platforms")}</div>
              <PlatformChips csv={c.platforms} />
            </div>
            )}
            {c.ends_at && (
              <div className="mt-3 text-xs text-muted">
                <IconLabel name="calendar">{mmDate(c.ends_at)}</IconLabel>
              </div>
            )}
          </div>

          <div className="card space-y-5 p-6">
            <div>
              <h2 className="mb-2 font-bold">{t("brief")}</h2>
              <p className="whitespace-pre-line text-sm text-fg/90">
                {c.description}
              </p>
            </div>
            {c.rules && (
              <div>
                <h2 className="mb-2 font-bold">{t("rules")}</h2>
                <ul className="space-y-1 text-sm">
                  {c.rules
                    .split("\n")
                    .filter(Boolean)
                    .map((r, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="text-lime">•</span>
                        {r.replace(/^[-•*]\s*/, "")}
                      </li>
                    ))}
                </ul>
              </div>
            )}
            {ugc && campaignSources(c).length === 0 ? null : (
            <div>
              <h2 className="mb-2 font-bold">{ugc ? t("product_link") : t("source_footage")}</h2>
              {!ugc && (
              <p className="mb-3 text-sm">
                <span className="pill border-lime/40 text-lime">{t(c.content_mode === "specific" ? "mode_specific" : "mode_any")}</span>
                <span className="ml-2 text-xs text-muted">{t(c.content_mode === "specific" ? "mode_specific_d" : "mode_any_d")}</span>
              </p>
              )}
              {sample ? (
                <span className="btn btn-ghost cursor-not-allowed opacity-70">
                  <IconLabel name="film">{t("open_footage")} ↗</IconLabel>
                </span>
              ) : (
                <div className="flex min-w-0 flex-wrap gap-2">
                  {campaignSources(c).map((u, i) => (
                    // long links shorten with "…" instead of widening the card on phones
                    <a key={i} href={u} target="_blank" rel="noopener noreferrer nofollow" className="btn btn-ghost min-w-0 max-w-full gap-1.5">
                      <Icon name="film" className="h-4 w-4 shrink-0" />
                      <span className="min-w-0 truncate">{linkLabel(u)}</span>
                      <span className="shrink-0">↗</span>
                    </a>
                  ))}
                </div>
              )}
            </div>
            )}
            {!ugc && c.caption_tags && (
              <div>
                <h2 className="mb-2 font-bold">{t("tags_title")}</h2>
                <div className="flex flex-wrap gap-2">
                  {c.caption_tags.split(" ").map((tag) => (
                    <span key={tag} className="rounded-full bg-panel-2 px-3 py-1.5 font-mono text-sm text-fg">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
            <p className="rounded-lg bg-panel-2 p-3 text-xs text-muted">
              {ugc ? t("ugc_note").replace("{price}", mmk(c.rate_per_1k, t("ks"))) : `${t("earnings_note")} ${t("submit_early")}`}
              {ugc && (
                <>
                  {" "}
                  <Link href="/ugc" className="text-lime hover:underline">
                    {t("ugc_what")}
                  </Link>
                </>
              )}
            </p>
            {!ugc && (
            <p className="rounded-lg border border-rose/30 bg-rose/5 p-3 text-xs text-rose/90">
              <Icon name="alert" className="mr-1.5 -mt-0.5 h-3.5 w-3.5" />{t("fraud_notice")}
            </p>
            )}
          </div>
        </div>

        <aside className="min-w-0 space-y-6">
          <div className="card p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="font-bold"><IconLabel name={ugc ? "film" : "scissors"}>{t(ugc ? "ugc_upload_title" : "submit_clip")}</IconLabel></h2>
              <Link href="/guide" className="shrink-0 text-xs text-lime hover:underline">
                {t("nav_guide")} →
              </Link>
            </div>
            {!user ? (
              <Link
                href="/signup?role=clipper"
                className="btn btn-accent w-full"
              >
                {t("start_clipping")}
              </Link>
            ) : sample && user.role === "clipper" ? (
              // example campaign: same form, inert
              <fieldset disabled className="space-y-3 opacity-80">
                <div>
                  <label className="label">{t("posted_from")}</label>
                  <select className="input">
                    <option>
                      {accounts[0]
                        ? `${PLATFORM_LABEL[accounts[0].platform]} · @${accounts[0].handle}`
                        : "TikTok · @your_account"}
                    </option>
                  </select>
                </div>
                <div>
                  <label className="label">{t("clip_link")}</label>
                  <input
                    className="input"
                    placeholder="https://vm.tiktok.com/…  or  tiktok.com/@you/video/…"
                  />
                </div>
                <button type="button" className="btn btn-primary w-full">
                  {t("submit")}
                </button>
              </fieldset>
            ) : user.role !== "clipper" ? (
              <p className="text-sm text-muted">—</p>
            ) : c.status !== "active" ? (
              <Status s={c.status} t={t} />
            ) : locked && mine.length === 0 ? (
              <p className="text-sm text-muted">{t("locked_d")}</p>
            ) : ugc ? (
              <UgcUpload
                campaignId={c.id}
                maxMb={UGC_MAX_MB}
                labels={{
                  file: t("ugc_file"),
                  fileHelp: t("ugc_file_h"),
                  note: t("ugc_note_label"),
                  notePh: t("ugc_note_ph"),
                  send: t("ugc_send"),
                  sending: t("ugc_sending"),
                  done: t("ugc_done"),
                  tooBig: t("ugc_too_big"),
                }}
              />
            ) : accounts.length === 0 ? (
              <div className="space-y-3 text-sm text-muted">
                <p>{t("need_account_first")}</p>
                <Link
                  href="/dashboard/accounts"
                  className="btn btn-primary w-full"
                >
                  {t("link_account")}
                </Link>
              </div>
            ) : (
              <ActionForm action={submitClipAction} reset className="space-y-3">
                <input type="hidden" name="campaign_id" value={c.id} />
                <div>
                  <label className="label">{t("posted_from")}</label>
                  <select name="account_id" className="input">
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {PLATFORM_LABEL[a.platform]} · @{a.handle}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">{t("clip_link")}</label>
                  <input
                    name="url"
                    required
                    className="input"
                    placeholder="https://vm.tiktok.com/…  or  tiktok.com/@you/video/…"
                  />
                </div>
                <Submit className="w-full">{t("submit")}</Submit>
              </ActionForm>
            )}
          </div>

          {myVideos.length > 0 && (
            <div className="card p-5">
              <h2 className="mb-3 font-bold">{t("ugc_your_videos")}</h2>
              <ul className="space-y-3 text-sm">
                {myVideos.map((v) => (
                  <li key={v.id} className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <a href={`/api/ugc/${v.file}`} target="_blank" className="text-lime hover:underline">
                          #{v.id} · {mmDate(v.created_at)}
                        </a>
                        <div className="text-xs text-muted">
                          {v.status === "approved" ? mmk(v.earned, t("ks")) : v.status === "rejected" ? v.reject_reason : `${(v.size / 1048576).toFixed(1)} MB`}
                        </div>
                      </div>
                      <Status s={v.status} t={t} />
                    </div>
                    {v.status === "changes" && (
                      <div className="rounded-xl border border-warn/30 bg-warn/5 p-3">
                        <div className="text-xs font-medium text-warn">{t("ugc_changes_from_brand")}</div>
                        <p className="mt-1 whitespace-pre-line text-xs text-fg/90">{v.change_note}</p>
                        {c.status === "active" && (
                          <div className="mt-3">
                            <UgcUpload
                              campaignId={c.id}
                              replaceId={v.id}
                              maxMb={UGC_MAX_MB}
                              labels={{
                                file: t("ugc_file"),
                                fileHelp: t("ugc_file_h"),
                                note: t("ugc_note_label"),
                                notePh: t("ugc_note_ph"),
                                send: t("ugc_fix_upload"),
                                sending: t("ugc_sending"),
                                done: t("ugc_done"),
                                tooBig: t("ugc_too_big"),
                              }}
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {mine.length > 0 && (
            <div className="card p-5">
              <h2 className="mb-3 font-bold">{t("your_clips")}</h2>
              <ul className="space-y-3 text-sm">
                {mine.map((k) => (
                  <li
                    key={k.id}
                    className="flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <ExtLink href={k.url} />
                      <div className="text-xs text-muted">
                        {compact(k.views)} {t("views")} · {mmk(k.earned, t("ks"))}
                      </div>
                    </div>
                    <Status s={k.status} t={t} />
                  </li>
                ))}
              </ul>
            </div>
          )}

          {!ugc && (
          <div className="card p-5">
            <h2 className="mb-3 font-bold"><IconLabel name="trophy">{t("top_clippers")}</IconLabel></h2>
            {board.length === 0 ? (
              <p className="text-sm text-muted">{t("nothing_here")}</p>
            ) : (
              <ol className="space-y-2 text-sm">
                {board.map((r, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <span className="w-5 font-mono text-muted">{i + 1}</span>
                    {r.avatar ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={r.avatar}
                        alt=""
                        className="h-7 w-7 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-grad text-xs font-semibold text-white">
                        {r.name.trim().charAt(0).toUpperCase() || "?"}
                      </span>
                    )}
                    <span className="flex-1 truncate">{r.name}</span>
                    <span className="font-mono text-xs text-muted">
                      {compact(r.views)}
                    </span>
                    <span className="w-24 text-right font-mono text-xs text-lime">
                      {mmk(r.earned, t("ks"))}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
          )}
        </aside>
      </div>
    </>
  );
}

/** "facebook.com/kyawgaming" from a full URL — short enough for a button. */
function linkLabel(u: string): string {
  try {
    const x = new URL(u);
    const path = x.pathname.replace(/\/$/, "");
    return (x.hostname.replace(/^www\./, "") + path).slice(0, 40) + ((x.hostname + path).length > 44 ? "…" : "");
  } catch {
    return u.slice(0, 40);
  }
}
