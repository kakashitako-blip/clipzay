// Platform-wide settings. Override with env vars in production.

export const FEE_PCT = Number(process.env.FEE_PCT ?? 10); // platform fee, added ON TOP of the campaign budget (owner, 2026-12-10)
export const MIN_DEPOSIT = Number(process.env.MIN_DEPOSIT ?? 50_000); // MMK: smallest budget (clipper pool) per deposit; the brand pays this + fee
/** What a brand pays splits into the clipper pool and ShalClip's fee, the fee on top: pays 110,000 → pool 100,000 + fee 10,000. */
export function splitDeposit(amount: number): { pool: number; fee: number } {
  const pool = Math.round((amount * 100) / (100 + FEE_PCT));
  return { pool, fee: amount - pool };
}
/** What an ended campaign still owes its brand. ShalClip's own money (house) is counted as spent first, so a brand
 *  always gets its own unspent share back and ShalClip's leftover never shows up as a refund. */
export function refundDue(c: { pool: number; spent: number; refunded: number; house?: number }): number {
  return Math.max(0, Math.min(c.pool - (c.house ?? 0), c.pool - c.spent) - c.refunded);
}
/** What a brand pays for a given budget (clipper pool): 100,000 → 110,000. */
export const grossFor = (pool: number) => Math.round((pool * (100 + FEE_PCT)) / 100);
export const MIN_WITHDRAW = Number(process.env.MIN_WITHDRAW ?? 5_000); // MMK
// Bio-code account verification (paste a code in your bio). Off since 2026-12-01: TikTok Login is the only way in.
export const BIO_VERIFY = process.env.BIO_VERIFY === "1";
export const HOLD_DAYS = Number(process.env.HOLD_DAYS ?? 7); // earnings locked this long so fraud can be caught before payout
// New clippers: per-clip payout is capped until they have this many clips that passed the hold period.
export const NEW_CLIPPER_CLIPS = Number(process.env.NEW_CLIPPER_CLIPS ?? 3);
export const NEW_CLIPPER_CAP = Number(process.env.NEW_CLIPPER_CAP ?? 20_000); // Ks per clip
// A lower view reading of at least this much is treated as a real drop (TikTok removed views).
export const VIEW_DROP_SETTLE = 0.03; // ≥3% lower → earnings follow the views down
export const VIEW_DROP_FREEZE = 0.1; // ≥10% below the peak → frozen for review
export const PAYOUT_DAY = process.env.PAYOUT_DAY ?? "Friday"; // admin sends payouts once a week
export const MIN_RATE = 100; // MMK per 1,000 views — floor so campaigns are worth clipping
// UGC campaigns (owner's call, 2026-12-10): creators film a NEW video about the product (no footage to cut), post it
// on their own TikTok, and submit the link. Everything else is the same as clipping: the brand approves each video
// and it is paid per 1,000 verified views. Real customers posting it themselves reads as trust, not as an ad.
// Per-campaign daily limit on new clips (Vyro-style): fewer until the clipper's first approved clip.
export const CAMPAIGN_DAILY_NEW = 3;
export const CAMPAIGN_DAILY = 5;
// Near the end of a budget a clip campaign is "locked": clippers already in it keep adding clips, nobody new joins.
export const LOCK_LEFT_PCT = 10;
export type CampaignKind = "clip" | "ugc";
/**
 * What a campaign is about (owner, 2026-12-12). Clipping = cut the brand's own long videos; UGC = film something new.
 * Coaches and artists come first: they own their content (no copyright trouble) and pay for reach.
 * Movies/music: only the rights owner may run the campaign (the form says so). Old campaigns have none = "other".
 */
export const CATEGORIES = {
  clip: ["coach", "music", "stream", "podcast", "comedy", "game", "movie", "other"],
  ugc: ["brand", "food", "beauty", "fashion", "gadget", "app", "place", "other"],
} as const;
export type Category = (typeof CATEGORIES)[CampaignKind][number];
export const isCategory = (kind: CampaignKind, c: string): c is Category => (CATEGORIES[kind] as readonly string[]).includes(c);
/** Category for display and filters: a missing or unknown one counts as "other". */
export const categoryOf = (c: { kind: CampaignKind; category?: string | null }): Category =>
  c.category && isCategory(c.kind, c.category) ? c.category : "other";
export function isLocked(c: { kind?: string; status: string; pool: number; spent: number }): boolean {
  return c.status === "active" && c.pool > 0 && (c.pool - c.spent) * 100 < c.pool * LOCK_LEFT_PCT;
}

// TikTok is the main clip platform; YouTube Shorts is a secondary option (both are checked automatically).
export const PLATFORMS = ["tiktok", "youtube"] as const;
export type Platform = (typeof PLATFORMS)[number];
// Platforms clippers can use right now. YouTube Shorts is off since 2026-12-01 (TikTok only); YOUTUBE=1 turns it back on.
export const ACTIVE_PLATFORMS: readonly Platform[] = process.env.YOUTUBE === "1" ? PLATFORMS : ["tiktok"];

export const PLATFORM_LABEL: Record<Platform, string> = {
  tiktok: "TikTok",
  youtube: "YouTube Shorts",
};

export const PAY_METHODS = ["kbzpay", "wavepay", "ayapay", "cbpay", "bank"] as const;
export type PayMethod = (typeof PAY_METHODS)[number];

// Ways a brand can pay ShalClip. MMQR (national QR, any bank/wallet app) is the main one once its QR is uploaded.
export const DEPOSIT_METHODS = ["mmqr", ...PAY_METHODS] as const;
export type DepositMethod = (typeof DEPOSIT_METHODS)[number];

export const PAY_LABEL: Record<DepositMethod, string> = {
  mmqr: "MMQR",
  kbzpay: "KBZPay",
  wavepay: "WavePay",
  ayapay: "AYA Pay",
  cbpay: "CB Pay",
  bank: "Bank transfer",
};

// Where brands send campaign money. Set PAY_KBZPAY="09xxxxxxxxx|Account Name" etc.
export function receivingAccounts(): { method: PayMethod; number: string; name: string }[] {
  const out: { method: PayMethod; number: string; name: string }[] = [];
  for (const m of PAY_METHODS) {
    const raw = process.env[`PAY_${m.toUpperCase()}`];
    if (!raw) continue;
    const [number, name = ""] = raw.split("|");
    out.push({ method: m, number: number.trim(), name: name.trim() });
  }
  return out; // empty = nothing configured: the fund box says payments are coming soon (never a fake number)
}

/**
 * Calendar date (YYYY-MM-DD) in Myanmar time (UTC+6:30). Stored times are UTC (SQLite datetime('now') or ISO), so a plain
 * slice(0, 10) shows yesterday's date for anything that happened between 00:00 and 06:30 in Yangon.
 */
export function mmDate(s: string | null | undefined): string {
  if (!s) return "";
  const iso = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(s) ? `${s.replace(" ", "T")}Z` : s;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return s.slice(0, 10);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Yangon", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** Money in kyat. Pass t("ks") so Burmese pages say "ကျပ်" and English pages "Ks". */
export function mmk(n: number, unit = "Ks"): string {
  return `${Math.round(n).toLocaleString("en-US")} ${unit}`;
}

export function compact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(n >= 10_000 ? 0 : 1)}K`;
  return String(n);
}

// Detect the platform from a pasted link.
export function platformFromUrl(url: string): Platform | null {
  let host: string;
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
  const is = (d: string) => host === d || host.endsWith(`.${d}`);
  if (is("tiktok.com")) return "tiktok";
  if (is("youtube.com") || host === "youtu.be") return "youtube";
  return null;
}

// Profile URL is built from the handle server-side (never fetched from user input).
export function profileUrl(platform: Platform, handle: string): string {
  const h = encodeURIComponent(handle.replace(/^@/, ""));
  return platform === "tiktok" ? `https://www.tiktok.com/@${h}` : `https://www.youtube.com/@${h}`;
}

export function youtubeId(url: string): string | null {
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

// Strip tracking params so the same video can't be submitted twice with different query strings.
// (TikTok links are canonicalised separately in lib/tiktok.ts — short links need a network call.)
export function normalizeUrl(raw: string): string | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const yt = platformFromUrl(u.href) === "youtube" ? youtubeId(u.href) : null;
  if (yt) return `https://www.youtube.com/shorts/${yt}`;
  const host = u.hostname.toLowerCase().replace(/^(www\.|m\.|mobile\.|web\.)/, "");
  const keep = new URLSearchParams();
  const v = u.searchParams.get("v");
  if (v) keep.set("v", v);
  const qs = keep.toString();
  return `https://${host}${u.pathname.replace(/\/+$/, "")}${qs ? `?${qs}` : ""}`;
}

/**
 * DEMO_MODE=1 (VPS env) = internal look-and-feel preview before launch: example campaigns/clippers show
 * WITHOUT "Example" labels and the whole site is noindex. Must be OFF at launch (see docs/LAUNCH.md).
 */
export const DEMO_MODE = process.env.DEMO_MODE === "1";

/**
 * PRIVATE_MODE=1 (VPS env) = "opening soon" (owner, 2026-12-12): no new accounts (sign-up form and first-time
 * Google sign-in are refused); every existing account can still sign in. Home, terms and privacy stay public
 * because TikTok's and Google's app reviewers need them. Remove the line from the env and restart to open.
 */
export const PRIVATE_MODE = process.env.PRIVATE_MODE === "1";
