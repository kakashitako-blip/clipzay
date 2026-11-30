import type { Campaign } from "./db";

/**
 * Launch-preview campaigns, shown ONLY while no real campaign is live, always under an "Example" label
 * and never clickable/joinable. Fictional brands and creators. Rates follow the launch plan (≤ 1,000 Ks per 1K views).
 */
const ago = (days: number) => new Date(Date.now() - days * 864e5).toISOString().slice(0, 19).replace("T", " ");
const ahead = (days: number) => ago(-days);

const rows: [string, string, string, number, number, number, number, number | null, number][] = [
  // brand, title, platforms, rate/1K, pool, spent%, max per clip, ends in days (null = open), min views
  ["Golden Lotus Tea", "Tea-shop moments challenge", "tiktok", 800, 1_800_000, 22, 150_000, 12, 5_000],
  ["Ko Thura Live · MLBB streamer", "Best clutch plays from this week's streams", "tiktok,youtube", 1_000, 900_000, 41, 100_000, 6, 2_000],
  ["Lotus 5G", "Unboxing reactions: the new 5G plan", "tiktok", 600, 2_500_000, 12, 200_000, 20, 10_000],
  ["Inle Records", "New single — lyric edit clips", "tiktok,youtube", 500, 600_000, 58, 60_000, null, 1_000],
  ["Shwe Ride Delivery", "Funny delivery-rider moments", "tiktok", 700, 1_200_000, 8, 120_000, 25, 3_000],
  ["Football Talk MM · podcast", "Hot takes from episode 42", "youtube,tiktok", 400, 450_000, 33, 40_000, 9, 1_000],
];

export const SAMPLE_CAMPAIGNS: Campaign[] = rows.map(([brand, title, platforms, rate, pool, pct, max, ends, minViews], i) => ({
  id: -(i + 1),
  brand_id: 0,
  brand_name: brand,
  title,
  description: "",
  rules: "",
  source_url: "",
  platforms,
  rate_per_1k: rate,
  max_per_clip: max,
  min_views: minViews,
  budget: Math.round(pool / 0.9),
  fee: Math.round(pool / 0.9) - pool,
  pool,
  spent: Math.round((pool * pct) / 100),
  refunded: 0,
  status: "active",
  ends_at: ends === null ? null : ahead(ends),
  created_at: ago(i + 1),
}));
