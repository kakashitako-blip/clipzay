import type { Metadata } from "next";
import Link from "next/link";
import { getLang, getT } from "@/lib/i18n";
import { HOLD_DAYS, PAYOUT_DAY } from "@/lib/config";
import { DAY_MY } from "@/lib/faq";
import { Em, Words } from "../components/ui";
import { Icon } from "../components/icons";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLang()) === "en" ? "Clipper guide — ShalClip" : "Clipper လမ်းညွှန် — ShalClip" };
}

type Lang = "my" | "en";
type IconName = Parameters<typeof Icon>[0]["name"];

// Copy lives here (not i18n.ts): it's one long page, and both languages read better kept side by side.
const C = {
  eyebrow: { my: "Clipper လမ်းညွှန်", en: "Clipper guide" },
  pre: { my: "ကလစ်ကောင်း", en: "How to make clips" },
  em: { my: "လုပ်နည်း", en: "that earn" },
  sub: {
    my: "Streamer၊ vlogger၊ podcast တွေရဲ့ ရှည်လျားတဲ့ video ထဲက အကောင်းဆုံး အပိုင်းကို ၁၅–၆၀ စက္ကန့်၊ ဒေါင်လိုက် (9:16) ဖြတ်ပြီး ကိုယ့် TikTok မှာ တင်ပါ။ View အစစ် များလေ ငွေရလေပါပဲ။",
    en: "Take the best moment from a streamer's, vlogger's or podcast's long video, cut it to 15–60 seconds in vertical 9:16, and post it on your TikTok. The more real views, the more you earn.",
  },
  stepsTitle: { my: "အဆင့် ၅ ဆင့်", en: "Five steps" },
  steps: {
    my: [
      ["Campaign ရွေးပါ", "နှုန်း၊ စည်းကမ်း၊ caption မှာ ထည့်ရမယ့် tag တွေကို အရင်ဖတ်ပါ။"],
      ["Moment ရှာပါ", "\"မူရင်း ဗီဒီယို\" link ကနေ stream / video ကို ကြည့်ပြီး အကောင်းဆုံး အပိုင်းကို ရှာပါ။"],
      ["ဖြတ်ပါ", "CapCut နဲ့ 9:16 ဖြတ်ပြီး မြန်မာ စာတန်း ထည့်ပါ။"],
      ["TikTok မှာ တင်ပါ", "ShalClip နဲ့ ချိတ်ထားတဲ့ account ကနေ Public နဲ့ တင်ပြီး caption မှာ campaign tag တွေ ထည့်ပါ။"],
      ["ShalClip မှာ link တင်ပါ", "Campaign page ရဲ့ \"ကလစ် တင်သွင်းမယ်\" မှာ link ထည့်ပါ။ View ကို အလိုအလျောက် ရေတွက်ပါတယ်။"],
    ],
    en: [
      ["Pick a campaign", "Read the rate, the rules and the tags you must put in the caption."],
      ["Find the moment", "Open the source link, watch the stream or video and find the best part."],
      ["Cut it", "Edit to 9:16 in CapCut and add Burmese subtitles."],
      ["Post on TikTok", "Post it as Public from the account you linked to ShalClip, with the campaign's tags in the caption."],
      ["Submit the link", "Paste the link under \"Submit a clip\" on the campaign page. Views are counted automatically."],
    ],
  },
  momentsTitle: { my: "ဘယ် moment တွေ ဖြတ်ရမလဲ", en: "Which moments to cut" },
  moments: {
    my: [
      ["trophy", "Gaming", "Clutch၊ 1vs4၊ ရူးသွပ်တဲ့ reaction၊ teammate တွေနဲ့ ရယ်ကြတဲ့ အပိုင်း"],
      ["camera", "IRL / Vlog", "ရယ်စရာ ဖြစ်ရပ်၊ မထင်မှတ်ထားတာ၊ ပထမဆုံး စားကြည့်တဲ့ reaction၊ လှပတဲ့ နေရာ"],
      ["comment", "Podcast", "ငြင်းခုံတဲ့ အပိုင်း၊ hot take၊ ရယ်စရာ ဇာတ်လမ်း၊ အံ့ဩစရာ အဖြေ"],
    ],
    en: [
      ["trophy", "Gaming", "Clutches, 1v4s, wild reactions, the squad losing it together"],
      ["camera", "IRL / Vlog", "Funny accidents, surprises, first-bite reactions, beautiful places"],
      ["comment", "Podcast", "Arguments, hot takes, funny stories, answers nobody expected"],
    ],
  },
  chatTip: {
    my: "Live chat အရမ်း လှုပ်ရှားသွားတဲ့ နေရာက များသောအားဖြင့် အကောင်းဆုံး moment ပါပဲ။",
    en: "Where the live chat suddenly explodes is usually the best moment.",
  },
  hookTitle: { my: "ပထမ ၂ စက္ကန့်", en: "The first 2 seconds" },
  hookSub: { my: "ကြည့်သူ ဆက်ကြည့်မလား scroll ဆွဲသွားမလား ဒီမှာ ဆုံးဖြတ်ပါတယ်။", en: "This is where viewers decide to stay or scroll." },
  hook: {
    my: ["အကောင်းဆုံး အပိုင်းကို ရှေ့ဆုံးမှာ ထားပါ။ Intro မထည့်ပါနဲ့။", "အပေါ်မှာ စာတန်းတိုတို ထည့်ပါ — \"ဒီလူ 1vs4 နဲ့ နိုင်သွားတယ်\"၊ \"ဒီအဖြေကို ဘယ်သူမှ မမျှော်လင့်ထားဘူး\""],
    en: ["Put the best part first. No intros.", "Add a short line on top — \"He just won a 1v4\", \"Nobody expected this answer\""],
  },
  editTitle: { my: "CapCut အခြေခံ", en: "CapCut basics" },
  edit: {
    my: [
      "Canvas ကို 9:16 ထားပါ။",
      "Gaming ဆိုရင် အပေါ်မှာ streamer မျက်နှာ (facecam)၊ အောက်မှာ gameplay ထားပါ။",
      "မြန်မာ စာတန်း ထည့်ပါ — အသံမဖွင့်ဘဲ ကြည့်တဲ့သူ အများကြီး ရှိပါတယ်။",
      "အရေးကြီးတဲ့ အချိန်မှာ zoom ချဲ့ပြီး ငြိမ်နေတဲ့ အပိုင်းတွေကို ဖြတ်ထုတ်ပါ။",
    ],
    en: [
      "Set the canvas to 9:16.",
      "For gaming, stack the streamer's facecam on top and gameplay below.",
      "Add Burmese subtitles — lots of people watch with the sound off.",
      "Zoom in on the key moment and cut every slow second.",
    ],
  },
  captionTitle: { my: "Caption", en: "Caption" },
  caption: {
    my: [
      "Campaign ရဲ့ မဖြစ်မနေ ထည့်ရမယ့် tag တွေ (ဥပမာ @hein.gaming #HeinClips) ကို ထည့်ပါ။ မပါရင် streamer က ပယ်ချနိုင်ပါတယ်။",
      "မေးခွန်းတစ်ခု ထည့်ပါ — \"မင်းဆို ဘာလုပ်မလဲ?\" Comment ပိုလာပါတယ်။",
    ],
    en: [
      "Add the campaign's required tags (for example @hein.gaming #HeinClips). Without them the streamer can reject the clip.",
      "Ask a question — \"What would you do?\" It brings more comments.",
    ],
  },
  noTitle: { my: "ပယ်ချခံရမယ့် အရာများ", en: "What gets a clip rejected" },
  no: {
    my: [
      "တခြား clipper ရဲ့ ကလစ်ကို ပြန်တင်တာ၊ ကိုယ့်မဟုတ်တဲ့ account ကနေ တင်တာ",
      "Campaign မစခင် တင်ထားတဲ့ ဗီဒီယိုဟောင်း",
      "View / like ဝယ်တာ၊ bot၊ view-for-view group၊ TikTok Promote — ငွေဖြတ်ပြီး account ကို အမြဲတမ်း ban ပါမယ်",
      "TikTok library ပြင်ပက copyright သီချင်း",
      "မဖြတ်မညှပ်ဘဲ ရှည်ရှည်ကြီး တင်တာ၊ ရိုင်းစိုင်းတဲ့ / အမုန်းစကား ပါတာ",
    ],
    en: [
      "Re-posting another clipper's clip, or posting from an account that isn't yours",
      "Old videos posted before the campaign started",
      "Bought views or likes, bots, view-for-view groups, TikTok Promote — earnings are clawed back and the account is banned for life",
      "Copyrighted music from outside TikTok's library",
      "Long uncut uploads, insults or hate speech",
    ],
  },
  moneyTitle: { my: "ငွေ ဘယ်လို ရလဲ", en: "How you get paid" },
  money: {
    my: [
      ["View အစစ် ၁,၀၀၀ တိုင်း", "Campaign နှုန်းအတိုင်း ရပါတယ်။ ကလစ်တစ်ခုချင်းစီမှာ အများဆုံး ရနိုင်တဲ့ ပမာဏ ရှိပါတယ်။"],
      ["{d} ရက် ထိန်းထား", "View အတု စစ်ဖို့ ထိန်းထားပြီးမှ ထုတ်လို့ရပါတယ်။"],
      ["{day} နေ့တိုင်း လွှဲ", "KBZPay / Wave သို့ လွှဲပေးပါတယ်။"],
    ],
    en: [
      ["Per 1,000 real views", "You earn the campaign's rate, up to its maximum per clip."],
      ["Held {d} days", "Earnings unlock after the hold, so fake views can be caught first."],
      ["Paid every {day}", "Sent to your KBZPay / Wave."],
    ],
  },
  moreTitle: { my: "ငွေ ပိုရဖို့", en: "Earn more" },
  more: {
    my: [
      "Campaign တစ်ခုမှာ ကလစ် အများကြီး တင်ပါ — တစ်ခု viral ဖြစ်ရင် ရပါပြီ။",
      "ညနေ ၇–၁၀ နာရီ (မြန်မာစံတော်ချိန်) မှာ တင်ပါ။",
      "Telegram ချိတ်ထားရင် campaign အသစ်၊ approve ဖြစ်တာကို ချက်ချင်း သိရပါမယ်။",
    ],
    en: [
      "Post many clips per campaign — one viral clip is enough.",
      "Post between 7 and 10 pm Myanmar time.",
      "Connect Telegram to hear about new campaigns and approvals right away.",
    ],
  },
  cta: { my: "Campaign များ ကြည့်မယ်", en: "Browse campaigns" },
  ctaSub: { my: "ပထမဆုံး ကလစ်ကို ဒီနေ့ပဲ စလုပ်ပါ။", en: "Make your first clip today." },
} as const;

function Section({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="reveal text-2xl font-semibold tracking-tight">{title}</h2>
      {sub && <p className="mt-1.5 text-sm leading-relaxed text-muted">{sub}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

function Bullets({ items, icon = "check", tone = "text-lime" }: { items: readonly string[]; icon?: IconName; tone?: string }) {
  return (
    <ul className="space-y-3">
      {items.map((x) => (
        <li key={x} className="flex gap-3 text-[15px] leading-relaxed">
          <Icon name={icon} className={`mt-1 h-4 w-4 shrink-0 ${tone}`} />
          <span>{x}</span>
        </li>
      ))}
    </ul>
  );
}

export default async function Guide() {
  const { lang: l } = await getT();
  const lang = l as Lang;
  const day = lang === "my" ? (DAY_MY[PAYOUT_DAY] ?? PAYOUT_DAY) : PAYOUT_DAY;
  const fill = (s: string) => s.replace("{d}", String(HOLD_DAYS)).replace("{day}", day);

  return (
    <div className="mx-auto max-w-4xl space-y-16">
      <header className="mx-auto max-w-3xl pt-6 text-center">
        <span className="eyebrow">{C.eyebrow[lang]}</span>
        <h1 className="mt-5 text-4xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">
          <Words text={C.pre[lang]} /> <Em>{C.em[lang]}</Em>
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-[15px] leading-relaxed text-muted">{C.sub[lang]}</p>
      </header>

      <Section title={C.stepsTitle[lang]}>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {C.steps[lang].map(([h, d], i) => (
            <li key={h} className="reveal lift card flex flex-col gap-3 p-5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-lime/10 font-mono text-sm font-medium text-lime">{i + 1}</span>
              <div className="font-semibold">{h}</div>
              <p className="text-[13px] leading-relaxed text-muted">{d}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section title={C.momentsTitle[lang]}>
        <div className="grid gap-3 md:grid-cols-3">
          {C.moments[lang].map(([icon, h, d]) => (
            <div key={h} className="reveal card p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-panel-2">
                <Icon name={icon as IconName} className="h-[18px] w-[18px] text-lime" />
              </span>
              <div className="mt-4 font-semibold">{h}</div>
              <p className="mt-1 text-[13px] leading-relaxed text-muted">{d}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 flex gap-2 rounded-2xl bg-panel-2 px-4 py-3 text-sm">
          <Icon name="pulse" className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
          {C.chatTip[lang]}
        </p>
      </Section>

      {/* the most important rule gets the dark band (look A) */}
      <section className="grain relative overflow-hidden rounded-[1.6rem] bg-night p-7 text-white sm:p-10">
        <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8FA9FF]">Hook</div>
        <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">{C.hookTitle[lang]}</h2>
        <p className="mt-2 text-sm leading-relaxed text-white/65">{C.hookSub[lang]}</p>
        <ul className="mt-6 space-y-3">
          {C.hook[lang].map((x) => (
            <li key={x} className="flex gap-3 text-[15px] leading-relaxed text-white/90">
              <Icon name="arrow" className="mt-1 h-4 w-4 shrink-0 text-[#8FA9FF]" />
              <span>{x}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-10 md:grid-cols-2">
        <Section title={C.editTitle[lang]}>
          <Bullets items={C.edit[lang]} icon="scissors" />
        </Section>
        <Section title={C.captionTitle[lang]}>
          <Bullets items={C.caption[lang]} icon="comment" />
        </Section>
      </div>

      <Section title={C.noTitle[lang]}>
        <div className="rounded-[1.4rem] border border-rose/25 bg-rose/[0.04] p-6">
          <Bullets items={C.no[lang]} icon="ban" tone="text-rose" />
        </div>
      </Section>

      <Section title={C.moneyTitle[lang]}>
        <ol className="grid gap-3 md:grid-cols-3">
          {C.money[lang].map(([h, d], i) => (
            <li key={h} className="card p-5">
              <span className="font-mono text-xs text-muted">0{i + 1}</span>
              <div className="mt-2 font-semibold">{fill(h)}</div>
              <p className="mt-1 text-[13px] leading-relaxed text-muted">{fill(d)}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section title={C.moreTitle[lang]}>
        <Bullets items={C.more[lang]} icon="trend" />
      </Section>

      <section className="card flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <div className="text-lg font-semibold">{C.ctaSub[lang]}</div>
          <Link href="/how-it-works" className="mt-1 inline-block text-sm text-lime hover:underline">
            {lang === "my" ? "ShalClip အလုပ်လုပ်ပုံ" : "How ShalClip works"} →
          </Link>
        </div>
        <Link href="/campaigns" className="btn btn-primary">
          {C.cta[lang]} →
        </Link>
      </section>
    </div>
  );
}
