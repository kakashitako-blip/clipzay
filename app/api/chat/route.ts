import Anthropic from "@anthropic-ai/sdk";
import { limited, limitedKey } from "@/lib/ratelimit";
import { chatCampaigns, chatSystemPrompt } from "@/lib/chatbot";

// Help chat bot (Claude Haiku 5.5). Streams plain text back to the widget.
// General questions only: it has no access to accounts. Cost guards: per-IP limits + a site-wide daily cap.
const MODEL = "claude-haiku-5-5";
// A first line like "Burmese question, so reply in Burmese only." (model talking to itself), with no Myanmar script or link.
const META_LINE = /^(?=[^\n\u1000-\u109F]{0,160}\n)(?=[^\n]*\b(?:Burmese|English|Myanmar)\b)(?=[^\n]*\b(?:repl|answer|respond|question|message|language))(?![^\n]*https?:)[^\n]*\n+/i;
const DAILY_MAX = Number(process.env.CHAT_DAILY_MAX ?? 3000); // answers per day, whole site
const MAX_TURNS = 16;
const MAX_CHARS = 800;

let client: Anthropic | null = null;
const getClient = () => (client ??= new Anthropic()); // reads ANTHROPIC_API_KEY

type InMsg = { role: "user" | "assistant"; content: string };

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { messages?: InMsg[]; lang?: string } | null;
  const my = body?.lang !== "en";
  const say = (myText: string, enText: string, status = 200) =>
    new Response(my ? myText : enText, { status, headers: { "content-type": "text/plain; charset=utf-8" } });

  if (!process.env.ANTHROPIC_API_KEY)
    return say("အကူအညီ chat ကို မကြာခင် ဖွင့်ပေးပါမယ်။ အခုလောလောဆယ် အကူအညီ စာမျက်နှာမှာ ကြည့်ပေးပါ။", "The help chat is coming soon. For now, please see the Help page.", 503);

  const raw = Array.isArray(body?.messages) ? body.messages : [];
  const messages: Anthropic.MessageParam[] = raw
    .filter((m) => (m?.role === "user" || m?.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .slice(-MAX_TURNS)
    .map((m) => ({ role: m.role, content: m.content.slice(0, m.role === "user" ? MAX_CHARS : 4000) }));
  while (messages.length && messages[0].role !== "user") messages.shift();
  if (!messages.length || messages[messages.length - 1].role !== "user") return say("မေးခွန်း ရေးပေးပါ။", "Please type a question.", 400);

  if ((await limited("chat-min", 8, 60_000)) || (await limited("chat-hour", 60, 60 * 60_000)))
    return say("မေးခွန်း အများကြီး ပို့ထားလို့ ခဏနေမှ ထပ်မေးပေးပါ။", "Too many messages. Please wait a moment and try again.", 429);
  if (limitedKey(`chat-day:${new Date().toISOString().slice(0, 10)}`, DAILY_MAX, 24 * 60 * 60_000))
    return say("ဒီနေ့အတွက် chat အသုံးများနေလို့ အကူအညီ စာမျက်နှာမှာ ကြည့်ပေးပါ။", "The help chat is busy today. Please see the Help page.", 429);

  const live = chatCampaigns();
  // Decide the reply language in code (Myanmar script in the last message = Burmese), so the model never narrates it.
  const replyMy = /[\u1000-\u109F]/.test(String(messages[messages.length - 1].content));
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(ctrl) {
      try {
        const s = getClient().messages.stream({
          model: MODEL,
          max_tokens: 2048,
          output_config: { effort: "low" }, // FAQ-style chat: short answers, little thinking
          system: [
            { type: "text", text: chatSystemPrompt(), cache_control: { type: "ephemeral" } },
            ...(live ? [{ type: "text" as const, text: live }] : []),
            { type: "text", text: `Write the whole reply in ${replyMy ? "Burmese" : "English"}. Start directly with the answer.` },
          ],
          messages,
        });
        // Hold back the first line until it is complete, and drop it if it is a note about the reply language.
        let head = "";
        let flushed = false;
        const flush = () => {
          flushed = true;
          const out = head.replace(META_LINE, "");
          if (out) ctrl.enqueue(encoder.encode(out));
        };
        for await (const ev of s) {
          if (ev.type !== "content_block_delta" || ev.delta.type !== "text_delta") continue;
          if (flushed) { ctrl.enqueue(encoder.encode(ev.delta.text)); continue; }
          head += ev.delta.text;
          if (head.includes("\n") || head.length > 200) flush();
        }
        if (!flushed) flush();
        const final = await s.finalMessage();
        if (final.stop_reason === "refusal")
          ctrl.enqueue(encoder.encode(replyMy ? "\n\nဒီမေးခွန်းကို ဖြေလို့ မရပါဘူး။ ShalClip အကြောင်း မေးပေးပါ။" : "\n\nI can't help with that one. Please ask about ShalClip."));
      } catch (e) {
        console.error("chat error:", e instanceof Anthropic.APIError ? `${e.status} ${e.message}` : e);
        ctrl.enqueue(encoder.encode(replyMy ? "\n\nခဏ ချို့ယွင်းနေပါတယ်။ နောက်မှ ထပ်မေးပေးပါ။" : "\n\nSomething went wrong. Please try again in a moment."));
      } finally {
        ctrl.close();
      }
    },
  });
  return new Response(stream, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
}
