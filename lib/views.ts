// Automatic view counting.
// YouTube: official Data API (free key, YT_API_KEY) — reliable.
// TikTok: reads the public video page — best effort, may break when TikTok changes its page.
// Facebook / Instagram: no public view API for other people's reels → clippers upload a
// screenshot and the brand/admin confirms (see view_reports).

import { listAutoCheckableClips, setVerifiedViews, type Clip } from "./db";

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";

function youtubeId(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname === "youtu.be") return u.pathname.slice(1) || null;
    const v = u.searchParams.get("v");
    if (v) return v;
    const m = u.pathname.match(/\/(shorts|embed|live)\/([\w-]{6,})/);
    return m ? m[2] : null;
  } catch {
    return null;
  }
}

export type Reading = { views: number; likes: number | null; comments: number | null; shares: number | null };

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

async function tiktokViews(url: string): Promise<Reading | null> {
  const r = await fetch(url, { headers: { "user-agent": UA, "accept-language": "en-US" }, cache: "no-store" });
  if (!r.ok) return null;
  const html = await r.text();
  const grab = (k: string) => {
    const m = html.match(new RegExp(`"${k}":\\s*"?(\\d+)`));
    return m ? Number(m[1]) : null;
  };
  const views = grab("playCount");
  if (views === null) return null;
  return { views, likes: grab("diggCount"), comments: grab("commentCount"), shares: grab("shareCount") };
}

export async function fetchViews(clip: Pick<Clip, "url" | "platform">): Promise<Reading | null> {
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
    if (v.views > k.views) updated++;
    setVerifiedViews(k.id, v.views, v);
    await new Promise((r) => setTimeout(r, 400)); // be polite
  }
  return { checked: clips.length, updated };
}

// Bio check for account verification: does the profile page contain the code?
export async function profileHasCode(profileUrl: string, code: string): Promise<boolean> {
  try {
    const r = await fetch(profileUrl, { headers: { "user-agent": UA }, cache: "no-store" });
    if (!r.ok) return false;
    return (await r.text()).includes(code);
  } catch {
    return false;
  }
}
