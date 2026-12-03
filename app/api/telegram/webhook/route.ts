import { timingSafeEqual } from "node:crypto";
import { linkTgByCode, setTgCampaignsByChat, unlinkTgChat } from "@/lib/db";
import { esc, sendTg, SITE, tgEnabled } from "@/lib/telegram";

// Telegram calls this for every message to the bot (setWebhook with secret_token = TELEGRAM_WEBHOOK_SECRET).
// Only two commands matter: "/start <code>" links the chat to the ShalClip user who made the code; "/stop" unlinks.
export async function POST(req: Request) {
  const want = process.env.TELEGRAM_WEBHOOK_SECRET ?? "";
  const got = req.headers.get("x-telegram-bot-api-secret-token") ?? "";
  if (!tgEnabled() || !want || got.length !== want.length || !timingSafeEqual(Buffer.from(got), Buffer.from(want)))
    return new Response("Not found", { status: 404 });

  const update = (await req.json().catch(() => null)) as { message?: { chat?: { id?: number; type?: string }; text?: string } } | null;
  const chat = update?.message?.chat;
  const text = (update?.message?.text ?? "").trim();
  if (!chat?.id || chat.type !== "private") return Response.json({ ok: true }); // groups/channels: ignore
  const chatId = String(chat.id);

  const start = /^\/start(?:\s+([a-f0-9]{24}))?$/.exec(text);
  if (start?.[1]) {
    const u = linkTgByCode(start[1], chatId);
    await sendTg(
      chatId,
      u
        ? `✅ <b>${esc(u.display_name)}</b> ရဲ့ ShalClip အကောင့်နဲ့ ချိတ်ပြီးပါပြီ။\nကလစ် approve ဖြစ်တာ၊ ငွေဝင်တာ စတဲ့ အသိပေးချက်တွေကို ဒီမှာ ပို့ပေးပါမယ်။\n\nရပ်ချင်ရင် /stop လို့ ပို့ပါ။`
        : `⌛ ဒီ link သက်တမ်းကုန်သွားပါပြီ။ ShalClip → Profile မှာ "Telegram ချိတ်မယ်" ကို ထပ်နှိပ်ပါ။\n${SITE}/dashboard/profile`,
    );
  } else if (text === "/nocampaigns" || text === "/campaigns") {
    const on = text === "/campaigns";
    const n = setTgCampaignsByChat(chatId, on);
    await sendTg(
      chatId,
      !n
        ? `ဒီ Telegram က ShalClip အကောင့်နဲ့ မချိတ်ရသေးပါ။\n${SITE}/dashboard/profile`
        : on
          ? "🔔 Campaign အသစ် alert ပြန်ဖွင့်ပြီးပါပြီ။"
          : "🔕 Campaign အသစ် alert ပိတ်လိုက်ပါပြီ။ ကလစ်၊ ငွေနဲ့ ဆိုင်တဲ့ alert တွေကိုတော့ ဆက်ပို့ပါမယ်။ ပြန်ဖွင့်ချင်ရင် /campaigns",
    );
  } else if (text === "/stop") {
    unlinkTgChat(chatId);
    await sendTg(chatId, "🔕 အသိပေးချက်တွေ ရပ်လိုက်ပါပြီ။ ပြန်ဖွင့်ချင်ရင် ShalClip → Profile မှာ ပြန်ချိတ်ပါ။");
  } else {
    await sendTg(chatId, `👋 ဒါက ShalClip အသိပေးချက် bot ပါ။ ချိတ်ဖို့ ShalClip → Profile မှာ "Telegram ချိတ်မယ်" ကို နှိပ်ပါ။\n${SITE}/dashboard/profile`);
  }
  return Response.json({ ok: true });
}
