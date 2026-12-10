// "What is UGC?" explainer (2026-12-10). Most Myanmar brands and creators have not heard the term, so this page
// explains it plainly: what it is, how it differs from influencer posts, how it works on ShalClip, what to film,
// and why the price is per video. Linked from the new-campaign form, UGC campaign pages and the FAQ.
import type { Metadata } from "next";
import Link from "next/link";
import { mmk, UGC_MAX_REVISIONS, UGC_MIN_PRICE } from "@/lib/config";
import { getLang, getT } from "@/lib/i18n";
import { InViewVideo } from "../components/inview-video";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLang()) === "en" ? "What is UGC? — ShalClip" : "UGC ဆိုတာ ဘာလဲ — ShalClip" };
}

const copy = (min: string) => ({
  en: {
    eyebrow: "UGC campaigns",
    title: "What is UGC?",
    lead: "UGC means user-generated content: a short video made by an everyday person who uses the product, not by an ad agency. The brand buys the video and posts it on its own page or runs it as an ad.",
    vsTitle: "UGC is not an influencer post",
    infl: { h: "Influencer post", pts: ["Posts on their own account", "The brand pays for their followers and reach", "Big following needed"] },
    ugc: { h: "UGC video", pts: ["Sends the video file to the brand", "The brand posts it on its own page or runs it as an ad", "No followers needed: only the video matters"] },
    whyTitle: "Why brands use it",
    why: [
      ["Looks real", "It looks like a customer talking, not a polished ad, so people trust it and watch longer."],
      ["Costs less", "No film crew or studio. A good phone video from a real user is enough."],
      ["Many versions", "Get several creators' takes on one product, then run the ones that work best as ads."],
    ],
    howTitle: "How it works on ShalClip",
    how: [
      ["The brand sets a brief and a price", `What to film and a fixed price per approved video, from ${min}.`],
      ["Creators film and upload the file", "Vertical MP4 or MOV, up to 90 MB. They don't post it anywhere."],
      ["The brand reviews each video", `Approve it, ask for changes (up to ${UGC_MAX_REVISIONS} times) or reject it with a reason.`],
      ["Approved = paid", "The creator is paid the set price, and the brand downloads the video and may use it on its pages and in ads."],
    ],
    typesTitle: "5 kinds of UGC video",
    typesSub: "One product can get all five. The samples below are AI-made to show the idea; real ones come from creators.",
    sample: "Sample · AI",
    sound: "Sound on or off",
    types: [
      ["Product only", "Close shots of the product being used, with music or text. No face needed."],
      ["Unboxing", "Opening the package and a first look."],
      ["Voiceover", "Product shots with the creator talking over them: a story, a tip, how to use it."],
      ["Review or how-to", "Talking to the camera: why they like it and how to use it."],
      ["Problem → solution", "Open with a problem people have, then show how the product fixes it."],
    ],
    tipsTitle: "Tips for creators",
    tips: [
      "A phone is enough. Film by a window for soft, natural light.",
      "Clear sound matters more than a sharp picture. A cheap clip-on mic helps a lot.",
      "Hook in the first 2 seconds: the problem, the result, or the product in hand.",
      "Keep your face, the product and any text near the middle, so the video still works when ads crop it to 4:5.",
      "Casual is fine. Brands want it to look like a real customer, not a TV ad.",
      "Film only your own work, with free-to-use music, and only people who agreed to be in it.",
    ],
    priceTitle: "Why the price is per video",
    price: [
      "The brand is buying the video and the right to post it and run it as an ad. That is real production work, so it is paid like work, not per view.",
      `On ShalClip the price starts at ${min}. Most brands pay 50,000–150,000 Ks. Abroad, new UGC creators usually start around $150 a video, and more for ad use.`,
      "A fair price brings better creators and better videos.",
    ],
    rulesTitle: "The one rule",
    rules: "A video that was not approved and paid for stays the creator's. Using it anyway (including copies or screen recordings) breaks our terms and copyright: the brand's account is closed and ShalClip and the creator may take legal action.",
    terms: "Read the terms →",
    brandCta: "Start a UGC campaign",
    creatorCta: "Find UGC campaigns",
  },
  my: {
    eyebrow: "UGC campaign များ",
    title: "UGC ဆိုတာ ဘာလဲ",
    lead: "UGC (user-generated content) ဆိုတာ ကြော်ငြာကုမ္ပဏီ မဟုတ်ဘဲ ပစ္စည်းကို တကယ်သုံးတဲ့ သာမန်လူတစ်ယောက် ရိုက်တဲ့ ဗီဒီယိုတိုပါ။ Brand က ဗီဒီယိုကို ဝယ်ပြီး ကိုယ့် page မှာ တင်တာ၊ ကြော်ငြာ run တာ လုပ်ပါတယ်။",
    vsTitle: "UGC က influencer post မဟုတ်ပါ",
    infl: { h: "Influencer post", pts: ["ကိုယ့် account မှာ တင်တယ်", "Brand က သူ့ follower နဲ့ reach အတွက် ပေးတယ်", "Follower များများ လိုတယ်"] },
    ugc: { h: "UGC ဗီဒီယို", pts: ["ဗီဒီယို file ကို brand ဆီ ပို့တယ်", "Brand က ကိုယ့် page မှာ တင်တာ၊ ကြော်ငြာ run တာ လုပ်တယ်", "Follower မလို၊ ဗီဒီယို ကောင်းဖို့ပဲ အရေးကြီးတယ်"] },
    whyTitle: "Brand တွေ ဘာလို့ သုံးလဲ",
    why: [
      ["အစစ်လို ဖြစ်တယ်", "ကြော်ငြာ ပြောင်ပြောင် မဟုတ်ဘဲ customer တစ်ယောက် ပြောနေသလို ဖြစ်လို့ လူတွေ ယုံပြီး ကြာကြာ ကြည့်ကြတယ်။"],
      ["စရိတ် သက်သာတယ်", "ရိုက်ကူးရေးအဖွဲ့၊ studio မလိုပါ။ တကယ်သုံးသူ ရိုက်တဲ့ ဖုန်းဗီဒီယို ကောင်းကောင်း တစ်ပုဒ်ဆို လုံလောက်တယ်။"],
      ["Version အများကြီး", "ပစ္စည်းတစ်ခုကို creator အများကြီးက ရိုက်ပေးမယ်၊ အကောင်းဆုံးတွေကို ကြော်ငြာ run နိုင်တယ်။"],
    ],
    howTitle: "ShalClip မှာ ဘယ်လို အလုပ်လုပ်လဲ",
    how: [
      ["Brand က brief နဲ့ ဈေး သတ်မှတ်တယ်", `ဘာရိုက်ရမလဲ နဲ့ approve ဖြစ်တဲ့ ဗီဒီယိုတစ်ပုဒ် ဈေး (${min} ကစ)။`],
      ["Creator က ရိုက်ပြီး file တင်တယ်", "ဒေါင်လိုက် MP4 / MOV၊ ၉၀ MB အထိ။ ဘယ်မှာမှ post မတင်ရပါ။"],
      ["Brand က တစ်ပုဒ်ချင်း စစ်တယ်", `Approve လုပ်မယ်၊ ပြင်ခိုင်းမယ် (${UGC_MAX_REVISIONS} ကြိမ်အထိ)၊ ဒါမှမဟုတ် အကြောင်းပြချက်နဲ့ ပယ်ချမယ်။`],
      ["Approve = ငွေရ", "Creator က သတ်မှတ်ဈေး ရပြီး brand က ဗီဒီယိုကို ဒေါင်းပြီး ကိုယ့် page နဲ့ ကြော်ငြာမှာ သုံးနိုင်ပါတယ်။"],
    ],
    typesTitle: "UGC ဗီဒီယို အမျိုးအစား ၅ မျိုး",
    typesSub: "ပစ္စည်းတစ်ခုကို ငါးမျိုးလုံး ရိုက်လို့ရတယ်။ အောက်က နမူနာတွေကို AI နဲ့ လုပ်ထားတာပါ၊ တကယ့်ဗီဒီယိုတွေကို creator တွေက ရိုက်ပါတယ်။",
    sample: "နမူနာ · AI",
    sound: "အသံ ဖွင့်/ပိတ်",
    types: [
      ["ပစ္စည်းသက်သက်", "ပစ္စည်းသုံးနေတာကို အနီးကပ် ရိုက်ပြီး သီချင်း ဒါမှမဟုတ် စာ ထည့်။ မျက်နှာ မပါလည်းရ။"],
      ["Unboxing", "ပါဆယ် ဖွင့်ပြီး ပထမဆုံး ကြည့်ပြတာ။"],
      ["Voiceover", "ပစ္စည်း shot တွေပေါ်မှာ creator က အသံနဲ့ ပြော — ဇာတ်လမ်း၊ tip၊ သုံးနည်း။"],
      ["Review / သုံးနည်း", "ကင်မရာကို ကြည့်ပြောတာ — ဘာလို့ ကြိုက်လဲ၊ ဘယ်လို သုံးလဲ။"],
      ["ပြဿနာ → အဖြေ", "လူတွေ ကြုံနေတဲ့ ပြဿနာနဲ့ စပြီး ပစ္စည်းက ဘယ်လို ဖြေရှင်းပေးလဲ ပြ။"],
    ],
    tipsTitle: "Creator တွေအတွက် tip များ",
    tips: [
      "ဖုန်းတစ်လုံးနဲ့ လုံလောက်ပါတယ်။ ပြတင်းပေါက်နား ရိုက်ရင် အလင်း ကောင်းတယ်။",
      "ပုံ ပြတ်သားတာထက် အသံ ကြည်တာ ပိုအရေးကြီးတယ်။ ဈေးပေါတဲ့ clip-on mic တစ်ခုက အများကြီး ကူညီတယ်။",
      "ပထမ ၂ စက္ကန့်မှာ hook ထည့်ပါ — ပြဿနာ၊ ရလဒ်၊ ဒါမှမဟုတ် ပစ္စည်းကို လက်ထဲမှာ ပြ။",
      "မျက်နှာ၊ ပစ္စည်း၊ စာတွေကို အလယ်နားမှာ ထားပါ၊ ကြော်ငြာက 4:5 ဖြတ်ရင်လည်း အဆင်ပြေအောင်ပါ။",
      "ပေါ့ပေါ့ပါးပါး ရိုက်လို့ရတယ်။ Brand တွေက TV ကြော်ငြာလို မဟုတ်ဘဲ customer အစစ်လို ဖြစ်စေချင်တာပါ။",
      "ကိုယ်တိုင် ရိုက်တာပဲ တင်ပါ၊ အခမဲ့သုံးခွင့်ရှိတဲ့ သီချင်းနဲ့၊ ပါဝင်သူအားလုံး သဘောတူမှပါ။",
    ],
    priceTitle: "ဘာလို့ ဗီဒီယိုတစ်ပုဒ် ဈေးနဲ့ ပေးလဲ",
    price: [
      "Brand က ဗီဒီယိုနဲ့ အဲဒါကို တင်ခွင့်၊ ကြော်ငြာ run ခွင့်ကို ဝယ်တာပါ။ တကယ့် ရိုက်ကူးရေး အလုပ်မို့ view နဲ့ မဟုတ်ဘဲ အလုပ်လိုပဲ ပေးပါတယ်။",
      `ShalClip မှာ ${min} ကစပါတယ်။ Brand အများစု ၅၀,၀၀၀–၁၅၀,၀၀၀ ကျပ် ပေးကြပါတယ်။ နိုင်ငံခြားမှာ UGC creator အသစ်တွေတောင် တစ်ပုဒ် $150 လောက်ကစ ယူကြပြီး ကြော်ငြာအတွက်ဆို ပိုယူကြပါတယ်။`,
      "ဈေးကောင်းရင် creator ကောင်းကောင်း၊ ဗီဒီယို ကောင်းကောင်း ရပါတယ်။",
    ],
    rulesTitle: "စည်းကမ်း တစ်ခု",
    rules: "Approve လုပ်ပြီး ငွေမပေးရသေးတဲ့ ဗီဒီယိုက creator ပိုင်ပါ။ ဒါကို သုံးရင် (copy၊ screen record အပါအဝင်) စည်းကမ်းနဲ့ မူပိုင်ခွင့် ချိုးဖောက်တာဖြစ်လို့ brand ရဲ့ account ကို ပိတ်ပြီး ShalClip နဲ့ creator က ဥပဒေကြောင်းအရ အရေးယူနိုင်ပါတယ်။",
    terms: "စည်းကမ်းချက်များ ဖတ်မယ် →",
    brandCta: "UGC campaign ဖွင့်မယ်",
    creatorCta: "UGC campaign ရှာမယ်",
  },
});

const Num = ({ n }: { n: number }) => (
  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-panel-2 font-mono text-sm font-semibold text-fg">{n}</span>
);

export default async function UgcExplainer() {
  const { t, lang } = await getT();
  const c = copy(mmk(UGC_MIN_PRICE, t("ks")))[lang];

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
          <Link href="/campaigns" className="btn btn-ghost">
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
            <h2 className="text-xl font-semibold tracking-tight">{c.priceTitle}</h2>
            <div className="mt-4 space-y-3 text-sm leading-relaxed text-muted">
              {c.price.map((p) => (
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
