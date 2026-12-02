"use server";

import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { cookies, headers } from "next/headers";
import * as db from "@/lib/db";
import { changePassword, currentUser, requireUser, signIn, signOut, signUp } from "@/lib/session";
import { errText, getLang } from "@/lib/i18n";
import { ACTIVE_PLATFORMS, BIO_VERIFY, normalizeUrl, platformFromUrl, profileUrl, PAY_METHODS, PLATFORMS, type PayMethod, type Platform } from "@/lib/config";
import { deleteCover, saveCover, saveProof } from "@/lib/uploads";
import { fetchViews, profileHasCode, refreshAutoViews, youtubeOwner } from "@/lib/views";
import { fetchVideo, resolveVideoUrl } from "@/lib/tiktok";
import { queryVideos } from "@/lib/tiktok-auth";
import { accessTokenFor } from "@/lib/tiktok-session";
import { finishPendingTikTok } from "@/lib/tiktok-link";

export type FormState = { error?: string; ok?: string };

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const n = (f: FormData, k: string) => Math.round(Number(String(f.get(k) ?? "").replace(/[, ]/g, "")));

// Runs an action body; known error codes become translated messages, everything else re-throws.
async function guard(fn: () => Promise<string | void> | string | void): Promise<FormState> {
  const lang = await getLang();
  try {
    const ok = await fn();
    revalidatePath("/", "layout");
    return { ok: ok || (lang === "en" ? "Done" : "ပြီးပါပြီ") };
  } catch (e) {
    const code = (e as Error).message;
    if (errText(code, lang) !== code) return { error: errText(code, lang) };
    throw e;
  }
}

// ---- tiny in-memory rate limiter ----
// The app listens on 127.0.0.1 behind the Cloudflare tunnel, which always sets CF-Connecting-IP and
// overwrites any client-sent value. X-Forwarded-For is NOT trusted (a client can write anything there).
const hits = ((globalThis as unknown as { __czrl?: Map<string, number[]> }).__czrl ??= new Map());
const WINDOW_MAX = 60 * 60_000; // longest window any caller uses
function bump(k: string, max: number, ms: number) {
  const now = Date.now();
  const arr = (hits.get(k) ?? []).filter((t: number) => now - t < ms);
  arr.push(now);
  hits.set(k, arr);
  // evict idle keys so the map can't grow forever
  if (hits.size > 5000)
    for (const [key, ts] of hits) if (!ts.length || now - ts[ts.length - 1] > WINDOW_MAX) hits.delete(key);
  return arr.length > max;
}
async function limited(key: string, max: number, ms: number) {
  const ip = ((await headers()).get("cf-connecting-ip") || "local").trim();
  return bump(`${key}:${ip}`, max, ms);
}
/** Per-account limit (not per IP), e.g. password guesses against one username from many IPs. */
const limitedKey = (key: string, max: number, ms: number) => bump(key, max, ms);

// ---------- language ----------
export async function setLangAction(lang: "my" | "en") {
  if (lang !== "my" && lang !== "en") return; // server actions take any value from the client
  (await cookies()).set("lang", lang, { path: "/", maxAge: 60 * 60 * 24 * 365 });
  revalidatePath("/", "layout");
}

// ---------- auth ----------
export async function signUpAction(_: FormState, f: FormData): Promise<FormState> {
  const lang = await getLang();
  if (await limited("signup", 8, 60_000)) return { error: errText("too_many", lang) };
  const role = s(f, "role") === "brand" ? "brand" : "clipper";
  const err = await signUp({
    username: s(f, "username"),
    displayName: s(f, "display_name"),
    password: String(f.get("password") ?? ""),
    role,
    phone: s(f, "phone"),
  });
  if (err) return { error: errText(err, lang) };
  // replace, so the phone's back button doesn't reopen a stale sign-up form while already signed in
  redirect(role === "brand" ? "/brand/new" : "/dashboard/accounts", RedirectType.replace);
}

export async function signInAction(_: FormState, f: FormData): Promise<FormState> {
  const lang = await getLang();
  if (await limited("login", 12, 60_000)) return { error: errText("too_many", lang) };
  if (limitedKey(`login-user:${s(f, "username").toLowerCase()}`, 20, 15 * 60_000)) return { error: errText("too_many", lang) };
  const err = await signIn(s(f, "username"), String(f.get("password") ?? ""));
  if (err) return { error: errText(err, lang) };
  // a TikTok connect that came back to this browser while signed out (iPhone: TikTok app → Safari) finishes now
  const me = db.getAuthByUsername(s(f, "username"));
  const tt = me ? await finishPendingTikTok(me.id) : null;
  redirect(tt ? `/dashboard/accounts?tt=${tt}` : "/dashboard", RedirectType.replace);
}

export async function signOutAction() {
  await signOut();
  redirect("/");
}

// ---------- clipper: social accounts ----------
export async function addAccountAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser("clipper");
  return guard(() => {
    if (!BIO_VERIFY) throw new Error("bad_input"); // only TikTok Login for now
    const platform = s(f, "platform") as Platform;
    if (!ACTIVE_PLATFORMS.includes(platform)) throw new Error("bad_input");
    const handle = s(f, "handle").replace(/^@/, "");
    db.addSocialAccount(u.id, platform, handle, profileUrl(platform, handle));
  });
}

export async function checkAccountAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser("clipper");
  return guard(async () => {
    const a = db.getSocialAccount(n(f, "id"));
    if (!a || a.user_id !== u.id) throw new Error("not_found");
    if (a.status === "verified") return;
    if (await limited(`bio:${u.id}`, 10, 60_000)) throw new Error("too_many");
    const r = await profileHasCode(a.profile_url, a.verify_code);
    if (r.result === "yes") db.setSocialStatus(a.id, "verified", "bio", r.uid);
    else throw new Error(r.result === "unreadable" ? "profile_unreadable" : "code_not_found");
  });
}

export async function removeAccountAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser("clipper");
  return guard(() => db.deleteSocialAccount(u.id, n(f, "id")));
}

// ---------- clipper: clips ----------
export async function submitClipAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser("clipper");
  if (await limited(`clip:${u.id}`, 20, 60_000)) return { error: errText("too_many", await getLang()) };
  return guard(async () => {
    const raw = s(f, "url");
    const platform = platformFromUrl(raw);
    if (!platform || !ACTIVE_PLATFORMS.includes(platform)) throw new Error("bad_link");

    if (platform === "tiktok") {
      // short links (vm.tiktok.com/…) → canonical @handle/video/ID, then read the video itself
      const resolved = await resolveVideoUrl(raw);
      if (!resolved) throw new Error("bad_link");
      const accountId = n(f, "account_id");
      // The account must be the caller's own BEFORE its stored TikTok tokens are touched
      // (otherwise anyone could make us unseal/refresh another user's tokens).
      const own = db.getSocialAccount(accountId);
      if (!own || own.user_id !== u.id) throw new Error("not_found");

      // Logged in with TikTok → ask TikTok's official API. It only returns the user's OWN videos,
      // so a missing answer means "not your video" (or private/deleted).
      const token = await accessTokenFor(accountId).catch(() => null);
      if (token) {
        const [av] = await queryVideos(token, [resolved.id]).catch(() => []);
        if (!av) throw new Error("tiktok_not_yours_api");
        const acct = db.getSocialAccount(accountId);
        db.submitClip(u.id, n(f, "campaign_id"), accountId, resolved.url, "tiktok", {
          author: acct?.handle,
          postedAt: av.create_time ? new Date(av.create_time * 1000) : undefined,
          caption: av.video_description,
        });
        const clip = db.listClipsByClipper(u.id).find((k) => k.url === resolved.url);
        if (clip)
          db.setVerifiedViews(clip.id, av.view_count ?? 0, {
            likes: av.like_count ?? null,
            comments: av.comment_count ?? null,
            shares: av.share_count ?? null,
          });
        return;
      }

      const v = await fetchVideo(resolved.url);
      if (v === "missing") throw new Error("tiktok_unavailable");
      db.submitClip(u.id, n(f, "campaign_id"), accountId, resolved.url, "tiktok", {
        author: v?.author,
        authorUid: v?.authorId ?? undefined,
        postedAt: v?.postedAt,
        followers: v?.followers,
        caption: v?.caption,
      });
      const clip = db.listClipsByClipper(u.id).find((k) => k.url === resolved.url);
      if (clip && v) db.setVerifiedViews(clip.id, v.views, v);
      return;
    }

    const url = normalizeUrl(raw);
    if (!url) throw new Error("bad_link");
    // YouTube: the Short must be on the clipper's own verified channel. If the owner can be read and
    // it doesn't match, db.submitClip rejects it; if it can't be read, the clip is flagged for a human.
    const owner = platform === "youtube" ? await youtubeOwner(url) : null;
    db.submitClip(u.id, n(f, "campaign_id"), n(f, "account_id"), url, platform, {
      author: owner ?? undefined,
      ownerUnchecked: platform === "youtube" && !owner,
    });
    const clip = db.listClipsByClipper(u.id).find((k) => k.url === url);
    if (clip) {
      const v = await fetchViews(clip);
      if (v && v !== "missing") db.setVerifiedViews(clip.id, v.views, v);
    }
  });
}

export async function reportViewsAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser("clipper");
  if (await limited(`upload:${u.id}`, 10, 60_000)) return { error: errText("too_many", await getLang()) };
  return guard(async () => {
    // validate first, so a refused report never leaves a file behind
    db.checkViewReport(u.id, n(f, "clip_id"), n(f, "views"), n(f, "likes"), n(f, "comments"));
    const proof = await saveProof(f.get("proof"));
    if (!proof) throw new Error("need_proof");
    db.createViewReport(u.id, n(f, "clip_id"), n(f, "views"), n(f, "likes"), n(f, "comments"), proof);
  });
}

// ---------- clipper: wallet ----------
export async function savePayoutAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  return guard(() => {
    const method = s(f, "method") as PayMethod;
    const account = s(f, "account");
    const name = s(f, "name");
    if (!PAY_METHODS.includes(method) || account.length < 6 || name.length < 2) throw new Error("bad_input");
    db.updatePayout(u.id, method, account.slice(0, 40), name.slice(0, 60));
  });
}

export async function updateProfileAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  return guard(() => {
    const name = s(f, "display_name");
    if (name.length < 2) throw new Error("bad_display");
    db.updateProfile(u.id, name.slice(0, 40), s(f, "phone").slice(0, 20));
  });
}

export async function changePasswordAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  const lang = await getLang();
  if (await limited("pw", 6, 60_000)) return { error: errText("too_many", lang) };
  const err = await changePassword(u, String(f.get("current") ?? ""), String(f.get("next") ?? ""));
  if (err) return { error: errText(err, lang) };
  return { ok: lang === "en" ? "Password changed" : "စကားဝှက် ပြောင်းပြီးပါပြီ" };
}

export async function withdrawAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser("clipper");
  return guard(() => db.requestWithdrawal(u.id, n(f, "amount")));
}

// ---------- brand ----------
export async function createCampaignAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser("brand");
  let id = 0;
  const res = await guard(async () => {
    const platforms = ACTIVE_PLATFORMS.filter((p) => f.get(`p_${p}`) === "on");
    const ends = s(f, "ends_at");
    const cover = await saveCover(f.get("cover"));
    id = db.createCampaign(u.id, {
      cover,
      title: s(f, "title"),
      description: s(f, "description"),
      rules: s(f, "rules"),
      sourceUrl: s(f, "source_url"),
      extraSources: [1, 2, 3].map((i) => s(f, `source_${i}`)),
      contentMode: s(f, "content_mode") === "specific" ? "specific" : "any",
      captionTags: s(f, "caption_tags"),
      platforms,
      ratePer1k: n(f, "rate"),
      maxPerClip: n(f, "cap"),
      minViews: n(f, "min_views") || 0,
      // end of the chosen day in Myanmar (23:59:59 UTC+6:30 = 17:29:59 UTC); stored times are UTC
      endsAt: /^\d{4}-\d{2}-\d{2}$/.test(ends) ? `${ends} 17:29:59` : null,
    });
  });
  if (res.error) return res;
  redirect(`/brand/campaigns/${id}`);
}

export async function depositAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser("brand");
  if (await limited(`upload:${u.id}`, 10, 60_000)) return { error: errText("too_many", await getLang()) };
  return guard(async () => {
    const method = s(f, "method") as PayMethod;
    if (!PAY_METHODS.includes(method)) throw new Error("bad_input");
    db.checkDeposit(u.id, n(f, "campaign_id"), n(f, "amount"), s(f, "txn_ref"));
    const proof = await saveProof(f.get("proof"));
    db.createDeposit(u.id, n(f, "campaign_id"), n(f, "amount"), method, s(f, "txn_ref"), proof);
  });
}

export async function campaignStatusAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser("brand");
  return guard(() => {
    const status = s(f, "status") as db.CampaignStatus;
    if (!["active", "paused", "ended"].includes(status)) throw new Error("bad_input");
    db.setCampaignStatus(n(f, "id"), u.role === "admin" ? null : u.id, status);
  });
}

// Brand changes or removes its campaign's cover after creating it.
export async function changeCoverAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser("brand");
  const id = n(f, "id");
  const res = await guard(async () => {
    const remove = s(f, "remove") === "1";
    const cover = remove ? null : await saveCover(f.get("cover"));
    if (!remove && !cover) throw new Error("cover_missing");
    const old = db.setCampaignCover(id, u.role === "admin" ? null : u.id, cover);
    if (old !== cover) await deleteCover(old);
  });
  if (!res.error) {
    revalidatePath(`/brand/campaigns/${id}`);
    revalidatePath(`/campaigns/${id}`);
    revalidatePath("/campaigns");
  }
  return res;
}

export async function reviewClipAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser("brand");
  return guard(() => db.reviewClip(n(f, "id"), u, s(f, "decision") === "approve", s(f, "reason")));
}

export async function clearFlagAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser("brand");
  return guard(() => db.clearFlag(n(f, "id"), u));
}

export async function markFraudAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser("brand");
  return guard(() => db.markFraud(n(f, "id"), u, s(f, "ban") === "1"));
}

export async function requestProofAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser("brand");
  return guard(() => db.requestProof(n(f, "id"), u, s(f, "message")));
}

export async function submitProofAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser("clipper");
  if (await limited(`upload:${u.id}`, 10, 60_000)) return { error: errText("too_many", await getLang()) };
  return guard(async () => {
    db.checkSubmitProof(u.id, n(f, "clip_id"));
    const files: string[] = [];
    for (const file of f.getAll("files").slice(0, 4)) {
      const name = await saveProof(file);
      if (name) files.push(name);
    }
    db.submitProof(u.id, n(f, "clip_id"), files, s(f, "note"));
  });
}

export async function appealAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser("clipper");
  return guard(() => db.submitAppeal(u.id, n(f, "clip_id"), s(f, "text")));
}

export async function decideAppealAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser("admin");
  return guard(() => db.decideAppeal(n(f, "id"), u, s(f, "decision") === "overturn", s(f, "note")));
}

export async function decideViewReportAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser("brand");
  return guard(() => db.decideViewReport(n(f, "id"), u, s(f, "decision") === "accept", n(f, "views") || undefined));
}

// ---------- admin ----------
async function requireAdmin() {
  const u = await currentUser();
  if (!u || u.role !== "admin") redirect("/");
  return u;
}

export async function decideDepositAction(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  return guard(() => db.decideDeposit(n(f, "id"), s(f, "decision") === "approve", s(f, "note")));
}

export async function decideWithdrawalAction(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  return guard(() => db.decideWithdrawal(n(f, "id"), s(f, "decision") === "paid", s(f, "txn_ref"), s(f, "note")));
}

export async function decideAccountAction(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  return guard(() => db.setSocialStatus(n(f, "id"), s(f, "decision") === "verify" ? "verified" : "rejected", "admin"));
}

export async function refundAction(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  return guard(() => db.markRefunded(n(f, "id")));
}

export async function refreshViewsAction(_: FormState): Promise<FormState> {
  await requireAdmin();
  return guard(async () => {
    const r = await refreshAutoViews();
    return `Checked ${r.checked} (${r.viaApi} via TikTok API), updated ${r.updated}`;
  });
}
