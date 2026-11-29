// Platform-wide settings. Override with env vars in production.

export const FEE_PCT = Number(process.env.FEE_PCT ?? 10); // platform cut of every campaign deposit
export const MIN_DEPOSIT = Number(process.env.MIN_DEPOSIT ?? 50_000); // MMK
export const MIN_WITHDRAW = Number(process.env.MIN_WITHDRAW ?? 5_000); // MMK
export const HOLD_DAYS = Number(process.env.HOLD_DAYS ?? 7); // earnings locked this long so fraud can be caught before payout
export const MIN_RATE = 100; // MMK per 1,000 views — floor so campaigns are worth clipping

export const PLATFORMS = ["facebook", "tiktok", "youtube", "instagram"] as const;
export type Platform = (typeof PLATFORMS)[number];

export const PLATFORM_LABEL: Record<Platform, string> = {
  facebook: "Facebook Reels",
  tiktok: "TikTok",
  youtube: "YouTube Shorts",
  instagram: "Instagram Reels",
};

export const PAY_METHODS = ["kbzpay", "wavepay", "ayapay", "cbpay", "bank"] as const;
export type PayMethod = (typeof PAY_METHODS)[number];

export const PAY_LABEL: Record<PayMethod, string> = {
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
  if (out.length === 0)
    out.push({ method: "kbzpay", number: "09 000 000 000 (set PAY_KBZPAY)", name: "ClipZay" });
  return out;
}

export function mmk(n: number): string {
  return `${Math.round(n).toLocaleString("en-US")} Ks`;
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
  if (is("facebook.com") || host === "fb.watch" || is("fb.com")) return "facebook";
  if (is("instagram.com")) return "instagram";
  return null;
}

// Profile URL is built from the handle server-side (never fetched from user input).
export function profileUrl(platform: Platform, handle: string): string {
  const h = encodeURIComponent(handle.replace(/^@/, ""));
  return {
    tiktok: `https://www.tiktok.com/@${h}`,
    youtube: `https://www.youtube.com/@${h}`,
    facebook: `https://www.facebook.com/${h}`,
    instagram: `https://www.instagram.com/${h}`,
  }[platform];
}

// Strip tracking params so the same video can't be submitted twice with different query strings.
export function normalizeUrl(raw: string): string | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const host = u.hostname.toLowerCase().replace(/^(www\.|m\.|mobile\.|web\.)/, "");
  const keep = new URLSearchParams();
  // YouTube watch links carry the id in ?v=; Facebook watch links in ?v= too.
  const v = u.searchParams.get("v");
  if (v) keep.set("v", v);
  const story = u.searchParams.get("story_fbid");
  if (story) keep.set("story_fbid", story);
  const qs = keep.toString();
  return `https://${host}${u.pathname.replace(/\/+$/, "")}${qs ? `?${qs}` : ""}`;
}
