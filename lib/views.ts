// Automatic view counting.
// TikTok (main platform): public video page JSON via lib/tiktok.ts — views, likes, comments,
//   shares, saves, followers, post date. If TikTok blocks/changes the page, clippers fall back
//   to a screenshot of TikTok analytics (view_reports) that the brand/admin confirms.
// YouTube Shorts: official Data API (free key, YT_API_KEY).

import { tryLock, unlock, listAutoCheckableClips, markUnavailable, setVerifiedViews, type Clip } from "./db";
import { youtubeId } from "./config";
import { fetchProfile, fetchVideo, isTikTokHost, parseVideoUrl } from "./tiktok";
import { queryVideos, userInfo } from "./tiktok-auth";
import { accessTokenFor } from "./tiktok-session";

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
  // key in a header, not the query string, so it stays out of proxy/access logs
  const r = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${encodeURIComponent(id)}`, {
    headers: { "X-Goog-Api-Key": key },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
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

/**
 * Who owns a YouTube video, as a bare lowercase @handle (no "@"), or null if it can't be read.
 * With YT_API_KEY: official Data API (video → channel → customUrl). Without: the public Shorts page,
 * fetched from a fixed youtube.com URL built from the parsed video id (never a user-supplied URL).
 */
export async function youtubeOwner(url: string): Promise<string | null> {
  const id = youtubeId(url);
  if (!id) return null;
  const bare = (h: string) => decodeURIComponent(h).replace(/^@/, "").toLowerCase();
  try {
    const key = process.env.YT_API_KEY;
    if (key) {
      const api = (path: string) =>
        fetch(`https://www.googleapis.com/youtube/v3/${path}`, {
          headers: { "X-Goog-Api-Key": key },
          cache: "no-store",
          signal: AbortSignal.timeout(10_000),
        }).then((r) => (r.ok ? r.json() : null));
      const v = (await api(`videos?part=snippet&id=${encodeURIComponent(id)}`)) as { items?: { snippet?: { channelId?: string } }[] } | null;
      const ch = v?.items?.[0]?.snippet?.channelId;
      if (ch) {
        const c = (await api(`channels?part=snippet&id=${encodeURIComponent(ch)}`)) as { items?: { snippet?: { customUrl?: string } }[] } | null;
        const custom = c?.items?.[0]?.snippet?.customUrl;
        if (custom) return bare(custom);
      }
    }
    const r = await fetch(`https://www.youtube.com/shorts/${encodeURIComponent(id)}`, {
      headers: { "user-agent": UA, "accept-language": "en-US,en;q=0.9" },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!r.ok) return null;
    const html = (await r.text()).slice(0, 2_000_000);
    const m =
      html.match(/"ownerProfileUrl":"https?:\\?\/\\?\/www\.youtube\.com\\?\/@([^"\\]+)"/) ??
      html.match(/"canonicalBaseUrl":"\\?\/@([^"\\]+)"/);
    return m ? bare(m[1]) : null;
  } catch {
    return null;
  }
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

/**
 * Hourly view refresh.
 * 1. Clippers who logged in with TikTok → official Display API (/v2/video/query/), 20 videos per call.
 *    A video missing from the answer is deleted, private, or not theirs → frozen for review.
 * 2. Everyone else → public page reading (fetchViews).
 */
// One refresh at a time across all worker processes: a slow run must not overlap the next timer tick.
// The lock expires by itself after 2 h in case a process dies mid-run.
const REFRESH_LOCK = "views-refresh";
const ACCOUNT_CONCURRENCY = 5; // TikTok API calls in flight at once (each account has its own token/quota)

export async function refreshAutoViews(): Promise<{ checked: number; updated: number; viaApi: number; skipped?: true }> {
  if (!tryLock(REFRESH_LOCK, 2 * 60 * 60_000)) return { checked: 0, updated: 0, viaApi: 0, skipped: true };
  try {
    return await runRefresh();
  } finally {
    unlock(REFRESH_LOCK);
  }
}

async function runRefresh(): Promise<{ checked: number; updated: number; viaApi: number }> {
  const clips = listAutoCheckableClips();
  let updated = 0;
  let viaApi = 0;
  const leftover: Clip[] = [];

  const byAccount = new Map<number, Clip[]>();
  for (const k of clips) {
    if (k.platform !== "tiktok") leftover.push(k);
    else byAccount.set(k.social_account_id, [...(byAccount.get(k.social_account_id) ?? []), k]);
  }

  async function refreshAccount(accountId: number, list: Clip[]) {
    const token = await accessTokenFor(accountId).catch(() => null);
    if (!token) {
      leftover.push(...list);
      return;
    }
    // follower count once per account per run — used by the follower-growth check
    const followers = await userInfo(token)
      .then((u) => u.follower_count ?? null)
      .catch(() => null);
    for (let o = 0; o < list.length; o += 20) {
      const batch = list.slice(o, o + 20);
      const ids = batch.map((k) => parseVideoUrl(k.url)?.id).filter((x): x is string => !!x);
      let videos;
      try {
        videos = await queryVideos(token, ids);
      } catch {
        leftover.push(...batch); // API hiccup → try the page this time
        continue;
      }
      const got = new Map(videos.map((v) => [v.id, v]));
      for (const k of batch) {
        const v = got.get(parseVideoUrl(k.url)?.id ?? "");
        if (!v) {
          markUnavailable(k.id);
          continue;
        }
        viaApi++;
        if ((v.view_count ?? 0) > k.views) updated++;
        setVerifiedViews(k.id, v.view_count ?? 0, {
          likes: v.like_count ?? null,
          comments: v.comment_count ?? null,
          shares: v.share_count ?? null,
          followers,
        });
      }
    }
  }

  // small worker pool over accounts (DB writes are synchronous, so no interleaving inside one write)
  const queue = [...byAccount];
  await Promise.all(
    Array.from({ length: Math.min(ACCOUNT_CONCURRENCY, queue.length) }, async () => {
      for (let job = queue.shift(); job; job = queue.shift()) {
        await refreshAccount(job[0], job[1]).catch(() => leftover.push(...job![1]));
      }
    }),
  );

  for (const k of leftover) {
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
  return { checked: clips.length, updated, viaApi };
}

// Bio check for account verification.
// "unreadable" = TikTok didn't show the profile to our server (it hides small accounts from
// data-centre IPs, status 10221) — an admin verifies those by hand.
// "yes" also returns the platform's user id when known (TikTok), so it can be pinned to the account.
export async function profileHasCode(
  profileUrl: string,
  code: string,
): Promise<{ result: "yes"; uid: string | null } | { result: "no" | "unreadable" }> {
  try {
    const u = new URL(profileUrl);
    if (isTikTokHost(u.hostname)) {
      const p = await fetchProfile(u.pathname.replace(/^\/@/, ""));
      if (!p) return { result: "unreadable" };
      return p.bio.includes(code) ? { result: "yes", uid: p.id } : { result: "no" };
    }
    const r = await fetch(profileUrl, { headers: { "user-agent": UA }, cache: "no-store", signal: AbortSignal.timeout(15_000) });
    if (!r.ok) return { result: "unreadable" };
    return (await r.text()).slice(0, 3_000_000).includes(code) ? { result: "yes", uid: null } : { result: "no" };
  } catch {
    return { result: "unreadable" };
  }
}
