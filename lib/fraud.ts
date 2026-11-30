// Fake-view risk scoring. Pure function: no DB access, easy to tune.
//
// Bought views (SMM panels) are cheap — often cents per 1,000 — while campaigns pay
// 1,000+ Ks per 1,000. So fraud is profitable unless we catch it before payout.
// Signals used (none is proof on its own; a human makes the final call):
//   1. engagement rate far below normal for the platform (view packs rarely include likes/comments)
//   2. almost no comments on a big clip
//   3. a sudden flat spike in the view curve
//   4. views landing just above the payout cap (gaming the maximum)
//   5. no engagement data at all (screenshot fallback where the clipper hid it)
//   6. tiny account (TikTok follower count) with a big clip — weak alone, adds up with others
//   8. zero comments AND zero shares on 5K+ views
//   9. likes growing without matching views (bought likes)
//  10. many likes but almost no shares/saves
//  11. big view gain with ~no follower gain (bought views don't convert)
//  12. views dropped ≥10% from the peak (set in db.setVerifiedViews; pay follows views down)
//   7. video deleted / made private after submitting (set in db.markUnavailable)

import type { Platform } from "./config";

export const RISK_THRESHOLD = Number(process.env.RISK_THRESHOLD ?? 60);

// Rough floor of (likes + comments + shares) / views for real Myanmar audiences.
// TikTok counts likes + comments + shares + saves.
const MIN_ER: Record<Platform, number> = {
  tiktok: 0.015,
  youtube: 0.01,
};

export type Snapshot = { views: number; at: string; likes?: number | null; followers?: number | null };
export type RiskInput = {
  platform: Platform;
  views: number;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  saves?: number | null;
  followers?: number | null;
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
    const er = (i.likes + (i.comments ?? 0) + (i.shares ?? 0) + (i.saves ?? 0)) / i.views;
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
    } else if (i.views >= 5_000 && i.comments === 0 && (i.shares ?? 0) === 0) {
      // Nobody talked about it or passed it on. Real-world calibration (2026-11-29): a video
      // boosted with official TikTok Promote had 9,263 views, 29 likes, 0 comments, 0 shares.
      score += 15;
      flags.push("no_comments_no_shares");
    }
  }

  // 9. likes arriving without views. Organically only ~2–10% of NEW viewers like a video, so if likes
  //    grow by 50+ and by more than 30% of the views gained over the tracked window, they were bought.
  const withLikes = i.snapshots.filter((x) => x.likes !== null && x.likes !== undefined);
  if (withLikes.length >= 2) {
    const first = withLikes[0];
    const last = withLikes[withLikes.length - 1];
    const dLikes = (last.likes as number) - (first.likes as number);
    const dViews = last.views - first.views;
    if (dLikes >= 50 && dLikes > 0.3 * Math.max(dViews, 1)) {
      score += 45;
      flags.push("likes_without_views");
    }
  }
  // 11. views went up a lot but almost nobody followed. Real hits convert some viewers into followers;
  //     bought views don't (calibration: a TikTok Promote run gave 8,760 views → 1 new follower).
  //     Only for accounts under 100K followers, where TikTok shows exact follower counts (big ones are rounded).
  const withF = i.snapshots.filter((x) => x.followers !== null && x.followers !== undefined);
  if (withF.length >= 2) {
    const f0 = withF[0], f1 = withF[withF.length - 1];
    const dViews = f1.views - f0.views;
    const dFollowers = (f1.followers as number) - (f0.followers as number);
    if ((f0.followers as number) < 100_000 && dViews >= 10_000 && dFollowers <= dViews * 0.0002) {
      score += 20;
      flags.push("no_follower_growth");
    }
  }
  // 10. lots of likes but nobody shares or saves. Real clips: shares+saves ≈ 5–20% of likes
  //     (Khaby 6%, a 2.8M-view cooking video 17%). Bought likes come alone.
  if (i.likes !== null && i.likes >= 200 && (i.shares ?? 0) + (i.saves ?? 0) < i.likes * 0.01) {
    score += 20;
    flags.push("likes_no_shares_saves");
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

  // 6. tiny account, big clip. TikTok's For You page CAN do this legitimately, so the weight is small;
  //    it matters when it stacks with low engagement (bought views / Promote on a fresh account).
  if (i.followers !== null && i.followers !== undefined && i.followers < 200 && i.views >= 5_000) {
    score += i.views >= 100_000 ? 20 : 10;
    flags.push("tiny_account_viral");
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
  very_low_engagement: {
    en: "Very low likes/comments for the views (typical of bought views or TikTok Promote)",
    my: "View နဲ့ယှဉ်ရင် like/comment အလွန်နည်း (view ဝယ်ထား / TikTok Promote လုပ်ထားရင် ဒီလိုဖြစ်)",
  },
  no_comments_no_shares: { en: "0 comments and 0 shares", my: "Comment ၀၊ share ၀" },
  no_follower_growth: { en: "Views jumped but almost no new followers", my: "View တွေ တက်ပေမယ့် follower အသစ် မရှိသလောက်" },
  views_dropped: { en: "Views dropped a lot (TikTok removed views)", my: "View အများကြီး ကျသွား (TikTok က ဖယ်ရှား)" },
  likes_without_views: { en: "Likes jumped without new views (bought likes)", my: "View မတက်ဘဲ like တွေ ရုတ်တရက်တက် (like ဝယ်ထား)" },
  likes_no_shares_saves: { en: "Many likes but almost no shares/saves", my: "Like များပေမယ့် share/save မရှိသလောက်" },
  low_engagement: { en: "Low engagement", my: "Engagement နည်း" },
  almost_no_comments: { en: "Almost no comments", my: "Comment မရှိသလောက်" },
  sudden_spike: { en: "Sudden view spike", my: "View ရုတ်တရက် တက်" },
  single_block_of_views: { en: "Most views arrived in one block", my: "View အများစု တစ်ခါတည်း ဝင်လာ" },
  tiny_account_viral: { en: "Tiny account (<200 followers) with a big clip", my: "Follower ၂၀၀ အောက် အကောင့်မှာ view များ" },
  video_unavailable: { en: "Video deleted or made private", my: "ဗီဒီယို ဖျက်ထား / private လုပ်ထား" },
  owner_unchecked: {
    en: "Channel owner couldn't be checked automatically — confirm it's the clipper's channel before approving",
    my: "Channel ပိုင်ရှင်ကို အလိုအလျောက် မစစ်နိုင်ပါ — approve မလုပ်ခင် clipper ရဲ့ channel ဟုတ်မဟုတ် ကိုယ်တိုင်စစ်ပါ",
  },
  just_over_cap: { en: "Views parked just over the payout cap", my: "View က ပေးငွေအများဆုံးအထက် နားမှာ ရပ်" },
};
