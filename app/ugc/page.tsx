// "What is UGC?" explainer (2026-12-10). Most Myanmar brands and creators have not heard the term, so this page
// explains it plainly. Model (changed 2026-12-10): the creator films a NEW video about the product or place, posts it
// on their own TikTok and submits the link; the brand approves it, then it is paid per 1,000 views like a clip.
// Linked from the home page, the new-campaign form, UGC campaign pages and the FAQ.
import type { Metadata } from "next";
import Link from "next/link";
import { getLang, getT } from "@/lib/i18n";
import { InViewVideo } from "../components/inview-video";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLang()) === "en" ? "What is UGC? — ShalClip" : "UGC ဆိုတာ ဘာလဲ — ShalClip" };
}

const copy = {
  en: {
    eyebrow: "UGC campaigns",
    title: "What is UGC?",
    lead: "UGC means user-generated content: a short video made by an everyday customer, not by an ad agency. On ShalClip, customers film your product, shop or food, post it on their own TikTok, and earn for the views once you approve it.",
    vsTitle: "UGC is not an influencer post",
    infl: { h: "Influencer post", pts: ["A big name posts about you", "Paid a fixed fee up front, views or not", "Big following needed, and people know it's an ad"] },
    ugc: { h: "UGC on ShalClip", pts: ["Many real customers post about you on their own TikTok", "Paid only for verified views, after you approve the video", "No big following needed, and it reads as a real review"] },
    whyTitle: "Why brands use it",
    why: [
      ["People trust it", "It is a real customer on their own account, not your page, so it doesn't feel like an ad. People believe it and watch longer."],
      ["You don't post anything", "Creators film and post it themselves. You only approve the videos you like."],
      ["Pay for results", "You pay per 1,000 verified views, the same as clipping. No views, no cost."],
    ],
    goodTitle: "Good for",
    good: [
      ["Restaurants and cafés", "Customers film their meal and the place, and get paid by views. Cheaper and more believable than one food influencer."],
      ["Beauty and skincare", "Real people trying it on their own skin, before and after."],
      ["Shops and products", "Unboxing, a first try, how they use it every day."],
      ["Places and events", "Gyms, salons, hotels, shows: people film their visit."],
    ],
    howTitle: "How it works on ShalClip",
    how: [
      ["The brand sets a brief", "What to film, and a rate per 1,000 views with a cap per video."],
      ["Creators film and post", "On their own TikTok, their own way. Visit the place or use the product."],
      ["They send the link, the brand approves", "The brand checks each video. Only approved videos earn."],
      ["Paid per 1,000 views", "Verified views pay into the creator's ShalClip balance, same as clipping."],
    ],
    typesTitle: "5 kinds of UGC video",
    typesSub: "One product can get all five. The samples below are AI-made to show the idea; real ones come from creators.",
    sample: "Sample · AI",
    sound: "Sound on or off",
    types: [
      ["Product only", "Close shots of the product or the food, with music or text. No face needed."],
      ["Unboxing", "Opening the package and a first look."],
      ["Voiceover", "Shots of the product or place with the creator talking over them: a story, a tip, how to use it."],
      ["Review or how-to", "Talking to the camera: why they like it and how to use it."],
      ["Problem → solution", "Open with a problem people have, then show how the product fixes it."],
    ],
    tipsTitle: "Tips for creators",
    tips: [
      "A phone is enough. Film by a window for soft, natural light.",
      "Clear sound matters more than a sharp picture. A cheap clip-on mic helps a lot.",
      "Hook in the first 2 seconds: the food, the result, or the product in hand.",
      "Be honest. Say what you really think: that is why people trust it.",
      "Add the caption tags the brief asks for, and keep the post public.",
      "Film only your own work, with free-to-use music, and only people who agreed to be in it.",
    ],
    payTitle: "How the pay works",
    pay: [
      "Same as clipping: the brand sets a rate per 1,000 verified views and a most-per-video cap.",
      "Only videos the brand approves earn. Views from before you send the link don't count, so send it right after you post.",
      "A good video can keep earning while it keeps getting views, up to the cap.",
    ],
    rulesTitle: "The rules",
    rules: "Film a new video yourself for the brief, and post it on your own account. Fake views, bought views and reposted videos are not paid, and the account can be closed.",
    terms: "Read the terms →",
    brandCta: "Start a UGC campaign",
    creatorCta: "Find UGC campaigns",
  },
  my: {
    eyebrow: "UGC campaign များ",
    title: "UGC ဆိုတာ ဘာလဲ",
    lead: "UGC (user-generated content) ဆိုတာ ကြော်ငြာကုမ္ပဏီ မဟုတ်ဘဲ သာမန် customer တစ်ယောက် ရိုက်တဲ့ ဗီဒီယိုတိုပါ။ ShalClip မှာ customer တွေက သင့်ပစ္စည်း၊ ဆိုင်၊ အစားအသောက်ကို ရိုက်ပြီး ကိုယ့် TikTok မှာ တင်ကြတယ်၊ သင် approve လုပ်ရင် view အလိုက် ငွေရကြတယ်။",
    vsTitle: "UGC က influencer post မဟုတ်ပါ",
    infl: { h: "Influencer post", pts: ["နာမည်ကြီး တစ်ယောက်က တင်ပေးတယ်", "View ရရ မရရ ကြိုပြီး ပုံသေ ပေးရတယ်", "Follower များများ လိုပြီး ကြော်ငြာမှန်း လူတွေ သိတယ်"] },
    ugc: { h: "ShalClip က UGC", pts: ["တကယ့် customer အများကြီးက ကိုယ့် TikTok မှာ တင်ပေးတယ်", "Approve လုပ်ပြီးမှ အတည်ပြု view အတွက်ပဲ ပေးရတယ်", "Follower အများကြီး မလို၊ တကယ့် review လို ဖြစ်တယ်"] },
    whyTitle: "Brand တွေ ဘာလို့ သုံးလဲ",
    why: [
      ["လူတွေ ယုံတယ်", "သင့် page မဟုတ်ဘဲ customer အစစ်က ကိုယ့် account မှာ တင်တာမို့ ကြော်ငြာလို မခံစားရဘူး။ လူတွေ ယုံပြီး ကြာကြာ ကြည့်ကြတယ်။"],
      ["သင် ဘာမှ post မတင်ရ", "Creator တွေ ကိုယ်တိုင် ရိုက်ပြီး တင်ကြတယ်။ သင်က ကြိုက်တဲ့ ဗီဒီယိုကို approve လုပ်ရုံပဲ။"],
      ["ရလဒ်အတွက်ပဲ ပေး", "Clipping လိုပဲ အတည်ပြု view ၁,၀၀၀ တိုင်း ပေးရတယ်။ View မရရင် ပေးစရာ မလိုဘူး။"],
    ],
    goodTitle: "ဘယ်သူတွေနဲ့ အဆင်ပြေလဲ",
    good: [
      ["စားသောက်ဆိုင်၊ ကော်ဖီဆိုင်", "Customer တွေက စားတာ၊ ဆိုင်ကို ရိုက်ပြီး view အလိုက် ငွေရတယ်။ Food influencer တစ်ယောက်ထက် သက်သာပြီး ပိုယုံရတယ်။"],
      ["အလှကုန်၊ skincare", "လူအစစ်တွေ ကိုယ့်အသားအရေမှာ စမ်းသုံးပြီး မတိုင်ခင်/နောက် ပြတယ်။"],
      ["Shop နဲ့ ပစ္စည်း", "Unboxing၊ ပထမဆုံး စမ်းတာ၊ နေ့တိုင်း ဘယ်လို သုံးလဲ။"],
      ["နေရာ နဲ့ event", "Gym၊ salon၊ ဟိုတယ်၊ ပွဲ — လာတဲ့သူတွေက ရိုက်တင်တယ်။"],
    ],
    howTitle: "ShalClip မှာ ဘယ်လို အလုပ်လုပ်လဲ",
    how: [
      ["Brand က brief ချတယ်", "ဘာရိုက်ရမလဲ၊ view ၁,၀၀၀ ဈေး နဲ့ ဗီဒီယိုတစ်ပုဒ် အများဆုံး ရနိုင်ငွေ။"],
      ["Creator က ရိုက်ပြီး တင်တယ်", "ကိုယ့် TikTok မှာ ကိုယ့်ပုံစံနဲ့။ ဆိုင်ကို သွား ဒါမှမဟုတ် ပစ္စည်းကို သုံးပြီး ရိုက်။"],
      ["Link ပို့၊ brand က approve", "Brand က ဗီဒီယိုတစ်ပုဒ်ချင်း စစ်တယ်။ Approve ဖြစ်တာပဲ ငွေရတယ်။"],
      ["View ၁,၀၀၀ တိုင်း ငွေရ", "အတည်ပြု view တွေအတွက် creator ရဲ့ ShalClip account ထဲ ဝင်တယ်၊ clipping နဲ့ အတူတူ။"],
    ],
    typesTitle: "UGC ဗီဒီယို အမျိုးအစား ၅ မျိုး",
    typesSub: "ပစ္စည်းတစ်ခုကို ငါးမျိုးလုံး ရိုက်လို့ရတယ်။ အောက်က နမူနာတွေကို AI နဲ့ လုပ်ထားတာပါ၊ တကယ့်ဗီဒီယိုတွေကို creator တွေက ရိုက်ပါတယ်။",
    sample: "နမူနာ · AI",
    sound: "အသံ ဖွင့်/ပိတ်",
    types: [
      ["ပစ္စည်းသက်သက်", "ပစ္စည်း ဒါမှမဟုတ် အစားအသောက်ကို အနီးကပ် ရိုက်ပြီး သီချင်း ဒါမှမဟုတ် စာ ထည့်။ မျက်နှာ မပါလည်းရ။"],
      ["Unboxing", "ပါဆယ် ဖွင့်ပြီး ပထမဆုံး ကြည့်ပြတာ။"],
      ["Voiceover", "ပစ္စည်း ဒါမှမဟုတ် နေရာ shot တွေပေါ်မှာ creator က အသံနဲ့ ပြော — ဇာတ်လမ်း၊ tip၊ သုံးနည်း။"],
      ["Review / သုံးနည်း", "ကင်မရာကို ကြည့်ပြောတာ — ဘာလို့ ကြိုက်လဲ၊ ဘယ်လို သုံးလဲ။"],
      ["ပြဿနာ → အဖြေ", "လူတွေ ကြုံနေတဲ့ ပြဿနာနဲ့ စပြီး ပစ္စည်းက ဘယ်လို ဖြေရှင်းပေးလဲ ပြ။"],
    ],
    tipsTitle: "Creator တွေအတွက် tip များ",
    tips: [
      "ဖုန်းတစ်လုံးနဲ့ လုံလောက်ပါတယ်။ ပြတင်းပေါက်နား ရိုက်ရင် အလင်း ကောင်းတယ်။",
      "ပုံ ပြတ်သားတာထက် အသံ ကြည်တာ ပိုအရေးကြီးတယ်။ ဈေးပေါတဲ့ clip-on mic တစ်ခုက အများကြီး ကူညီတယ်။",
      "ပထမ ၂ စက္ကန့်မှာ hook ထည့်ပါ — အစားအသောက်၊ ရလဒ်၊ ဒါမှမဟုတ် ပစ္စည်းကို လက်ထဲမှာ ပြ။",
      "ရိုးရိုးသားသား ပြောပါ။ တကယ် ထင်တာကို ပြောလို့ လူတွေ ယုံကြတာပါ။",
      "Brief က တောင်းတဲ့ caption tag တွေ ထည့်ပြီး post ကို public ထားပါ။",
      "ကိုယ်တိုင် ရိုက်တာပဲ တင်ပါ၊ အခမဲ့သုံးခွင့်ရှိတဲ့ သီချင်းနဲ့၊ ပါဝင်သူအားလုံး သဘောတူမှပါ။",
    ],
    payTitle: "ငွေ ဘယ်လို ရလဲ",
    pay: [
      "Clipping နဲ့ အတူတူပါ — brand က အတည်ပြု view ၁,၀၀၀ ဈေး နဲ့ ဗီဒီယိုတစ်ပုဒ် အများဆုံး ရနိုင်ငွေ သတ်မှတ်တယ်။",
      "Brand approve လုပ်တဲ့ ဗီဒီယိုပဲ ငွေရတယ်။ Link မပို့ခင်က view တွေ မတွက်လို့ တင်ပြီးတာနဲ့ ချက်ချင်း ပို့ပါ။",
      "ဗီဒီယို ကောင်းရင် view တက်နေသရွေ့ အများဆုံး ရနိုင်ငွေ အထိ ဆက်ရနေမယ်။",
    ],
    rulesTitle: "စည်းကမ်းများ",
    rules: "Brief အတွက် ဗီဒီယိုအသစ်ကို ကိုယ်တိုင် ရိုက်ပြီး ကိုယ့် account မှာ တင်ပါ။ View အတု၊ ဝယ်ထားတဲ့ view၊ သူများ ဗီဒီယို ပြန်တင်တာတွေကို ငွေမပေးဘဲ account ပိတ်နိုင်ပါတယ်။",
    terms: "စည်းကမ်းချက်များ ဖတ်မယ် →",
    brandCta: "UGC campaign ဖွင့်မယ်",
    creatorCta: "UGC campaign ရှာမယ်",
  },
};

const Num = ({ n }: { n: number }) => (
  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-panel-2 font-mono text-sm font-semibold text-fg">{n}</span>
);

export default async function UgcExplainer() {
  const { lang } = await getT();
  const c = copy[lang];

  return (
    <div className="mx-auto max-w-5xl space-y-14">
      <header className="max-w-3xl">
        <span className="eyebrow">{c.eyebrow}</span>
        <h1 className="mt-3 text-[30px] font-semibold tracking-tight sm:text-5xl">{c.title}</h1>
        <p className="mt-4 text-[15px] leading-relaxed text-muted">{c.lead}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/brand/new" className="btn btn-primary">
            {c.brandCta}
          </Link>
          <Link href="/campaigns?k=ugc" className="btn btn-ghost">
            {c.creatorCta}
          </Link>
        </div>
      </header>

      <section>
        <h2 className="mb-4 text-2xl font-semibold tracking-tight">{c.vsTitle}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {[c.infl, c.ugc].map((b, i) => (
            <div key={b.h} className={`card p-6 ${i === 1 ? "border-lime/40" : ""}`}>
              <div className={`font-semibold ${i === 1 ? "text-lime" : ""}`}>{b.h}</div>
              <ul className="mt-3 space-y-2 text-sm text-muted">
                {b.pts.map((p) => (
                  <li key={p} className="flex gap-2">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-current opacity-60" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-2xl font-semibold tracking-tight">{c.whyTitle}</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {c.why.map(([h, p]) => (
            <div key={h} className="card p-6">
              <div className="font-semibold">{h}</div>
              <p className="mt-2 text-sm leading-relaxed text-muted">{p}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-2xl font-semibold tracking-tight">{c.goodTitle}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {c.good.map(([h, p]) => (
            <div key={h} className="card p-6">
              <div className="font-semibold">{h}</div>
              <p className="mt-2 text-sm leading-relaxed text-muted">{p}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-2xl font-semibold tracking-tight">{c.howTitle}</h2>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {c.how.map(([h, p], i) => (
            <li key={h} className="card p-6">
              <Num n={i + 1} />
              <div className="mt-4 font-semibold">{h}</div>
              <p className="mt-2 text-sm leading-relaxed text-muted">{p}</p>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h2 className="text-2xl font-semibold tracking-tight">{c.typesTitle}</h2>
        <p className="mb-4 mt-1 text-sm text-muted">{c.typesSub}</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {c.types.map(([h, p], i) => (
            <div key={h} className="card overflow-hidden">
              {/* AI-made sample clips (OpenArt Veo 3.1, 2026-12-10); everyone in them is fictional, no real brands */}
              <div className="relative">
                <InViewVideo src={`/ugc-samples/${i + 1}.mp4`} poster={`/ugc-samples/${i + 1}.jpg`} label={c.sound} className="aspect-[9/16]" />
                <span className="pointer-events-none absolute left-2.5 top-2.5 rounded-full bg-black/55 px-2 py-0.5 text-[11px] text-white ring-1 ring-white/20">
                  {c.sample}
                </span>
              </div>
              <div className="p-5">
                <span className="font-mono text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>
                <div className="mt-2 font-semibold">{h}</div>
                <p className="mt-2 text-sm leading-relaxed text-muted">{p}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-6">
          <h2 className="text-xl font-semibold tracking-tight">{c.tipsTitle}</h2>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-muted">
            {c.tips.map((p) => (
              <li key={p} className="flex gap-2">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-current opacity-60" />
                {p}
              </li>
            ))}
          </ul>
        </section>
        <div className="space-y-4">
          <section className="card p-6">
            <h2 className="text-xl font-semibold tracking-tight">{c.payTitle}</h2>
            <div className="mt-4 space-y-3 text-sm leading-relaxed text-muted">
              {c.pay.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </section>
          <section className="card border-rose/30 p-6">
            <h2 className="text-xl font-semibold tracking-tight">{c.rulesTitle}</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">{c.rules}</p>
            <Link href="/terms" className="mt-3 inline-block text-sm text-lime hover:underline">
              {c.terms}
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}
