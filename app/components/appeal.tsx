import type { Clip } from "@/lib/db";
import type { Key } from "@/lib/i18n";
import { PLATFORM_LABEL } from "@/lib/config";
import { appealAction, decideAppealAction } from "../actions";
import { ActionForm, Submit } from "./client";
import { Empty, ExtLink } from "./ui";
import { Icon, IconLabel } from "./icons";

type T = (k: Key) => string;

/** Clipper side: appeal a rejected clip once, then see the outcome. */
export function AppealBox({ k, t }: { k: Clip; t: T }) {
  if (k.appeal_status === "open")
    return <div className="mt-1 text-xs text-warn"><IconLabel name="hourglass">{t("appeal_open")}</IconLabel></div>;
  if (k.appeal_status === "upheld" || k.appeal_status === "overturned")
    return (
      <div className={`mt-1 text-xs ${k.appeal_status === "overturned" ? "text-lime" : "text-muted"}`}>
        {k.appeal_status === "overturned" ? <IconLabel name="checkCircle">{t("appeal_overturned")}</IconLabel> : <IconLabel name="scale">{t("appeal_upheld")}</IconLabel>}
        {k.appeal_note && <span className="text-muted"> — “{k.appeal_note}”</span>}
      </div>
    );
  if (k.status !== "rejected") return null;
  return (
    <details className="mt-1.5 text-xs">
      <summary className="w-fit cursor-pointer font-medium text-lime hover:underline">{t("appeal")}</summary>
      <ActionForm action={appealAction} className="mt-2 space-y-2">
        <input type="hidden" name="clip_id" value={k.id} />
        <textarea
          name="text"
          required
          minLength={10}
          maxLength={1000}
          rows={3}
          placeholder={t("appeal_ph")}
          className="input w-full min-w-56 text-xs"
        />
        <p className="text-[11px] text-muted">{t("appeal_help")}</p>
        <Submit className="py-1.5 text-xs">{t("appeal_send")}</Submit>
      </ActionForm>
    </details>
  );
}

/** Admin side: open appeals with the original reason, the clipper's case, and overturn / uphold. */
export function AppealList({ clips, t }: { clips: Clip[]; t: T }) {
  if (!clips.length) return <Empty>{t("nothing_here")}</Empty>;
  return (
    <ul className="divide-y divide-line">
      {clips.map((k) => (
        <li key={k.id} className="space-y-2 py-4 text-sm">
          <div>
            <ExtLink href={k.url} />
            <div className="text-xs text-muted">
              {k.clipper_name}
              {k.clipper_banned ? <> <Icon name="ban" className="-mt-0.5 h-3 w-3 text-rose" /></> : ""} · @{k.handle} · {k.campaign_title} · {PLATFORM_LABEL[k.platform]} ·{" "}
              {k.views.toLocaleString()} {t("views")} · {t("risk")} {k.risk}
            </div>
          </div>
          <div className="rounded-lg bg-rose/5 px-3 py-2 text-xs">
            <span className="text-muted">{t("appeal_reason")}:</span> <span className="text-rose">{k.reject_reason}</span>
          </div>
          <div className="rounded-lg bg-panel-2 px-3 py-2 text-xs">
            <span className="text-muted">{t("appeal_case")}:</span> {k.appeal_text}
            <div className="mt-1 text-[11px] text-muted">{k.appeal_at}</div>
          </div>
          <ActionForm action={decideAppealAction} compact className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="id" value={k.id} />
            <input name="note" placeholder={t("appeal_note_ph")} className="input min-w-0 flex-1 basis-48 py-1.5 text-xs" />
            <Submit name="decision" value="overturn" className="py-1.5 text-xs">
              {t("appeal_overturn")}
            </Submit>
            <Submit name="decision" value="uphold" variant="danger" className="py-1.5 text-xs">
              {t("appeal_uphold")}
            </Submit>
          </ActionForm>
          {k.clipper_banned ? <p className="text-[11px] text-muted">{t("appeal_ban_note")}</p> : null}
        </li>
      ))}
    </ul>
  );
}
