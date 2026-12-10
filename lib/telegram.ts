// Telegram alerts. One ShalClip bot; each user links their own chat (Profile → Connect Telegram → /start <code>),
// so every alert goes privately to that one person.
// Env: TELEGRAM_BOT_TOKEN, TELEGRAM_BOT_USERNAME (without @), TELEGRAM_WEBHOOK_SECRET.
// With no token everything here is a no-op and the UI hides the Telegram section.
// TELEGRAM_API_BASE can point at a fake server for local tests.
import { mmk } from "./config";
import { campaignAlertChats, claimAnnouncement, takeBudgetAlerts, tgAdminChats, tgChatOf, unlinkTgChat } from "./db";

export const SITE = process.env.SITE_URL ?? "https://shalclip.com";

export function tgEnabled(): boolean {
  return !!(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_BOT_USERNAME);
}
export function tgBotLink(code: string): string {
  return `https://t.me/${process.env.TELEGRAM_BOT_USERNAME}?start=${code}`;
}

/** Escape text going inside an HTML-mode Telegram message. */
export function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export async function sendTg(chatId: string, html: string): Promise<boolean> {
  if (!tgEnabled()) return false;
  const base = process.env.TELEGRAM_API_BASE ?? "https://api.telegram.org";
  try {
    const r = await fetch(`${base}/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: html, parse_mode: "HTML", disable_web_page_preview: true }),
      signal: AbortSignal.timeout(8_000),
    });
    // 403 = the user blocked the bot / deleted the chat: stop trying
    if (r.status === 403) unlinkTgChat(chatId);
    return r.ok;
  } catch {
    return false; // Telegram down or slow: an alert is never worth failing the user's action
  }
}

/** Fire-and-forget alert to one user (only if they linked Telegram). */
export function notify(userId: number, html: string) {
  if (!tgEnabled()) return;
  const chat = tgChatOf(userId);
  if (chat) void sendTg(chat, html);
}

function adminUsernames(): string[] {
  return (process.env.ADMIN_USERS ?? (process.env.NODE_ENV === "production" ? "" : "admin"))
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}
export function notifyAdmins(html: string) {
  if (!tgEnabled()) return;
  for (const chat of tgAdminChats(adminUsernames())) void sendTg(chat, html);
}

// "New clips to review" at most once per brand per 20 minutes, so a busy campaign doesn't flood the brand.
const lastClipPing = new Map<number, number>();
export function notifyBrandNewClip(brandId: number, campaignId: number, title: string) {
  const now = Date.now();
  if (now - (lastClipPing.get(brandId) ?? 0) < 20 * 60_000) return;
  lastClipPing.set(brandId, now);
  notify(brandId, `📥 <b>${esc(title)}</b> မှာ စစ်ရန် ကလစ်အသစ် ရောက်နေပါတယ်။\n${SITE}/brand/campaigns/${campaignId}`);
}

/** Send any "budget running low / used up" alerts that just became due. Cheap; call after money moves. */
export function sendBudgetAlerts() {
  if (!tgEnabled()) return;
  for (const a of takeBudgetAlerts()) {
    notify(
      a.brand_id,
      a.kind === "low"
        ? `⚠️ <b>${esc(a.title)}</b> ရဲ့ budget ၂၀% အောက် ရောက်ပါပြီ (ကျန် ${mmk(a.left, "ကျပ်")})။ ဆက် run ချင်ရင် ငွေဖြည့်ပါ။\n${SITE}/brand/campaigns/${a.id}`
        : `🏁 <b>${esc(a.title)}</b> ရဲ့ budget ကုန်သွားလို့ campaign ရပ်သွားပါပြီ။ ငွေဖြည့်ရင် ပြန်စလို့ရပါတယ်။\n${SITE}/brand/campaigns/${a.id}`,
    );
  }
}

/**
 * "New campaign" broadcast to every clipper who opted in — once per campaign, the first time it goes live.
 * Sent in the background ~25 messages/second (Telegram allows ~30/s per bot), so the admin's click returns at once.
 */
export function announceCampaign(c: { id: number; title: string; brand_name?: string; rate_per_1k: number; pool: number; kind?: string }) {
  if (!tgEnabled() || !claimAnnouncement(c.id)) return;
  const chats = campaignAlertChats();
  const html =
    `🆕 <b>Campaign အသစ်</b>${c.brand_name ? ` — ${esc(c.brand_name)}` : ""}\n<b>${esc(c.title)}</b>\n` +
    (c.kind === "ugc" ? `UGC · ဗီဒီယိုတစ်ပုဒ် <b>${mmk(c.rate_per_1k, "ကျပ်")}</b>` : `View ၁,၀၀၀ ကို <b>${mmk(c.rate_per_1k, "ကျပ်")}</b>`) + ` · Budget ${mmk(c.pool, "ကျပ်")}\n${SITE}/campaigns/${c.id}\n\n` +
    `<i>ဒီ alert မလိုရင် /nocampaigns</i>`;
  void (async () => {
    for (const chat of chats) {
      await sendTg(chat, html);
      await new Promise((r) => setTimeout(r, 40));
    }
  })();
}
