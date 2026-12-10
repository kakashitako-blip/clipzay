// FAQ content for /help. Numbers come from config so the answers never drift from the real rules.
import { FEE_PCT, grossFor, HOLD_DAYS, MIN_DEPOSIT, MIN_RATE, MIN_WITHDRAW, NEW_CLIPPER_CAP, NEW_CLIPPER_CLIPS, PAYOUT_DAY } from "./config";
import type { Lang } from "./i18n";

type QA = { q: string; a: string };
export type FaqGroup = { id: string; title: string; items: QA[] };

const ks = (n: number) => `${n.toLocaleString("en-US")} Ks`;
const ksMy = (n: number) => `${n.toLocaleString("en-US")} ကျပ်`;
export const DAY_MY: Record<string, string> = {
  Monday: "တနင်္လာ",
  Tuesday: "အင်္ဂါ",
  Wednesday: "ဗုဒ္ဓဟူး",
  Thursday: "ကြာသပတေး",
  Friday: "သောကြာ",
  Saturday: "စနေ",
  Sunday: "တနင်္ဂနွေ",
};

export function faq(lang: Lang): FaqGroup[] {
  if (lang === "en") {
    return [
      {
        id: "money",
        title: "Getting paid",
        items: [
          {
            q: "Will I really get paid?",
            a: `Yes. Brands pay the full campaign budget to ShalClip before a campaign goes live, so the money already exists before you start clipping. Your earnings come out of that pool, not from the brand later.`,
          },
          {
            q: "How much do I earn?",
            a: `Each campaign shows its rate per 1,000 views (at least ${ks(MIN_RATE)}). Earnings = views ÷ 1,000 × rate, up to the campaign's max per clip. Some campaigns also need a minimum number of views before a clip starts earning.`,
          },
          {
            q: "When can I withdraw?",
            a: `Earnings are held for ${HOLD_DAYS} days (so fake views can be caught before money leaves), then they move to your available balance. You can request a withdrawal from ${ks(MIN_WITHDRAW)}. Admin sends payouts every ${PAYOUT_DAY}.`,
          },
          {
            q: "How do I receive the money?",
            a: "KBZPay, WavePay, AYA Pay, CB Pay or a bank account. Add your number once in Wallet. One payout number can only be used by one ShalClip account.",
          },
          {
            q: "Why is there a limit on my first clips?",
            a: `New clippers can earn up to ${ks(NEW_CLIPPER_CAP)} per clip until ${NEW_CLIPPER_CLIPS} of their clips have passed the hold period without problems. After that the campaign's normal max per clip applies.`,
          },
          {
            q: "My views went down and my earnings went down too. Why?",
            a: "TikTok sometimes removes views it thinks are fake. Your earnings always follow your current views, so if TikTok removes views, the extra money goes back into the campaign pool.",
          },
        ],
      },
      {
        id: "clips",
        title: "Clips & review",
        items: [
          {
            q: "How do views get counted?",
            a: "We read views straight from TikTok (official TikTok login, or the public video page) every hour. You don't type them in. If a video can't be read automatically, you can send a TikTok Analytics screenshot instead.",
          },
          {
            q: "Why was my clip rejected?",
            a: "The reason is shown next to the clip in your dashboard. Common reasons: it doesn't follow the campaign brief, it was posted before the campaign started, it was posted from someone else's account, or the views look bought.",
          },
          {
            q: "I think the rejection is wrong. What can I do?",
            a: "Press “Appeal” next to the rejected clip in your dashboard and explain why. A ShalClip admin (not the brand) checks it and either approves the clip or keeps the rejection. Each clip can be appealed once.",
          },
          {
            q: "My clip says “under review”. What does that mean?",
            a: "Something about the views looked unusual, so payouts for that clip are paused until a person checks it. We may ask you for a TikTok Studio screenshot. Most clips are cleared; nothing is taken away just because a clip was checked.",
          },
          {
            q: "What happens if someone buys views?",
            a: "The clip is rejected, its earnings are reversed back to the brand, and confirmed fake-view accounts are banned for life. It never pays off: bought views are caught before the hold period ends.",
          },
        ],
      },
      {
        id: "brands",
        title: "For streamers & brands",
        items: [
          {
            q: "What does it cost?",
            a: `You choose the budget (from ${ks(MIN_DEPOSIT)}) and the rate per 1,000 views. ShalClip adds a ${FEE_PCT}% fee on top, so a ${ks(100_000)} budget means you pay ${ks(grossFor(100_000))}, and the whole budget pays clippers. No monthly fee.`,
          },
          {
            q: "What is a UGC campaign?",
            a: `UGC (user-generated content) campaigns have no footage to cut. Creators film their own new video about your product or place (a review, an unboxing, a customer filming the food at your restaurant), post it on their own TikTok and submit the link. You approve each video, and you pay per 1,000 verified views, the same as clipping. Real customers posting about you reads as trust, not as an ad, and you don't have to post anything yourself. The same ${FEE_PCT}% fee goes on top of the budget.`,
          },
          {
            q: "Do I only pay for real views?",
            a: "Every clip's views are read from TikTok, scored for bought-view patterns, and held before payout. Suspicious clips are frozen until a human checks them; fake ones are clawed back into your pool.",
          },
          {
            q: "What happens to budget that isn't used?",
            a: "When a campaign ends (out of time or ended by you), the unused pool is refunded to you by the admin.",
          },
          {
            q: "Can I choose which clips get paid?",
            a: "Yes. You approve or reject every clip submitted to your campaign, and you can flag clips you think have fake views.",
          },
        ],
      },
    ];
  }
  return [
    {
      id: "money",
      title: "ငွေရယူခြင်း",
      items: [
        {
          q: "ပိုက်ဆံ တကယ် ရမှာလား?",
          a: "ရပါတယ်။ Campaign မစခင် brand က budget အပြည့်ကို ShalClip ဆီ အရင်ပေးထားရပါတယ်။ ဒါကြောင့် သင် ကလစ်မလုပ်ခင်ကတည်းက ငွေက ရှိပြီးသားပါ။ သင့်ရငွေကို အဲဒီ pool ထဲကနေ ပေးတာမို့ brand ဆီ နောက်မှ တောင်းစရာ မလိုပါဘူး။",
        },
        {
          q: "ဘယ်လောက် ရမလဲ?",
          a: `Campaign တိုင်းမှာ view ၁,၀၀၀ ကို ဘယ်လောက်ပေးလဲ ပြထားပါတယ် (အနည်းဆုံး ${ksMy(MIN_RATE)})။ ရငွေ = view ÷ ၁,၀၀၀ × rate ဖြစ်ပြီး ကလစ်တစ်ခုအတွက် အများဆုံး (max per clip) အထိ ရပါတယ်။ တချို့ campaign တွေမှာ view အနည်းဆုံး ရောက်မှ စရတာ ရှိပါတယ်။`,
        },
        {
          q: "ဘယ်တော့ ငွေထုတ်လို့ ရမလဲ?",
          a: `ရငွေကို ${HOLD_DAYS} ရက် ထိန်းထားပါတယ် (view အတုကို ငွေမထွက်ခင် ဖမ်းနိုင်အောင်)။ ပြီးရင် ထုတ်လို့ရတဲ့ balance ထဲ ရောက်ပါတယ်။ ${ksMy(MIN_WITHDRAW)} ကစပြီး ငွေထုတ်ဖို့ တောင်းလို့ ရပါတယ်။ Admin က ${DAY_MY[PAYOUT_DAY] ?? PAYOUT_DAY}နေ့တိုင်း လွှဲပေးပါတယ်။`,
        },
        {
          q: "ငွေကို ဘယ်လို လက်ခံရမလဲ?",
          a: "KBZPay၊ WavePay၊ AYA Pay၊ CB Pay ဒါမှမဟုတ် ဘဏ်အကောင့်။ Wallet မှာ နံပါတ် တစ်ခါထည့်ရုံပါပဲ။ ငွေလက်ခံနံပါတ် တစ်ခုကို ShalClip အကောင့် တစ်ခုတည်းကပဲ သုံးလို့ ရပါတယ်။",
        },
        {
          q: "ပထမဆုံး ကလစ်တွေမှာ ဘာလို့ ကန့်သတ်ချက် ရှိတာလဲ?",
          a: `Clipper အသစ်တွေက ကလစ် ${NEW_CLIPPER_CLIPS} ခု ပြဿနာမရှိဘဲ ထိန်းထားချိန် ကျော်သွားတဲ့အထိ ကလစ်တစ်ခုကို အများဆုံး ${ksMy(NEW_CLIPPER_CAP)} ရပါတယ်။ ပြီးရင် campaign ရဲ့ ပုံမှန် max per clip အတိုင်း ရပါတယ်။`,
        },
        {
          q: "View ကျသွားတော့ ရငွေလည်း ကျသွားတယ်၊ ဘာလို့လဲ?",
          a: "TikTok က view အတုလို့ ထင်တာတွေကို တခါတလေ ဖယ်ထုတ်ပါတယ်။ ရငွေက လက်ရှိ view အတိုင်း အမြဲလိုက်ပြောင်းတာမို့ TikTok က view ဖယ်လိုက်ရင် ပိုနေတဲ့ ငွေက campaign pool ထဲ ပြန်သွားပါတယ်။",
        },
      ],
    },
    {
      id: "clips",
      title: "ကလစ်နဲ့ စစ်ဆေးခြင်း",
      items: [
        {
          q: "View ကို ဘယ်လို ရေတွက်လဲ?",
          a: "TikTok (official TikTok login ဒါမှမဟုတ် public video page) ကနေ တစ်နာရီတစ်ခါ တိုက်ရိုက် ဖတ်ပါတယ်။ သင်ကိုယ်တိုင် ရိုက်ထည့်စရာ မလိုပါဘူး။ အလိုအလျောက် ဖတ်မရရင် TikTok Analytics screenshot ပို့လို့ ရပါတယ်။",
        },
        {
          q: "ကလစ်က ဘာလို့ ပယ်ချခံရတာလဲ?",
          a: "Dashboard မှာ ကလစ်ဘေးမှာ အကြောင်းပြချက် ပြထားပါတယ်။ အဖြစ်များတာ: campaign brief နဲ့ မကိုက်တာ၊ campaign မစခင် တင်ထားတာ၊ ကိုယ်ပိုင်မဟုတ်တဲ့ အကောင့်ကနေ တင်တာ၊ view ဝယ်ထားသလို ဖြစ်နေတာ။",
        },
        {
          q: "ပယ်ချတာ မှားတယ်လို့ ထင်ရင် ဘာလုပ်ရမလဲ?",
          a: "Dashboard မှာ ပယ်ချခံရတဲ့ ကလစ်ဘေးက “Appeal” ကို နှိပ်ပြီး အကြောင်းပြချက် ရေးပါ။ ShalClip admin (brand မဟုတ်ပါ) က စစ်ပြီး ကလစ်ကို အတည်ပြုပေးမလား၊ ပယ်ချတဲ့အတိုင်း ထားမလား ဆုံးဖြတ်ပါတယ်။ ကလစ်တစ်ခုကို တစ်ကြိမ်ပဲ appeal လုပ်လို့ ရပါတယ်။",
        },
        {
          q: "ကလစ်မှာ “စစ်ဆေးနေဆဲ” လို့ ပြနေတယ်၊ ဘာကို ဆိုလိုတာလဲ?",
          a: "View မှာ ထူးခြားတာ တစ်ခုခု တွေ့လို့ လူကိုယ်တိုင် စစ်ပြီးတဲ့အထိ အဲဒီကလစ်ရဲ့ ငွေပေးချေမှုကို ခဏ ရပ်ထားတာပါ။ TikTok Studio screenshot တောင်းနိုင်ပါတယ်။ ကလစ်အများစုက စစ်ပြီး ပြန်ဖွင့်ပေးပါတယ်၊ စစ်ခံရရုံနဲ့ ဘာမှ မနုတ်ပါဘူး။",
        },
        {
          q: "View ဝယ်ရင် ဘာဖြစ်မလဲ?",
          a: "ကလစ်ကို ပယ်ချပြီး ရငွေကို brand ဆီ ပြန်ပေးပါတယ်။ View အတုလို့ သေချာတဲ့ အကောင့်ကို တစ်သက်လုံး ban ပါတယ်။ ဝယ်ထားတဲ့ view တွေကို ထိန်းထားချိန် မပြီးခင် ဖမ်းမိလို့ ဘယ်တော့မှ အမြတ်မရပါဘူး။",
        },
      ],
    },
    {
      id: "brands",
      title: "Streamer နဲ့ Brand များအတွက်",
      items: [
        {
          q: "ဘယ်လောက် ကုန်မလဲ?",
          a: `Budget (${ksMy(MIN_DEPOSIT)} ကစ) နဲ့ view ၁,၀၀၀ ကို ပေးမယ့် rate ကို ကိုယ်တိုင် ရွေးပါ။ ShalClip ဝန်ဆောင်ခ ${FEE_PCT}% ကို budget အပေါ် ထပ်ပေါင်းပါတယ်။ Budget ${ksMy(100_000)} ဆိုရင် ${ksMy(grossFor(100_000))} လွှဲရပြီး budget အပြည့် clipper တွေကို ပေးပါတယ်။ လစဉ်ကြေး မရှိပါဘူး။`,
        },
        {
          q: "UGC campaign ဆိုတာ ဘာလဲ?",
          a: `UGC (user-generated content) campaign မှာ ဖြတ်စရာ footage မရှိပါဘူး။ Creator တွေက သင့်ပစ္စည်း ဒါမှမဟုတ် ဆိုင်အကြောင်း ဗီဒီယိုအသစ်ကို ကိုယ်တိုင် ရိုက်ပြီး (review၊ unboxing၊ စားသောက်ဆိုင်မှာ အစားအစာကို ရိုက်တာ) ကိုယ့် TikTok မှာ တင်ပြီး link ပို့ပါတယ်။ ဗီဒီယိုတစ်ပုဒ်ချင်းကို သင် approve လုပ်ပြီး clipping လိုပဲ view ၁,၀၀၀ အလိုက် ပေးရပါတယ်။ Customer အစစ်တွေ ကိုယ်တိုင် တင်တာမို့ ကြော်ငြာလို မဖြစ်ဘဲ ယုံကြည်မှု ပိုရပြီး သင်ကိုယ်တိုင် ဘာမှ တင်စရာ မလိုပါ။ ဝန်ဆောင်ခ ${FEE_PCT}% ကိုလည်း budget အပေါ် ထပ်ပေါင်းပါတယ်။`,
        },
        {
          q: "View အစစ်အတွက်ပဲ ပေးရမှာလား?",
          a: "ကလစ်တိုင်းရဲ့ view ကို TikTok ကနေ ဖတ်ပြီး view ဝယ်ထားတဲ့ ပုံစံတွေကို စစ်ပါတယ်၊ ငွေမပေးခင် ထိန်းထားပါတယ်။ သံသယရှိတဲ့ ကလစ်ကို လူကိုယ်တိုင် စစ်တဲ့အထိ ရပ်ထားပြီး အတုဆိုရင် ငွေကို သင့် pool ထဲ ပြန်ထည့်ပေးပါတယ်။",
        },
        {
          q: "မသုံးဖြစ်တဲ့ budget က ဘာဖြစ်မလဲ?",
          a: "Campaign ပြီးသွားရင် (အချိန်ကုန်လို့ ဒါမှမဟုတ် သင်ကိုယ်တိုင် ရပ်လို့) ကျန်တဲ့ pool ကို admin က သင့်ဆီ ပြန်အမ်းပေးပါတယ်။",
        },
        {
          q: "ဘယ်ကလစ်ကို ပေးမလဲ ကိုယ်တိုင် ရွေးလို့ ရလား?",
          a: "ရပါတယ်။ သင့် campaign ကို တင်လာတဲ့ ကလစ်တိုင်းကို အတည်ပြု / ပယ်ချ လုပ်ရပြီး view အတုလို့ ထင်တဲ့ ကလစ်ကို flag လုပ်လို့ ရပါတယ်။",
        },
      ],
    },
  ];
}
