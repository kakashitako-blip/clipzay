import type { Campaign } from "./db";
import { grossFor } from "./config";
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
  mode: "any" | "specific"; // clip anything from the creator, or only the linked episode/videos
  tags: string; // required caption tags
  cover: string; // /public/campaign-samples/<cover>.webp (AI-generated, fictional people), or a full path
  category: string; // CATEGORIES[kind] in lib/config.ts
  kind?: "clip" | "ugc"; // UGC: creators film a new video and post it themselves; paid per 1,000 views like a clip
  description: string;
  rules: string[];
};

// Streamers first (gaming, IRL, travel vlog) plus podcasts: the creators ShalClip is built for.
const ROWS: Row[] = [
  {
    brand: "Ko Thura Live · MLBB streamer",
    category: "stream",
    title: "Best clutch plays from this week's streams",
    platforms: "tiktok",
    rate: 1_000,
    pool: 900_000,
    pct: 41,
    max: 100_000,
    ends: 6,
    minViews: 2_000,
    mode: "any",
    tags: "@kothura.live #KoThuraClips",
    cover: "mlbb-streamer",
    description:
      "ဒီအပတ် stream တွေထဲက 1v3 clutch၊ savage၊ ရယ်စရာ voice reaction တွေကို ကလစ်လုပ်ပေးပါ။\n\nStream VOD link တွေ footage folder ထဲမှာ ရှိပါတယ်။ Hook ကို ပထမ ၂ စက္ကန့်အတွင်း ပြပါ။",
    rules: ["ကလစ် ၂၀–၉၀ စက္ကန့်၊ 9:16", "အခြား streamer ရဲ့ footage ရောမထည့်ရ", "ဆဲဆိုတဲ့ အပိုင်းကို beep လုပ်ပါ"],
  },
  {
    brand: "Hein Gaming · PUBG Mobile streamer",
    category: "stream",
    title: "Chicken dinner & squad-wipe moments",
    platforms: "tiktok",
    rate: 900,
    pool: 1_200_000,
    pct: 27,
    max: 120_000,
    ends: 10,
    minViews: 3_000,
    mode: "any",
    tags: "@hein.gaming #HeinClips",
    cover: "pubg-streamer",
    description:
      "ညတိုင်း stream ထဲက chicken dinner ရတဲ့ အချိန်၊ squad တစ်ခုလုံး ရှင်းပစ်တဲ့ အပိုင်း၊ teammate တွေနဲ့ ဟစ်အော်ရယ်မောတဲ့ voice reaction တွေကို ကလစ်လုပ်ပေးပါ။\n\nStream အားလုံးထဲက ကြိုက်တဲ့ အပိုင်းကို ရွေးလို့ရပါတယ်။ ပထမ ၂ စက္ကန့်မှာ အကောင်းဆုံး moment ကို ပြပါ။",
    rules: ["ကလစ် ၂၀–၆၀ စက္ကန့်၊ 9:16", "Teammate တွေရဲ့ ဆဲဆိုသံကို beep လုပ်ပါ", "Cheat / hack ပုံစံ ပြတာ မပါရ"],
  },
  {
    brand: "Wander with Moe · travel vlogger",
    category: "other",
    title: "Bagan & Inle trip — best vlog moments",
    platforms: "tiktok",
    rate: 700,
    pool: 800_000,
    pct: 15,
    max: 80_000,
    ends: 18,
    minViews: 2_000,
    mode: "any",
    tags: "@wanderwithmoe #WanderMoe",
    cover: "travel-vlogger",
    description:
      "ပုဂံ နေထွက်ချိန်၊ အင်းလေးကန်ပေါ် လှေစီးတာ၊ ဒေသခံ အစားအသောက် စမ်းတာ စတဲ့ ခရီးစဉ် vlog တွေထဲက လှတဲ့၊ ရယ်စရာကောင်းတဲ့ အပိုင်းတွေကို ကလစ်လုပ်ပါ။\n\nနေရာနာမည်ကို caption ဒါမှမဟုတ် စာတန်းထဲ ထည့်ပေးရင် ပိုကောင်းပါတယ်။",
    rules: ["ကလစ် ၁၅–၆၀ စက္ကန့်", "နေရာနာမည် မှန်ရမယ်", "သီချင်းက TikTok library ထဲကပဲ သုံးပါ"],
  },
  {
    brand: "Yangon Night Live · IRL streamer",
    category: "stream",
    title: "Night-market live: funniest food moments",
    platforms: "tiktok",
    rate: 800,
    pool: 1_000_000,
    pct: 34,
    max: 100_000,
    ends: 7,
    minViews: 2_000,
    mode: "any",
    tags: "@yangonnight.live #NightLiveMM",
    cover: "irl-streamer",
    description:
      "ရန်ကုန် ညဈေးထဲ live လုပ်ရင်း အစားအသောက် စမ်းတာ၊ ဈေးသည်တွေနဲ့ စကားပြောတာ၊ viewer challenge လုပ်တာ စတဲ့ ရယ်စရာ moment တွေကို ကလစ်လုပ်ပါ။\n\nLive VOD အားလုံးကနေ ကြိုက်တာ ရွေးလို့ရပါတယ်။",
    rules: ["ကလစ် ၁၅–၆၀ စက္ကန့်", "ဈေးသည်နဲ့ လမ်းသွားလမ်းလာတွေကို လှောင်ပြောင်တာ မပါရ", "ကလေးငယ်တွေရဲ့ မျက်နှာကို blur လုပ်ပါ"],
  },
  {
    brand: "Football Talk MM · podcast",
    category: "podcast",
    title: "Hot takes from episode 42",
    platforms: "tiktok",
    rate: 400,
    pool: 450_000,
    pct: 33,
    max: 40_000,
    ends: 9,
    minViews: 1_000,
    mode: "specific",
    tags: "@footballtalk.mm",
    cover: "football-podcast",
    description:
      "Episode 42 ထဲက Premier League hot take တွေ၊ ငြင်းကြတဲ့ အပိုင်းတွေကို ကလစ်လုပ်ပါ။\n\nCaption မှာ မေးခွန်းတစ်ခု ထည့်ပြီး comment ခေါ်ရင် ပိုကောင်းပါတယ်။",
    rules: ["ကလစ် ၃၀–၉၀ စက္ကန့်", "Subtitle မြန်မာလို ထည့်ပါ", "Podcast logo ကို ထောင့်မှာ ထားပါ"],
  },
  {
    brand: "Late Night Chat MM · podcast",
    category: "podcast",
    title: "Funniest guest stories — episode 18",
    platforms: "tiktok",
    rate: 500,
    pool: 500_000,
    pct: 46,
    max: 50_000,
    ends: null,
    minViews: 1_000,
    mode: "specific",
    tags: "@latenightchat.mm",
    cover: "talk-podcast",
    description:
      "Episode 18 မှာ guest က ပြောပြတဲ့ ရယ်စရာ ဇာတ်လမ်းတွေ၊ host တွေ ရယ်မဆုံး ဖြစ်တဲ့ အပိုင်းတွေကို ကလစ်လုပ်ပါ။\n\nမြန်မာ subtitle ထည့်ပေးရင် view ပိုရပါတယ်။",
    rules: ["ကလစ် ၃၀–၉၀ စက္ကန့်", "မြန်မာ subtitle ထည့်ပါ", "Guest ရဲ့ စကားကို အဓိပ္ပာယ် မပြောင်းအောင် ဖြတ်ပါ"],
  },
  {
    // UGC examples (2026-12-10, per-view model): creators film a new video, post it on their own TikTok and submit the
    // link; the brand approves it and pays per 1,000 views. Skincare cover = a frame of the AI sample review video.
    kind: "ugc",
    brand: "Shwe Glow · skincare",
    category: "beauty",
    title: "Sunscreen review videos — film it at home",
    platforms: "tiktok",
    rate: 1_000,
    pool: 1_000_000,
    pct: 20,
    max: 80_000,
    ends: 14,
    minViews: 500,
    mode: "any",
    tags: "#ShweGlow",
    cover: "/ugc-samples/4.jpg",
    description:
      "ကျွန်မတို့ နေလောင်ကာ cream ကို ကိုယ်တိုင် သုံးပြီး ဗီဒီယိုတို ရိုက်ပေးပါ။ Review၊ သုံးနည်း ဒါမှမဟုတ် ပြဿနာ→အဖြေ ပုံစံ ကြိုက်တာ ရိုက်လို့ရပါတယ်။\n\nကိုယ့် TikTok မှာ တင်ပြီး link ကို ဒီမှာ ပို့ပါ။ ကျွန်မတို့ approve လုပ်ပြီးတာနဲ့ view ၁,၀၀၀ တိုင်း ငွေရပါမယ်။",
    rules: ["ဒေါင်လိုက် 9:16၊ ၁၅–၆၀ စက္ကန့်", "ပစ္စည်းကို ရှင်းရှင်း ပြပါ", "တကယ် ထင်တာကို ရိုးရိုးသားသား ပြောပါ", "#ShweGlow tag ထည့်ပါ"],
  },
  {
    kind: "ugc",
    brand: "Mala Moon · hotpot restaurant",
    category: "food",
    title: "Film your hotpot night — get paid by views",
    platforms: "tiktok",
    rate: 800,
    pool: 800_000,
    pct: 35,
    max: 60_000,
    ends: 21,
    minViews: 500,
    mode: "any",
    tags: "#MalaMoonHotpot",
    cover: "/campaign-samples/hotpot-restaurant.jpg", // AI-made (OpenArt Nano Banana 3), fictional people
    description:
      "ဆိုင်ကို လာစားရင်း ဟင်းအိုး ဆူနေတာ၊ ဟင်းလျာတွေ၊ ဆိုင်ထဲက ပတ်ဝန်းကျင်ကို ရိုက်ပြီး ကိုယ့် TikTok မှာ တင်ပေးပါ။ Follower အများကြီး မလိုပါ။\n\nLink ကို ဒီမှာ ပို့ပါ။ Approve ဖြစ်ရင် view ၁,၀၀၀ တိုင်း ငွေရပါမယ်။",
    rules: ["ဆိုင်မှာ ကိုယ်တိုင် စားရင်း ရိုက်ပါ", "ဆိုင်နာမည် ဒါမှမဟုတ် ဆိုင်ပုံ ပါပါစေ", "အရသာကို ရိုးရိုးသားသား ပြောပါ", "#MalaMoonHotpot tag ထည့်ပါ"],
  },
];

export const SAMPLE_CAMPAIGNS: Campaign[] = ROWS.map((r, i) => {
  const budget = grossFor(r.pool); // fee on top of the pool
  return {
    id: -(i + 1),
    brand_id: 0,
    brand_name: r.brand,
    title: r.title,
    description: r.description,
    rules: r.rules.join("\n"),
    source_url: "",
    content_mode: r.mode,
    extra_sources: "",
    caption_tags: r.tags,
    cover: !r.cover ? null : r.cover.startsWith("/") ? r.cover : `/campaign-samples/${r.cover}.webp`, // "" = no cover (brand-initial fallback)
    platforms: r.platforms,
    rate_per_1k: r.rate,
    max_per_clip: r.max,
    min_views: r.minViews,
    budget,
    fee: budget - r.pool,
    pool: r.pool,
    spent: Math.round((r.pool * r.pct) / 100),
    refunded: 0,
    house: 0,
    kind: r.kind ?? "clip",
    category: r.category,
    brand_label: null,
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
