import type { Leader } from "./db";

/**
 * Launch-preview rows shown ONLY while the real leaderboard is empty, always under an "Example" label.
 * Fictional names, no handles. Avatars are AI-generated faces of people who do not exist (OpenArt, Nano Banana 2), never real people's photos.
 * Numbers follow the launch economics: ~1,000 Ks per 1K views, per-clip caps, new clippers capped until trusted.
 */
const rows: [string, number, number, number, boolean][] = [
  // name, clips, views, earned (Ks), trusted
  ["Thiha Edits", 14, 212_400, 186_400, true],
  ["Su Myat Clips", 11, 168_900, 154_200, true],
  ["Ko Zaw Gaming", 9, 141_300, 121_800, true],
  ["Hnin Wai", 8, 96_700, 88_500, true],
  ["Aung Moments", 6, 74_200, 63_900, true],
  ["Mandalay Cuts", 7, 61_800, 52_400, true],
  ["Phyo MLBB", 4, 38_500, 31_200, true],
  ["Nandar Shorts", 3, 22_900, 19_600, false],
  ["Yangon Highlights", 2, 14_300, 12_000, false],
  ["Min Khant", 1, 6_800, 5_400, false],
];

export const SAMPLE_LEADERS: Leader[] = rows.map(([display_name, clips, views, earned, trusted], i) => ({
  user_id: -(i + 1),
  display_name,
  username: "",
  clips,
  views,
  earned,
  handle: null,
  avatar_url: `/sample-avatars/${i + 1}.webp`,
  trusted,
}));
