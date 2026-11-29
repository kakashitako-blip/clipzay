// Fake-view risk scoring. Pure function: no DB access, easy to tune.
//
// Bought views (SMM panels) are cheap — often cents per 1,000 — while campaigns pay
// 1,000+ Ks per 1,000. So fraud is profitable unless we catch it before payout.
// Signals used (none is proof on its own; a human makes the final call):
//   1. engagement rate far below normal for the platform (view packs rarely include likes/comments)
//   2. almost no comments on a big clip
//   3. a sudden flat spike in the view curve
//   4. views landing just above the payout cap (gaming the maximum)
//   5. no engagement data at all (manual platforms where the clipper hid it)

import type { Platform } from "./config";

export const RISK_THRESHOLD = Number(process.env.RISK_THRESHOLD ?? 60);

// Rough floor of (likes + comments + shares) / views for real Myanmar audiences.
const MIN_ER: Record<Platform, number> = {
  tiktok: 0.015,
  youtube: 0.01,
  instagram: 0.01,
  facebook: 0.005,
};

export type Snapshot = { views: number; at: string };
export type RiskInput = {
  platform: Platform;
  views: number;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  snapshots: Snapshot[]; // oldest first
  capViews: number; // views at which the per-clip cap is reached
};

export type Risk = { score: number; flags: string[] };

function hours(a: string, b: string) {
  return (Date.parse(b.replace(" ", "T") + "Z") - Date.parse(a.replace(" ", "T") + "Z")) / 3_600_000;
}

export function scoreRisk(i: RiskInput): Risk {
  const flags: string[] = [];
  let score = 0;
  if (i.views < 2_000) return { score: 0, flags };

  // 1–2. engagement
  if (i.likes === null) {
    score += 15;
    flags.push("no_engagement_data");
  } else {
    const er = (i.likes + (i.comments ?? 0) + (i.shares ?? 0)) / i.views;
    const min = MIN_ER[i.platform];
    if (er < min / 3) {
      score += 45;
      flags.push("very_low_engagement");
    } else if (er < min) {
      score += 20;
      flags.push("low_engagement");
    }
    if (i.comments !== null && i.views >= 20_000 && i.comments / i.views < 0.0002) {
      score += 15;
      flags.push("almost_no_comments");
    }
  }

  // 3. spike: latest growth rate vs the typical earlier rate
  const s = i.snapshots;
  if (s.length >= 3) {
    const rates: number[] = [];
    for (let k = 1; k < s.length; k++) {
      const h = Math.max(hours(s[k - 1].at, s[k].at), 0.25);
      rates.push((s[k].views - s[k - 1].views) / h);
    }
    const last = rates[rates.length - 1];
    const prior = rates.slice(0, -1).sort((a, b) => a - b);
    const median = prior[Math.floor(prior.length / 2)];
    const jump = s[s.length - 1].views - s[s.length - 2].views;
    if (jump >= 20_000 && last > Math.max(median, 1) * 8) {
      score += 25;
      flags.push("sudden_spike");
    }
  }
  // one giant jump that makes up most of the total
  if (s.length >= 2) {
    let biggest = 0;
    for (let k = 1; k < s.length; k++) biggest = Math.max(biggest, s[k].views - s[k - 1].views);
    if (i.views >= 30_000 && biggest / i.views > 0.85 && s[0].views > 0) {
      score += 15;
      flags.push("single_block_of_views");
    }
  }

  // 4. parked right above the cap
  if (i.capViews > 0 && i.views >= i.capViews && i.views <= i.capViews * 1.1) {
    score += 10;
    flags.push("just_over_cap");
  }

  return { score: Math.min(100, score), flags };
}

export const FLAG_TEXT: Record<string, { en: string; my: string }> = {
  no_engagement_data: { en: "No likes/comments data", my: "Like/comment အချက်အလက် မရှိ" },
  very_low_engagement: { en: "Very low likes/comments for the views", my: "View နဲ့ယှဉ်ရင် like/comment အလွန်နည်း" },
  low_engagement: { en: "Low engagement", my: "Engagement နည်း" },
  almost_no_comments: { en: "Almost no comments", my: "Comment မရှိသလောက်" },
  sudden_spike: { en: "Sudden view spike", my: "View ရုတ်တရက် တက်" },
  single_block_of_views: { en: "Most views arrived in one block", my: "View အများစု တစ်ခါတည်း ဝင်လာ" },
  just_over_cap: { en: "Views parked just over the payout cap", my: "View က ပေးငွေအများဆုံးအထက် နားမှာ ရပ်" },
};
