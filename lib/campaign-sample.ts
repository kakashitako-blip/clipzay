import type { Campaign } from "./db";
import { SAMPLE_LEADERS } from "./leaderboard-sample";

/**
 * Launch-preview campaigns, shown ONLY while no real campaign is live. Labelled "Example" unless DEMO_MODE
 * (internal pre-launch preview). Fictional brands and creators; rates follow the launch plan (≤ 1,000 Ks per 1K views).
 * Their detail pages render, but clip submission is disabled.
 */
const ago = (days: number) => new Date(Date.now() - days * 864e5).toISOString().slice(0, 19).replace("T", " ");
const ahead = (days: number) => ago(-days);

type Row = {
  brand: string;
  title: string;
  platforms: string;
  rate: number;
  pool: number;
  pct: number; // % of pool already paid out
  max: number;
  ends: number | null; // days from now, null = open-ended
  minViews: number;
  description: string;
  rules: string[];
};

const ROWS: Row[] = [
  {
    brand: "Golden Lotus Tea",
    title: "Tea-shop moments challenge",
    platforms: "tiktok",
    rate: 800,
    pool: 1_800_000,
    pct: 22,
    max: 150_000,
    ends: 12,
    minViews: 5_000,
    description:
      "လက်ဖက်ရည်ဆိုင်မှာ သူငယ်ချင်းတွေနဲ့ ထိုင်ရင်း ဖြစ်တဲ့ ရယ်စရာ၊ နွေးထွေးစရာ moment တွေကို ကလစ်လုပ်ပေးပါ။\n\nကျွန်တော်တို့ရဲ့ ကြော်ငြာ footage ထဲက အကောင်းဆုံး အပိုင်းတွေကို ဖြတ်ပြီး ကိုယ့်စတိုင်နဲ့ caption၊ သီချင်း ထည့်လို့ရပါတယ်။ Golden Lotus ခွက်ကို frame ထဲမှာ အနည်းဆုံး ၂ စက္ကန့် မြင်ရရင် ရပါပြီ။",
    rules: [
      "ကလစ် ၁၅–၆၀ စက္ကန့်",
      "Caption မှာ #GoldenLotusTea ထည့်ပါ",
      "ဆိုင်/brand အခြားတစ်ခုရဲ့ logo မပါရ",
      "Repost / duet မရ — ကိုယ်တိုင် edit လုပ်ထားတာပဲ",
    ],
  },
  {
    brand: "Ko Thura Live · MLBB streamer",
    title: "Best clutch plays from this week's streams",
    platforms: "tiktok,youtube",
    rate: 1_000,
    pool: 900_000,
    pct: 41,
    max: 100_000,
    ends: 6,
    minViews: 2_000,
    description:
      "ဒီအပတ် stream တွေထဲက 1v3 clutch၊ savage၊ ရယ်စရာ voice reaction တွေကို ကလစ်လုပ်ပေးပါ။\n\nStream VOD link တွေ footage folder ထဲမှာ ရှိပါတယ်။ Hook ကို ပထမ ၂ စက္ကန့်အတွင်း ပြပါ။",
    rules: [
      "ကလစ် ၂၀–၉၀ စက္ကန့်၊ 9:16",
      "Caption မှာ @kothura.live tag လုပ်ပါ",
      "အခြား streamer ရဲ့ footage ရောမထည့်ရ",
      "ဆဲဆိုတဲ့ အပိုင်းကို beep လုပ်ပါ",
    ],
  },
  {
    brand: "Lotus 5G",
    title: "Unboxing reactions: the new 5G plan",
    platforms: "tiktok",
    rate: 600,
    pool: 2_500_000,
    pct: 12,
    max: 200_000,
    ends: 20,
    minViews: 10_000,
    description:
      "Lotus 5G plan အသစ်ရဲ့ launch event နဲ့ unboxing video တွေကနေ speed test ပြတဲ့ အပိုင်း၊ လူတွေ အံ့ဩတဲ့ reaction တွေကို ကလစ်လုပ်ပါ။\n\nဈေးနှုန်း၊ အချက်အလက်တွေကို မှန်မှန်ကန်ကန်ပဲ ပြောပါ — မှားတဲ့ claim ပါရင် reject ပါမယ်။",
    rules: ["ကလစ် ၁၅–၄၅ စက္ကန့်", "#Lotus5G ထည့်ပါ", "ဈေးနှုန်းကို footage ထဲကအတိုင်းပဲ ပြပါ", "ပြိုင်ဘက် network နာမည် မပါရ"],
  },
  {
    brand: "Inle Records",
    title: "New single — lyric edit clips",
    platforms: "tiktok,youtube",
    rate: 500,
    pool: 600_000,
    pct: 58,
    max: 60_000,
    ends: null,
    minViews: 1_000,
    description:
      "သီချင်းအသစ် 'Inya Nights' ရဲ့ chorus ကို သုံးပြီး lyric edit၊ aesthetic edit တွေ လုပ်ပေးပါ။\n\nOfficial audio ကိုပဲ သုံးပါ (TikTok sound link footage folder ထဲမှာ)။",
    rules: ["Official sound ကိုပဲ သုံးပါ", "Lyric စာသား မှန်ရမယ်", "#InyaNights ထည့်ပါ"],
  },
  {
    brand: "Shwe Ride Delivery",
    title: "Funny delivery-rider moments",
    platforms: "tiktok",
    rate: 700,
    pool: 1_200_000,
    pct: 8,
    max: 120_000,
    ends: 25,
    minViews: 3_000,
    description:
      "Rider တွေရဲ့ နေ့စဉ်ဘဝ — မိုးရွာထဲ ပို့တာ၊ customer နဲ့ ရယ်စရာ ဖြစ်တာ၊ လမ်းပိတ်တာ စတဲ့ moment တွေကို ကလစ်လုပ်ပါ။\n\nRider တွေကို လှောင်ပြောင်တာမျိုး မဖြစ်ရပါ — ချစ်စရာ၊ လေးစားစရာ ပုံစံ ဖြစ်ရမယ်။",
    rules: ["ကလစ် ၁၅–၆၀ စက္ကန့်", "Customer မျက်နှာ blur လုပ်ပါ", "#ShweRide ထည့်ပါ", "ယာဉ်စည်းကမ်း ချိုးဖောက်တာ မပြရ"],
  },
  {
    brand: "Football Talk MM · podcast",
    title: "Hot takes from episode 42",
    platforms: "youtube,tiktok",
    rate: 400,
    pool: 450_000,
    pct: 33,
    max: 40_000,
    ends: 9,
    minViews: 1_000,
    description:
      "Episode 42 ထဲက Premier League hot take တွေ၊ ငြင်းကြတဲ့ အပိုင်းတွေကို ကလစ်လုပ်ပါ။\n\nCaption မှာ မေးခွန်းတစ်ခု ထည့်ပြီး comment ခေါ်ရင် ပိုကောင်းပါတယ်။",
    rules: ["ကလစ် ၃၀–၉၀ စက္ကန့်", "Subtitle မြန်မာလို ထည့်ပါ", "Podcast logo ကို ထောင့်မှာ ထားပါ"],
  },
];

export const SAMPLE_CAMPAIGNS: Campaign[] = ROWS.map((r, i) => {
  const budget = Math.round(r.pool / 0.9);
  return {
    id: -(i + 1),
    brand_id: 0,
    brand_name: r.brand,
    title: r.title,
    description: r.description,
    rules: r.rules.join("\n"),
    source_url: "",
    content_mode: "any" as const,
    extra_sources: "",
    caption_tags: "",
    platforms: r.platforms,
    rate_per_1k: r.rate,
    max_per_clip: r.max,
    min_views: r.minViews,
    budget,
    fee: budget - r.pool,
    pool: r.pool,
    spent: Math.round((r.pool * r.pct) / 100),
    refunded: 0,
    status: "active",
    ends_at: r.ends === null ? null : ahead(r.ends),
    created_at: ago(i + 1),
  };
});

export function sampleCampaign(id: number): Campaign | undefined {
  return SAMPLE_CAMPAIGNS.find((c) => c.id === id);
}

/** Per-campaign top clippers for an example campaign: its paid-out total split across 5 sample clippers. */
export function sampleCampaignBoard(c: Campaign): { name: string; views: number; earned: number; clips: number; avatar: string | null }[] {
  const shares = [0.34, 0.24, 0.18, 0.14, 0.1];
  const start = (-c.id - 1) * 2; // rotate names so each campaign has a different board
  return shares.map((s, i) => {
    const l = SAMPLE_LEADERS[(start + i) % SAMPLE_LEADERS.length];
    const earned = Math.round((c.spent * s) / 100) * 100;
    return { name: l.display_name, avatar: l.avatar_url, earned, views: Math.round((earned / c.rate_per_1k) * 1000), clips: 3 - Math.min(2, i >> 1) };
  });
}
