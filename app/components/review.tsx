import type { Clip, ViewReport } from "@/lib/db";
import { compact, PLATFORM_LABEL } from "@/lib/config";
import type { Key } from "@/lib/i18n";
import { FLAG_TEXT } from "@/lib/fraud";
import { clearFlagAction, decideViewReportAction, markFraudAction, requestProofAction, reviewClipAction } from "../actions";
import { ActionForm, Submit } from "./client";
import { Empty, ExtLink, ProofLink } from "./ui";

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
    <span className="inline-flex flex-wrap items-center gap-1.5 text-[11px]">
      <span className={`pill ${color}`} title={flags.map((f) => FLAG_TEXT[f]?.[lang] ?? f).join(" · ")}>
        risk {k.risk}
      </span>
      {er !== null && (
        <span className="text-muted">
          ❤ {compact(k.likes ?? 0)} · 💬 {compact(k.comments ?? 0)} · ↗ {compact(k.shares ?? 0)} · 🔖{" "}
          {compact(k.saves ?? 0)} · ER {er.toFixed(1)}%
        </span>
      )}
      {k.followers !== null && <span className="text-muted">· 👤 {compact(k.followers)}</span>}
      {k.posted_at && <span className="text-muted">· 📅 {k.posted_at.slice(0, 10)}</span>}
      {flags.map((f) => (
        <span key={f} className="text-rose/90">
          ⚑ {FLAG_TEXT[f]?.[lang] ?? f}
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
              <div className="text-[11px] text-warn">⏳ {t("proof_requested")}: {k.proof_request}</div>
            )}
            {k.proof_status === "submitted" && (
              <div className="mt-1 rounded-xl bg-panel-2 p-2.5 text-xs">
                <div className="font-semibold text-lime">📎 {t("proof_submitted")}</div>
                {k.proof_note && <p className="mt-1 whitespace-pre-line text-fg">“{k.proof_note}”</p>}
                <div className="mt-1 flex flex-wrap gap-2">
                  {(k.proof_files ?? "").split(",").filter(Boolean).map((f) => (
                    <ProofLink key={f} file={f} />
                  ))}
                </div>
              </div>
            )}
            {k.proof_status !== "requested" && (
              <ActionForm action={requestProofAction} compact className="mt-1.5 flex flex-wrap items-center gap-2">
                <input type="hidden" name="id" value={k.id} />
                <input name="message" defaultValue={t("proof_default")} className="input min-w-0 flex-1 py-1.5 text-xs" />
                <Submit variant="ghost" className="py-1.5 text-xs">
                  📎 {t("ask_proof")}
                </Submit>
              </ActionForm>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <ActionForm action={clearFlagAction} compact>
              <input type="hidden" name="id" value={k.id} />
              <Submit variant="ghost" className="py-1.5 text-xs">
                ✓ {t("clear_flag")}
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
      {clips.map((k) => (
        <li key={k.id} className="flex flex-wrap items-center gap-3 py-3">
          <div className="min-w-0 flex-1 basis-72">
            <ExtLink href={k.url} />
            <div className="text-xs text-muted">
              {PLATFORM_LABEL[k.platform]} · @{k.handle} · {k.clipper_name} · {compact(k.views)} {t("views")}
              {showCampaign && <> · {k.campaign_title}</>}
            </div>
            {k.views > 0 && <RiskBadge k={k} lang={lang} />}
            {k.views === 0 && k.flags.includes("owner_unchecked") && (
              <div className="mt-1 text-xs text-warn">⚑ {FLAG_TEXT.owner_unchecked[lang]}</div>
            )}
          </div>
          <ActionForm action={reviewClipAction} compact className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="id" value={k.id} />
            <input name="reason" placeholder="reason (if rejecting)" className="input w-40 py-1.5 text-xs" />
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
              <span className="font-mono text-fg">{r.views.toLocaleString()}</span> · ❤ {r.likes ?? "?"} · 💬{" "}
              {r.comments ?? "?"}
              {r.likes !== null && r.views > 0 && (
                <span className={(r.likes + (r.comments ?? 0)) / r.views < 0.005 ? "text-rose" : ""}>
                  {" "}
                  · ER {(((r.likes + (r.comments ?? 0)) / r.views) * 100).toFixed(1)}%
                </span>
              )}{" "}
              <ProofLink file={r.proof} />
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
