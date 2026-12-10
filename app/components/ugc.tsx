import type { UgcVideo } from "@/lib/db";
import { mmDate, mmk, UGC_MAX_REVISIONS } from "@/lib/config";
import type { Key } from "@/lib/i18n";
import { decideUgcAction } from "../actions";
import { ActionForm, Submit } from "./client";
import { Empty, Status } from "./ui";

type T = (k: Key) => string;

const REJECT_REASONS: Record<"my" | "en", string[]> = {
  en: ["Does not follow the brief", "Product not shown clearly", "Low quality / hard to watch", "Not original / copied", "Bad sound"],
  my: ["Brief အတိုင်း မဟုတ်ပါ", "ပစ္စည်းကို ရှင်းရှင်း မပြထားပါ", "Quality နိမ့်လွန်းပါတယ်", "ကိုယ်ပိုင်မဟုတ် / ကူးထားတာပါ", "အသံ မကောင်းပါ"],
};

// UGC videos for the brand (or admin) to watch, approve (pays the creator), ask for changes, or reject with a reason;
// approved ones download.
export function UgcReviewList({ videos, t, lang, showCampaign }: { videos: UgcVideo[]; t: T; lang: "my" | "en"; showCampaign?: boolean }) {
  if (!videos.length) return <Empty>{t("nothing_here")}</Empty>;
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <datalist id={`ugc-reasons-${lang}`}>
        {REJECT_REASONS[lang].map((r) => (
          <option key={r} value={r} />
        ))}
      </datalist>
      {videos.map((v) => (
        <li key={v.id} className="flex flex-col overflow-hidden rounded-2xl border border-line bg-panel">
          <video src={`/api/ugc/${v.file}`} controls preload="metadata" playsInline className="aspect-[9/16] max-h-[460px] w-full bg-black object-contain" />
          <div className="flex flex-1 flex-col gap-2 p-4 text-sm">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="truncate font-medium">{v.creator_name}</div>
                <div className="text-xs text-muted">
                  @{v.username} · {mmDate(v.created_at)}
                  {showCampaign && <> · {v.campaign_title}</>}
                </div>
              </div>
              <Status s={v.status} t={t} />
            </div>
            {v.note && <p className="whitespace-pre-line text-xs text-fg/80">{v.note}</p>}
            {v.status === "rejected" && v.reject_reason && <p className="text-xs text-rose">{v.reject_reason}</p>}
            {v.status === "changes" && (
              <div className="rounded-xl border border-warn/30 bg-warn/5 p-2.5 text-xs">
                <p className="whitespace-pre-line text-fg/90">{v.change_note}</p>
                <p className="mt-1 text-muted">{t("ugc_waiting_creator")}</p>
              </div>
            )}
            {v.status === "approved" && (
              <div className="mt-auto flex items-center justify-between gap-2 pt-1">
                <span className="font-mono text-xs text-muted">{mmk(v.earned, t("ks"))}</span>
                <a href={`/api/ugc/${v.file}?dl=1`} className="btn btn-ghost py-1.5 text-xs">
                  {t("ugc_download")}
                </a>
              </div>
            )}
            {v.status === "pending" && (
              <ActionForm action={decideUgcAction} compact className="mt-auto flex flex-wrap items-center gap-2 pt-1">
                <input type="hidden" name="id" value={v.id} />
                <input name="reason" list={`ugc-reasons-${lang}`} maxLength={500} placeholder={t("ugc_review_ph")} className="input min-w-0 flex-1 basis-full py-1.5 text-xs" />
                <Submit name="decision" value="approve" className="py-1.5 text-xs">
                  {t("approve")}
                </Submit>
                {v.revisions < UGC_MAX_REVISIONS && (
                  <Submit name="decision" value="changes" variant="ghost" className="py-1.5 text-xs">
                    {t("ugc_request_changes")}
                  </Submit>
                )}
                <Submit name="decision" value="reject" variant="danger" className="py-1.5 text-xs">
                  {t("reject")}
                </Submit>
                {v.revisions > 0 && <span className="basis-full text-[11px] text-muted">{t("ugc_fixes_left").replace("{n}", String(UGC_MAX_REVISIONS - v.revisions))}</span>}
              </ActionForm>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
