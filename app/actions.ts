"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies, headers } from "next/headers";
import * as db from "@/lib/db";
import { changePassword, currentUser, requireUser, signIn, signOut, signUp } from "@/lib/session";
import { errText, getLang } from "@/lib/i18n";
import { ACTIVE_PLATFORMS, BIO_VERIFY, DEPOSIT_METHODS, mmk, normalizeUrl, platformFromUrl, profileUrl, PAY_METHODS, PLATFORMS, type DepositMethod, type PayMethod, type Platform } from "@/lib/config";
import { deleteCover, deleteUpload, saveCover, saveMmqr, saveProof } from "@/lib/uploads";
import { fetchViews, profileHasCode, refreshAutoViews, youtubeOwner } from "@/lib/views";
import { fetchVideo, resolveVideoUrl } from "@/lib/tiktok";
import { queryVideos } from "@/lib/tiktok-auth";
import { accessTokenFor } from "@/lib/tiktok-session";
import { finishPendingTikTok } from "@/lib/tiktok-link";
import { announceCampaign, esc, notify, notifyAdmins, notifyBrandNewClip, sendBudgetAlerts, SITE, tgBotLink, tgEnabled } from "@/lib/telegram";

// go = full-page navigation done by the browser (ActionForm), used after sign-in/sign-up instead of redirect()
export type FormState = { error?: string; ok?: string; go?: string };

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
  // Full page load (not a client-router redirect): iOS Chrome sometimes dropped the redirect after the cookie was
  // set, leaving the sign-up form under a signed-in header. location.replace also keeps the form out of history.
  return { go: role === "brand" ? "/brand/new" : "/dashboard/accounts" };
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
  return { go: tt ? `/dashboard/accounts?tt=${tt}` : "/dashboard" }; // full page load, see signUpAction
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
  const res = await guard(async () => {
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
  if (!res.error) {
    const c = db.getCampaign(n(f, "campaign_id"));
    if (c) notifyBrandNewClip(c.brand_id, c.id, c.title);
  }
  return res;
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

// ---------- Telegram alerts ----------
/** Clip + its campaign, for alert texts. */
function clipInfo(id: number) {
  const k = db.getClip(id);
  return k ? { k, title: esc(k.campaign_title ?? ""), brandId: db.getCampaign(k.campaign_id)?.brand_id } : null;
}
export async function connectTelegramAction(): Promise<FormState> {
  const u = await requireUser();
  if (!tgEnabled()) return { error: errText("tg_off", await getLang()) };
  const code = randomBytes(12).toString("hex");
  db.setTgCode(u.id, code);
  redirect(tgBotLink(code)); // opens the bot; its "Start" button sends /start <code> to our webhook
}
export async function toggleCampaignAlertsAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  db.setTgCampaigns(u.id, s(f, "on") === "1");
  revalidatePath("/dashboard/profile");
  return {};
}
export async function disconnectTelegramAction(): Promise<FormState> {
  const u = await requireUser();
  db.unlinkTg(u.id);
  revalidatePath("/dashboard/profile");
  return {};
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
  const res = await guard(() => db.requestWithdrawal(u.id, n(f, "amount")));
  if (!res.error) notifyAdmins(`🏧 ငွေထုတ်ရန် တောင်းဆိုမှု: <b>${mmk(n(f, "amount"), "ကျပ်")}</b> — ${esc(u.display_name)}\n${SITE}/admin`);
  return res;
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
    const method = s(f, "method") as DepositMethod;
    if (!DEPOSIT_METHODS.includes(method)) throw new Error("bad_input");
    db.checkDeposit(u.id, n(f, "campaign_id"), n(f, "amount"), s(f, "txn_ref"));
    const proof = await saveProof(f.get("proof"));
    db.createDeposit(u.id, n(f, "campaign_id"), n(f, "amount"), method, s(f, "txn_ref"), proof);
    notifyAdmins(`💰 ငွေဖြည့်မှု အသစ်: <b>${mmk(n(f, "amount"), "ကျပ်")}</b> (${method}) — ${esc(db.getCampaign(n(f, "campaign_id"))?.title ?? "")}\n${SITE}/admin`);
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
  const approve = s(f, "decision") === "approve";
  const res = await guard(() => db.reviewClip(n(f, "id"), u, approve, s(f, "reason")));
  const ci = res.error ? null : clipInfo(n(f, "id"));
  if (ci) {
    notify(
      ci.k.clipper_id,
      approve
        ? `✅ ကလစ် approve ဖြစ်ပါပြီ — <b>${ci.title}</b>\nView တက်လာတာနဲ့အမျှ ငွေဝင်ပါမယ်။\n${SITE}/dashboard`
        : `❌ ကလစ် ပယ်ချခံရပါတယ် — <b>${ci.title}</b>${s(f, "reason") ? `\nအကြောင်းပြချက်: ${esc(s(f, "reason"))}` : ""}\nမမှန်ဘူးထင်ရင် dashboard ကနေ appeal လုပ်လို့ရပါတယ်။\n${SITE}/dashboard`,
    );
    sendBudgetAlerts();
  }
  return res;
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
  const res = await guard(() => db.requestProof(n(f, "id"), u, s(f, "message")));
  const ci = res.error ? null : clipInfo(n(f, "id"));
  if (ci) notify(ci.k.clipper_id, `📎 <b>${ci.title}</b> အတွက် brand က proof တောင်းထားပါတယ်:\n${esc(s(f, "message"))}\n${SITE}/dashboard`);
  return res;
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
    const ci = clipInfo(n(f, "clip_id"));
    if (ci?.brandId) notify(ci.brandId, `📎 Clipper က proof ပို့လိုက်ပါပြီ — <b>${ci.title}</b>\n${SITE}/brand/campaigns/${ci.k.campaign_id}`);
  });
}

export async function appealAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser("clipper");
  const res = await guard(() => db.submitAppeal(u.id, n(f, "clip_id"), s(f, "text")));
  const ci = res.error ? null : clipInfo(n(f, "clip_id"));
  if (ci) notifyAdmins(`⚖️ Appeal အသစ် — <b>${ci.title}</b> (${esc(u.display_name)})\n${SITE}/admin`);
  return res;
}

export async function decideAppealAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser("admin");
  const overturn = s(f, "decision") === "overturn";
  const res = await guard(() => db.decideAppeal(n(f, "id"), u, overturn, s(f, "note")));
  const ci = res.error ? null : clipInfo(n(f, "id"));
  if (ci)
    notify(
      ci.k.clipper_id,
      overturn
        ? `✅ Appeal အောင်ပါတယ် — <b>${ci.title}</b> ကလစ်ကို ပြန် approve လုပ်ပေးပါပြီ။\n${SITE}/dashboard`
        : `⚖️ Appeal ပယ်ချခံရပါတယ် — <b>${ci.title}</b>${s(f, "note") ? `\n${esc(s(f, "note"))}` : ""}\n${SITE}/dashboard`,
    );
  if (ci) sendBudgetAlerts();
  return res;
}

export async function decideViewReportAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser("brand");
  const accept = s(f, "decision") === "accept";
  const before = db.getViewReportRow(n(f, "id"));
  const res = await guard(() => db.decideViewReport(n(f, "id"), u, accept, n(f, "views") || undefined));
  if (!res.error && before) {
    notify(
      before.clipper_id,
      accept
        ? `✅ View screenshot ကို လက်ခံပြီးပါပြီ — ${(n(f, "views") || before.views).toLocaleString()} views\n${SITE}/dashboard`
        : `❌ View screenshot ကို လက်မခံပါ။ မှန်ကန်တဲ့ analytics screenshot နဲ့ ထပ်တင်ပါ။\n${SITE}/dashboard`,
    );
    sendBudgetAlerts();
  }
  return res;
}

// ---------- admin ----------
async function requireAdmin() {
  const u = await currentUser();
  if (!u || u.role !== "admin") redirect("/");
  return u;
}

export async function decideDepositAction(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const approve = s(f, "decision") === "approve";
  const d = db.getDepositRow(n(f, "id"));
  const res = await guard(() => db.decideDeposit(n(f, "id"), approve, s(f, "note")));
  if (!res.error && d && approve) {
    // first deposit puts a draft campaign live: tell the clippers (once per campaign)
    const c = db.getCampaign(d.campaign_id);
    if (c?.status === "active") announceCampaign(c);
  }
  if (!res.error && d)
    notify(
      d.user_id,
      approve
        ? `✅ ငွေဖြည့်မှု <b>${mmk(d.amount, "ကျပ်")}</b> ကို အတည်ပြုပြီးပါပြီ — <b>${esc(d.title)}</b> run နေပါပြီ။\n${SITE}/brand/campaigns/${d.campaign_id}`
        : `❌ ငွေဖြည့်မှု <b>${mmk(d.amount, "ကျပ်")}</b> ကို အတည်မပြုနိုင်ပါ${s(f, "note") ? `: ${esc(s(f, "note"))}` : ""}\n${SITE}/brand/campaigns/${d.campaign_id}`,
    );
  return res;
}

export async function decideWithdrawalAction(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const paid = s(f, "decision") === "paid";
  const w = db.getWithdrawalRow(n(f, "id"));
  const res = await guard(() => db.decideWithdrawal(n(f, "id"), paid, s(f, "txn_ref"), s(f, "note")));
  if (!res.error && w)
    notify(
      w.user_id,
      paid
        ? `💸 <b>${mmk(w.amount, "ကျပ်")}</b> ကို လွှဲပေးပြီးပါပြီ${s(f, "txn_ref") ? ` (Ref: ${esc(s(f, "txn_ref"))})` : ""}။\n${SITE}/dashboard/wallet`
        : `❌ ငွေထုတ်မှု <b>${mmk(w.amount, "ကျပ်")}</b> မအောင်မြင်ပါ${s(f, "note") ? `: ${esc(s(f, "note"))}` : ""}\n${SITE}/dashboard/wallet`,
    );
  return res;
}

export async function decideAccountAction(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const verify = s(f, "decision") === "verify";
  const a = db.getSocialAccount(n(f, "id"));
  const res = await guard(() => db.setSocialStatus(n(f, "id"), verify ? "verified" : "rejected", "admin"));
  if (!res.error && a)
    notify(
      a.user_id,
      verify
        ? `✅ <b>@${esc(a.handle)}</b> ကို အတည်ပြုပြီးပါပြီ။ Campaign တွေမှာ ကလစ် စတင်လို့ရပါပြီ။\n${SITE}/campaigns`
        : `❌ <b>@${esc(a.handle)}</b> ကို အတည်မပြုနိုင်ပါ။ Bio code ကို ပြန်စစ်ပါ ဒါမှမဟုတ် TikTok နဲ့ login ဝင်ပါ။\n${SITE}/dashboard/accounts`,
    );
  return res;
}

// Payment setup: MMQR image + merchant name, and company details printed on brand receipts.
export async function savePaymentSettingsAction(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const res = await guard(async () => {
    if (s(f, "remove_mmqr") === "1") {
      await deleteUpload(db.getSetting("mmqr_file"));
      db.setSetting("mmqr_file", null);
      return;
    }
    const file = await saveMmqr(f.get("mmqr"));
    if (file) {
      await deleteUpload(db.getSetting("mmqr_file"));
      db.setSetting("mmqr_file", file);
    }
    db.setSetting("mmqr_name", s(f, "mmqr_name").slice(0, 80));
    db.setSetting("company_name", s(f, "company_name").slice(0, 120));
    db.setSetting("company_address", s(f, "company_address").slice(0, 300));
    db.setSetting("company_phone", s(f, "company_phone").slice(0, 40));
  });
  if (!res.error) revalidatePath("/admin/money");
  return res;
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
