// Reads public TikTok data straight from tiktok.com pages (no API key).
// The page embeds a JSON blob (__UNIVERSAL_DATA_FOR_REHYDRATION__) with exact stats,
// post time, author and follower count. Verified working from the VPS on 2026-11-29.
// If TikTok changes the page this returns null and clips fall back to screenshot proof.

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";

export type TikTokVideo = {
  id: string;
  author: string; // uniqueId, lowercase
  authorId: string | null; // numeric user id: stays the same when the handle is renamed
  postedAt: Date;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  followers: number | null;
  duration: number | null;
  name: string; // display name
  caption: string;
  cover: string | null; // signed CDN URL, expires after some days
};

export function isTikTokHost(host: string) {
  host = host.toLowerCase();
  return host === "tiktok.com" || host.endsWith(".tiktok.com");
}

export function parseVideoUrl(url: string): { handle: string; id: string } | null {
  const m = url.match(/tiktok\.com\/@([\w.\-]+)\/(?:video|photo)\/(\d{8,25})/i);
  return m ? { handle: m[1].toLowerCase(), id: m[2] } : null;
}

export const canonicalVideoUrl = (handle: string, id: string) => `https://www.tiktok.com/@${handle.toLowerCase()}/video/${id}`;

async function get(url: string, ms = 15_000): Promise<Response | null> {
  try {
    return await fetch(url, {
      headers: { "user-agent": UA, "accept-language": "en-US,en;q=0.9" },
      redirect: "follow",
      cache: "no-store",
      signal: AbortSignal.timeout(ms),
    });
  } catch {
    return null;
  }
}

/**
 * Turns whatever the clipper pasted (full link, vm.tiktok.com / vt.tiktok.com / tiktok.com/t/ short
 * link from the app's Share button) into the canonical https://www.tiktok.com/@handle/video/ID.
 */
export async function resolveVideoUrl(raw: string): Promise<{ url: string; handle: string; id: string } | null> {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (!isTikTokHost(u.hostname)) return null;
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  u.protocol = "https:"; // never fetch TikTok over plain http
  let parsed = parseVideoUrl(u.href);
  if (!parsed) parsed = await followTikTokRedirects(u.href); // short link
  return parsed ? { ...parsed, url: canonicalVideoUrl(parsed.handle, parsed.id) } : null;
}

/**
 * Follows a TikTok short link one hop at a time, checking EVERY Location before requesting it:
 * https only, TikTok hosts only, at most 5 hops. (fetch's redirect:"follow" would request every hop
 * — including off-site ones — before we could check the final host.)
 */
async function followTikTokRedirects(start: string): Promise<{ handle: string; id: string } | null> {
  let url = start;
  for (let hop = 0; hop < 5; hop++) {
    let r: Response;
    try {
      r = await fetch(url, {
        headers: { "user-agent": UA, "accept-language": "en-US,en;q=0.9" },
        redirect: "manual",
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      return null;
    }
    const loc = r.headers.get("location");
    if (r.status < 300 || r.status >= 400 || !loc) return parseVideoUrl(url);
    let next: URL;
    try {
      next = new URL(loc, url);
    } catch {
      return null;
    }
    if (next.protocol !== "https:" || !isTikTokHost(next.hostname)) return null;
    const parsed = parseVideoUrl(next.href);
    if (parsed) return parsed; // the canonical video URL is in the redirect — no need to fetch it
    url = next.href;
  }
  return null;
}

function scope(html: string): Record<string, unknown> | null {
  const m = html.match(/<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) return null;
  try {
    return JSON.parse(m[1]).__DEFAULT_SCOPE__ ?? null;
  } catch {
    return null;
  }
}

const num = (v: unknown) => (v === undefined || v === null || v === "" ? null : Number(v));

/** Video stats. Returns "missing" if TikTok says the video is deleted/private, null if we couldn't read the page. */
export async function fetchVideo(url: string): Promise<TikTokVideo | "missing" | null> {
  const r = await get(url);
  if (!r || !r.ok) return null;
  const s = scope(await r.text());
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const detail = s?.["webapp.video-detail"] as any;
  if (!detail) return null;
  if (detail.statusCode && detail.statusCode !== 0) return "missing"; // e.g. 10204 "item doesn't exist"
  const it = detail.itemInfo?.itemStruct;
  if (!it?.id) return null;
  const st = { ...(it.stats ?? {}), ...(it.statsV2 ?? {}) };
  const views = num(st.playCount);
  if (views === null) return null;
  return {
    id: String(it.id),
    author: String(it.author?.uniqueId ?? "").toLowerCase(),
    authorId: it.author?.id ? String(it.author.id) : null,
    postedAt: new Date(Number(it.createTime) * 1000),
    views,
    likes: num(st.diggCount) ?? 0,
    comments: num(st.commentCount) ?? 0,
    shares: num(st.shareCount) ?? 0,
    saves: num(st.collectCount) ?? 0,
    followers: num(it.authorStats?.followerCount),
    duration: num(it.video?.duration),
    name: String(it.author?.nickname ?? it.author?.uniqueId ?? ""),
    caption: String(it.desc ?? ""),
    cover: typeof (it.video?.cover || it.video?.originCover) === "string" ? it.video.cover || it.video.originCover : null,
  };
}

/** Profile bio + followers (for the bio-code ownership check). */
export async function fetchProfile(handle: string): Promise<{ bio: string; followers: number | null; id: string | null } | null> {
  const r = await get(`https://www.tiktok.com/@${encodeURIComponent(handle)}`);
  if (!r || !r.ok) return null;
  const s = scope(await r.text());
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const info = (s?.["webapp.user-detail"] as any)?.userInfo;
  if (!info?.user) return null;
  return {
    bio: String(info.user.signature ?? ""),
    followers: num(info.stats?.followerCount),
    id: info.user.id ? String(info.user.id) : null,
  };
}
