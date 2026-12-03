import { tgCampaignsOn, tgChatOf } from "@/lib/db";
import { tgEnabled } from "@/lib/telegram";
import type { Key } from "@/lib/i18n";
import { connectTelegramAction, disconnectTelegramAction, toggleCampaignAlertsAction } from "../actions";
import { ActionForm, Submit } from "./client";

/** Connect / status card for Telegram alerts. `nudge` = dashboard version: only shown while not connected. */
export function TelegramCard({ userId, role, t, nudge = false }: { userId: number; role: string; t: (k: Key) => string; nudge?: boolean }) {
  if (!tgEnabled()) return null;
  const linked = !!tgChatOf(userId);
  const campaignsOn = linked && tgCampaignsOn(userId);
  if (nudge && linked) return null;
  return (
    <section className="card flex flex-wrap items-center gap-4 p-5">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-lime/10 text-lime" aria-hidden>
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
          <path d="M21.94 4.3 18.7 19.6c-.24 1.08-.88 1.35-1.78.84l-4.93-3.63-2.38 2.29c-.26.26-.48.48-.99.48l.35-5.02 9.13-8.25c.4-.35-.09-.55-.61-.2L6.2 13.2l-4.87-1.52c-1.06-.33-1.08-1.06.22-1.57L20.6 2.76c.88-.32 1.65.21 1.34 1.54Z" />
        </svg>
      </span>
      <div className="min-w-[12rem] flex-1">
        <h2 className="font-bold">{t("tg_title")}</h2>
        <p className="mt-0.5 text-xs leading-relaxed text-muted">
          {linked ? t("tg_on") : t(role === "brand" ? "tg_sub_brand" : "tg_sub_clipper")}
        </p>
      </div>
      {linked ? (
        <ActionForm action={disconnectTelegramAction} compact>
          <Submit variant="ghost" className="py-2 text-xs">{t("tg_disconnect")}</Submit>
        </ActionForm>
      ) : (
        <div className="w-full sm:w-auto">
          <ActionForm action={connectTelegramAction} compact>
            <Submit className="w-full py-2.5 text-sm sm:w-auto">{t("tg_connect")}</Submit>
          </ActionForm>
          <p className="mt-1.5 text-[11px] text-muted">{t("tg_connect_h")}</p>
        </div>
      )}
      {linked && role === "clipper" && (
        <ActionForm action={toggleCampaignAlertsAction} compact className="flex w-full items-center justify-between gap-3 border-t border-line pt-4">
          <input type="hidden" name="on" value={campaignsOn ? "0" : "1"} />
          <span className="text-sm">
            {t("tg_campaigns")}
            <span className="block text-xs text-muted">{t(campaignsOn ? "tg_campaigns_on" : "tg_campaigns_off")}</span>
          </span>
          <Submit variant="ghost" className="shrink-0 py-2 text-xs">{t(campaignsOn ? "tg_turn_off" : "tg_turn_on")}</Submit>
        </ActionForm>
      )}
    </section>
  );
}
