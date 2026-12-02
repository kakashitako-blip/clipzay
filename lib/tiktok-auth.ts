// Official TikTok Login Kit (web) + Display API.
// Docs checked 2026-11-29: access token lives 2 h, refresh token 180 days and ROTATES on every
// refresh (always store the new one). No PKCE for web apps — CSRF state cookie instead.
//
// Env: TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET, TIKTOK_REDIRECT_URI (static https, registered in
// the developer portal), TOKEN_KEY (32-byte hex; encrypts stored tokens).
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

export const TIKTOK_SCOPES = "user.info.basic,user.info.profile,user.info.stats,video.list";

export function tiktokLoginConfigured(): boolean {
  return !!(process.env.TIKTOK_CLIENT_KEY && process.env.TIKTOK_CLIENT_SECRET && process.env.TIKTOK_REDIRECT_URI);
}

export function authorizeUrl(state: string): string {
  const q = new URLSearchParams({
    client_key: process.env.TIKTOK_CLIENT_KEY!,
    scope: TIKTOK_SCOPES,
    response_type: "code",
    redirect_uri: process.env.TIKTOK_REDIRECT_URI!,
    state,
  });
  return `https://www.tiktok.com/v2/auth/authorize/?${q}`;
}

export type Tokens = {
  access_token: string;
  refresh_token: string;
  open_id: string;
  scope: string;
  expires_in: number;
  refresh_expires_in: number;
};

async function tokenRequest(body: Record<string, string>): Promise<Tokens> {
  const r = await fetch("https://open.tiktokapis.com/v2/oauth/token/", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", "cache-control": "no-cache" },
    body: new URLSearchParams({
      client_key: process.env.TIKTOK_CLIENT_KEY!,
      client_secret: process.env.TIKTOK_CLIENT_SECRET!,
      ...body,
    }),
    signal: AbortSignal.timeout(15_000),
  });
  const j = await r.json();
  if (!r.ok || j.error || !j.access_token) throw new Error(`tiktok_token: ${j.error ?? r.status} ${j.error_description ?? ""}`.trim());
  return j as Tokens;
}

export const exchangeCode = (code: string) =>
  tokenRequest({ code, grant_type: "authorization_code", redirect_uri: process.env.TIKTOK_REDIRECT_URI! });

export const refreshTokens = (refresh_token: string) => tokenRequest({ grant_type: "refresh_token", refresh_token });

async function api<T>(path: string, access: string, init?: RequestInit): Promise<T> {
  const r = await fetch(`https://open.tiktokapis.com${path}`, {
    ...init,
    headers: { authorization: `Bearer ${access}`, ...(init?.headers ?? {}) },
    signal: AbortSignal.timeout(15_000),
  });
  const j = await r.json();
  if (!r.ok || (j.error && j.error.code !== "ok")) throw new Error(`tiktok_api: ${j.error?.code ?? r.status} ${j.error?.message ?? ""}`.trim());
  return j.data as T;
}

export type TikTokUser = {
  open_id: string;
  username: string;
  display_name: string;
  avatar_url?: string;
  follower_count?: number;
  video_count?: number;
};

export async function userInfo(access: string): Promise<TikTokUser> {
  const d = await api<{ user: TikTokUser }>(
    "/v2/user/info/?fields=open_id,username,display_name,avatar_url,follower_count,video_count",
    access,
  );
  return d.user;
}

export type ApiVideo = {
  id: string;
  create_time?: number;
  view_count?: number;
  like_count?: number;
  comment_count?: number;
  share_count?: number;
  duration?: number;
  video_description?: string;
};

/** Official stats for up to 20 of the user's OWN videos. A video missing from the answer = not theirs, or deleted. */
export async function queryVideos(access: string, ids: string[]): Promise<ApiVideo[]> {
  if (!ids.length) return [];
  const d = await api<{ videos: ApiVideo[] }>(
    "/v2/video/query/?fields=id,create_time,view_count,like_count,comment_count,share_count,duration,video_description",
    access,
    { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ filters: { video_ids: ids.slice(0, 20) } }) },
  );
  return d.videos ?? [];
}

// ---- token encryption at rest (AES-256-GCM) ----
function key(): Buffer {
  const k = process.env.TOKEN_KEY;
  if (k && /^[0-9a-f]{64}$/i.test(k)) return Buffer.from(k, "hex");
  // production never falls back to a derived key: refuse to store or read tokens without a real TOKEN_KEY
  if (process.env.NODE_ENV === "production") throw new Error("TOKEN_KEY missing or not 64 hex chars");
  // dev fallback so local work runs without the env var
  return createHash("sha256").update(`clipzay:${process.env.TIKTOK_CLIENT_SECRET ?? "dev"}`).digest();
}
export function seal(plain: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return `${iv.toString("base64")}.${c.getAuthTag().toString("base64")}.${enc.toString("base64")}`;
}
export function unseal(sealed: string): string {
  const [iv, tag, enc] = sealed.split(".").map((p) => Buffer.from(p, "base64"));
  const d = createDecipheriv("aes-256-gcm", key(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(enc), d.final()]).toString("utf8");
}
