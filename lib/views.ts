// Automatic view counting.
// TikTok (main platform): public video page JSON via lib/tiktok.ts — views, likes, comments,
//   shares, saves, followers, post date. If TikTok blocks/changes the page, clippers fall back
//   to a screenshot of TikTok analytics (view_reports) that the brand/admin confirms.
// YouTube Shorts: official Data API (free key, YT_API_KEY).

import { listAutoCheckableClips, markUnavailable, setVerifiedViews, type Clip } from "./db";
import { youtubeId } from "./config";
import { fetchProfile, fetchVideo, isTikTokHost } from "./tiktok";

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";

export type Reading = {
  views: number;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  saves?: number | null;
  followers?: number | null;
  postedAt?: Date;
  author?: string;
};

async function youtubeViews(url: string): Promise<Reading | null> {
  const key = process.env.YT_API_KEY;
  const id = youtubeId(url);
  if (!key || !id) return null;
  const r = await fetch(
    `https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${encodeURIComponent(id)}&key=${key}`,
    { cache: "no-store" },
  );
  if (!r.ok) return null;
  const j = (await r.json()) as {
    items?: { statistics?: { viewCount?: string; likeCount?: string; commentCount?: string } }[];
  };
  const st = j.items?.[0]?.statistics;
  const n = Number(st?.viewCount);
  if (!Number.isFinite(n)) return null;
  const num = (v?: string) => (v === undefined ? null : Number(v));
  return { views: n, likes: num(st?.likeCount), comments: num(st?.commentCount), shares: null };
}

async function tiktokViews(url: string): Promise<Reading | "missing" | null> {
  const v = await fetchVideo(url);
  if (v === null || v === "missing") return v;
  return { ...v };
}

export async function fetchViews(clip: Pick<Clip, "url" | "platform">): Promise<Reading | "missing" | null> {
  try {
    if (clip.platform === "youtube") return await youtubeViews(clip.url);
    if (clip.platform === "tiktok") return await tiktokViews(clip.url);
  } catch {
    /* network hiccup — try again next run */
  }
  return null;
}

export async function refreshAutoViews(): Promise<{ checked: number; updated: number }> {
  const clips = listAutoCheckableClips();
  let updated = 0;
  for (const k of clips) {
    const v = await fetchViews(k);
    if (v === null) continue;
    if (v === "missing") {
      markUnavailable(k.id); // deleted / made private after submitting → freeze for review
      continue;
    }
    if (v.views > k.views) updated++;
    setVerifiedViews(k.id, v.views, v);
    await new Promise((r) => setTimeout(r, 400)); // be polite
  }
  return { checked: clips.length, updated };
}

// Bio check for account verification.
// "unreadable" = TikTok didn't show the profile to our server (it hides small accounts from
// data-centre IPs, status 10221) — an admin verifies those by hand.
export async function profileHasCode(profileUrl: string, code: string): Promise<"yes" | "no" | "unreadable"> {
  try {
    const u = new URL(profileUrl);
    if (isTikTokHost(u.hostname)) {
      const p = await fetchProfile(u.pathname.replace(/^\/@/, ""));
      if (!p) return "unreadable";
      return p.bio.includes(code) ? "yes" : "no";
    }
    const r = await fetch(profileUrl, { headers: { "user-agent": UA }, cache: "no-store", signal: AbortSignal.timeout(15_000) });
    if (!r.ok) return "unreadable";
    return (await r.text()).includes(code) ? "yes" : "no";
  } catch {
    return "unreadable";
  }
}
