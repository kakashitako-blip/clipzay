import type { Clip, ViewReport } from "@/lib/db";
import { compact, PLATFORM_LABEL, mmDate } from "@/lib/config";
import type { Key } from "@/lib/i18n";
import { FLAG_TEXT } from "@/lib/fraud";
import { clearFlagAction, decideViewReportAction, markFraudAction, requestProofAction, reviewClipAction } from "../actions";
import { ActionForm, Submit } from "./client";
import { Empty, ExtLink, ProofLink, TagWarning } from "./ui";
import { IconLabel } from "./icons";

type T = (k: Key) => string;

// Risk 0–100 with a colour, plus engagement rate so a reviewer sees the evidence at a glance.
export function RiskBadge({ k, lang }: { k: Clip; lang: "my" | "en" }) {
  const color = k.risk >= 60 ? "border-rose/50 text-rose" : k.risk >= 30 ? "border-warn/50 text-warn" : "border-line text-muted";
  const er =
    k.likes !== null && k.views > 0
      ? ((k.likes + (k.comments ?? 0) + (k.shares ?? 0) + (k.saves ?? 0)) / k.views) * 100
      : null;
  const flags = k.flags ? k.flags.split(",").filter(Boolean) : [];
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5 text-[12px]">
      <span className={`pill ${color}`} title={flags.map((f) => FLAG_TEXT[f]?.[lang] ?? f).join(" · ")}>
        risk {k.risk}
      </span>
      {er !== null && (
        <span className="text-muted">
          <IconLabel name="heart" className="gap-1">{compact(k.likes ?? 0)}</IconLabel> · <IconLabel name="comment" className="gap-1">{compact(k.comments ?? 0)}</IconLabel> ·{" "}
          <IconLabel name="share" className="gap-1">{compact(k.shares ?? 0)}</IconLabel> · <IconLabel name="bookmark" className="gap-1">{compact(k.saves ?? 0)}</IconLabel> · ER{" "}
          {er.toFixed(1)}%
        </span>
      )}
      {k.followers !== null && <span className="text-muted">· <IconLabel name="user" className="gap-1">{compact(k.followers)}</IconLabel></span>}
      {k.posted_at && <span className="text-muted">· <IconLabel name="calendar" className="gap-1">{mmDate(k.posted_at)}</IconLabel></span>}
      {flags.map((f) => (
        <span key={f} className="text-rose/90">
          <IconLabel name="flag" className="gap-1">{FLAG_TEXT[f]?.[lang] ?? f}</IconLabel>
        </span>
      ))}
    </span>
  );
}

export function FlaggedList({ clips, t, lang, isAdmin }: { clips: Clip[]; t: T; lang: "my" | "en"; isAdmin: boolean }) {
  if (!clips.length) return <Empty>{t("nothing_here")}</Empty>;
  return (
    <ul className="divide-y divide-line">
      {clips.map((k) => (
        <li key={k.id} className="flex flex-wrap items-center gap-3 py-3">
          <div className="min-w-0 flex-1 basis-72 space-y-1">
            <ExtLink href={k.url} />
            <div className="text-xs text-muted">
              {PLATFORM_LABEL[k.platform]} · @{k.handle} · {k.clipper_name} · {k.views.toLocaleString()} {t("views")} ·{" "}
              {k.campaign_title}
            </div>
            <RiskBadge k={k} lang={lang} />
            {k.proof_status === "requested" && (
              <div className="text-[12px] text-wait"><IconLabel name="hourglass">{t("proof_requested")}</IconLabel>: {k.proof_request}</div>
            )}
            {k.proof_status === "submitted" && (
              <div className="mt-1 rounded-xl bg-panel-2 p-2.5 text-xs">
                <div className="font-semibold text-wait"><IconLabel name="clip">{t("proof_submitted")}</IconLabel></div>
                {k.proof_note && <p className="mt-1 whitespace-pre-line text-fg">“{k.proof_note}”</p>}
                <div className="mt-1 flex flex-wrap gap-2">
                  {(k.proof_files ?? "").split(",").filter(Boolean).map((f) => (
                    <ProofLink key={f} file={f} label={t("screenshot")} />
                  ))}
                </div>
              </div>
            )}
            {k.proof_status !== "requested" && (
              <ActionForm action={requestProofAction} compact className="mt-1.5 flex flex-wrap items-center gap-2">
                <input type="hidden" name="id" value={k.id} />
                <input name="message" defaultValue={t("proof_default")} className="input min-w-0 flex-1 py-1.5 text-xs" />
                <Submit variant="ghost" className="py-1.5 text-xs">
                  <IconLabel name="clip">{t("ask_proof")}</IconLabel>
                </Submit>
              </ActionForm>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <ActionForm action={clearFlagAction} compact>
              <input type="hidden" name="id" value={k.id} />
              <Submit variant="ghost" className="py-1.5 text-xs">
                <IconLabel name="check">{t("clear_flag")}</IconLabel>
              </Submit>
            </ActionForm>
            <ActionForm action={markFraudAction} compact className="flex gap-2">
              <input type="hidden" name="id" value={k.id} />
              <Submit variant="danger" className="py-1.5 text-xs">
                {t("fraud")}
              </Submit>
              {isAdmin && (
                <Submit name="ban" value="1" variant="danger" className="py-1.5 text-xs">
                  {t("fraud_ban")}
                </Submit>
              )}
            </ActionForm>
          </div>
        </li>
      ))}
    </ul>
  );
}

const REJECT_REASONS: Record<"my" | "en", string[]> = {
  en: ["Does not follow the brief", "Caption tags missing", "Low quality / hard to watch", "Not original / reposted", "Wrong product or content"],
  my: ["Brief အတိုင်း မဟုတ်ပါ", "Caption tag မပါပါ", "Quality နိမ့်လွန်းပါတယ်", "ကိုယ်ပိုင်မဟုတ် / ပြန်တင်ထားတာပါ", "ပစ္စည်း / content မှားနေပါတယ်"],
};

export function ClipReviewList({
  clips,
  t,
  lang,
  showCampaign = false,
}: {
  clips: Clip[];
  t: T;
  lang: "my" | "en";
  showCampaign?: boolean;
}) {
  if (!clips.length) return <Empty>{t("nothing_here")}</Empty>;
  return (
    <ul className="divide-y divide-line">
      {/* common rejection reasons to pick from; a reason is required to reject (the clipper can appeal it) */}
      <datalist id={`reasons-${lang}`}>
        {REJECT_REASONS[lang].map((r) => (
          <option key={r} value={r} />
        ))}
      </datalist>
      {clips.map((k) => (
        <li key={k.id} className="flex flex-wrap items-center gap-3 py-3">
          <div className="min-w-0 flex-1 basis-72">
            <ExtLink href={k.url} />
            <div className="text-xs text-muted">
              {PLATFORM_LABEL[k.platform]} · @{k.handle} · {k.clipper_name} · {compact(k.views)} {t("views")}
              {showCampaign && <> · {k.campaign_title}</>}
            </div>
            <TagWarning k={k} t={t} />
            {k.views > 0 && <RiskBadge k={k} lang={lang} />}
            {k.views === 0 && k.flags.includes("owner_unchecked") && (
              <div className="mt-1 text-xs text-warn"><IconLabel name="flag">{FLAG_TEXT.owner_unchecked[lang]}</IconLabel></div>
            )}
          </div>
          <ActionForm action={reviewClipAction} compact className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="id" value={k.id} />
            <input name="reason" list={`reasons-${lang}`} maxLength={300} placeholder={t("reject_reason_ph")} className="input w-56 py-1.5 text-xs" />
            <Submit name="decision" value="approve" className="py-1.5 text-xs">
              {t("approve")}
            </Submit>
            <Submit name="decision" value="reject" variant="danger" className="py-1.5 text-xs">
              {t("reject")}
            </Submit>
          </ActionForm>
        </li>
      ))}
    </ul>
  );
}

export function ViewReportList({ reports, t }: { reports: ViewReport[]; t: T }) {
  if (!reports.length) return <Empty>{t("nothing_here")}</Empty>;
  return (
    <ul className="divide-y divide-line">
      {reports.map((r) => (
        <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
          <div className="min-w-0 flex-1 basis-72">
            <ExtLink href={r.url!} />
            <div className="text-xs text-muted">
              {r.clipper_name} · {r.campaign_title} · {compact(r.current_views ?? 0)} →{" "}
              <span className="font-mono text-fg">{r.views.toLocaleString()}</span> · <IconLabel name="heart" className="gap-1">{r.likes ?? "?"}</IconLabel> ·{" "}
              <IconLabel name="comment" className="gap-1">{r.comments ?? "?"}</IconLabel>
              {r.likes !== null && r.views > 0 && (
                <span className={(r.likes + (r.comments ?? 0)) / r.views < 0.005 ? "text-rose" : ""}>
                  {" "}
                  · ER {(((r.likes + (r.comments ?? 0)) / r.views) * 100).toFixed(1)}%
                </span>
              )}{" "}
              <ProofLink file={r.proof} label={t("screenshot")} />
            </div>
          </div>
          <ActionForm action={decideViewReportAction} compact className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="id" value={r.id} />
            <input name="views" inputMode="numeric" placeholder="correct views?" className="input w-32 py-1.5 text-xs" />
            <Submit name="decision" value="accept" className="py-1.5 text-xs">
              {t("approve")}
            </Submit>
            <Submit name="decision" value="reject" variant="danger" className="py-1.5 text-xs">
              {t("reject")}
            </Submit>
          </ActionForm>
        </li>
      ))}
    </ul>
  );
}
