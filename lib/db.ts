import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { randomBytes } from "node:crypto";
import path from "node:path";
import {
  grossFor,
  refundDue,
  splitDeposit,
  HOLD_DAYS,
  MIN_DEPOSIT,
  MIN_RATE,
  UGC_MIN_PRICE,
  UGC_DAILY,
  UGC_MAX_REVISIONS,
  CAMPAIGN_DAILY,
  CAMPAIGN_DAILY_NEW,
  isLocked,
  type CampaignKind,
  MIN_WITHDRAW,
  NEW_CLIPPER_CAP,
  NEW_CLIPPER_CLIPS,
  VIEW_DROP_FREEZE,
  VIEW_DROP_SETTLE,
  type PayMethod,
  type Platform,
  type DepositMethod,
} from "./config";
import { RISK_THRESHOLD, scoreRisk, type Snapshot } from "./fraud";
import { parseCaptionTags } from "./caption-tags";
export { campaignSources, missingCaptionTags, parseCaptionTags } from "./caption-tags";

// ---------- types ----------
export type Role = "clipper" | "brand" | "admin";

export type User = {
  id: number;
  username: string;
  display_name: string;
  role: Role;
  phone: string | null;
  payout_method: PayMethod | null;
  payout_account: string | null;
  payout_name: string | null;
  banned: number;
  created_at: string;
};
const USER_COLS =
  "id, username, display_name, role, phone, payout_method, payout_account, payout_name, banned, created_at";

export type SocialAccount = {
  id: number;
  user_id: number;
  platform: Platform;
  handle: string;
  profile_url: string;
  verify_code: string;
  status: "pending" | "verified" | "rejected";
  created_at: string;
  verified_via: string | null;
  open_id: string | null;
  display_name: string | null;
  avatar_url: string | null;
  platform_uid: string | null;
  follower_count: number | null;
  video_count: number | null;
};
// token columns are never selected into SocialAccount (they don't go near the UI)
const SOCIAL_COLS =
  "id, user_id, platform, handle, profile_url, verify_code, status, created_at, verified_via, open_id, display_name, avatar_url, platform_uid, follower_count, video_count";

export type CampaignStatus = "draft" | "active" | "paused" | "ended";
export type ContentMode = "any" | "specific";
export type Campaign = {
  id: number;
  brand_id: number;
  brand_name?: string;
  title: string;
  description: string;
  rules: string;
  source_url: string;
  content_mode: ContentMode;
  extra_sources: string; // more links after source_url, one per line
  caption_tags: string; // space-separated @tags / #hashtags required in the caption
  cover: string | null; // uploads/covers file name, or a "/…" public path (examples)
  platforms: string; // csv of Platform
  kind: CampaignKind; // clip = pay per 1K views; ugc = fixed price per approved video (stored in rate_per_1k)
  rate_per_1k: number; // ugc: price per video
  max_per_clip: number;
  min_views: number;
  budget: number; // gross MMK deposited
  fee: number; // platform cut
  pool: number; // budget - fee: what clippers can earn
  house: number; // part of the budget ShalClip paid from its own money (beta campaigns), no fee
  spent: number; // credited to clippers so far
  refunded: number;
  status: CampaignStatus;
  ends_at: string | null;
  created_at: string;
};

export type Deposit = {
  id: number;
  user_id: number;
  campaign_id: number;
  amount: number;
  method: DepositMethod | "house"; // house = ShalClip's own money (admin), no fee
  txn_ref: string;
  fee: number | null; // ShalClip's cut, set on approval (null on deposits approved before 2026-12-10)
  proof: string | null;
  status: "pending" | "approved" | "rejected";
  admin_note: string | null;
  created_at: string;
  decided_at: string | null;
  username?: string;
  campaign_title?: string;
  dup_ref?: number; // 1 when another deposit already used this transaction reference
};

export type ClipStatus = "pending" | "approved" | "rejected";
export type Clip = {
  id: number;
  campaign_id: number;
  clipper_id: number;
  social_account_id: number;
  url: string;
  platform: Platform;
  status: ClipStatus;
  views: number; // verified views
  base_views: number; // views it already had when submitted: not paid (-1 = first reading not taken yet)
  earned: number;
  reject_reason: string | null;
  created_at: string;
  last_checked_at: string | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  risk: number;
  flags: string;
  caption?: string | null;
  caption_tags?: string; // the campaign's required tags (joined in CLIP_SELECT)
  frozen: number;
  cleared_views: number;
  saves: number | null;
  followers: number | null;
  posted_at: string | null;
  peak_views: number;
  proof_status: "requested" | "submitted" | null;
  proof_request: string | null;
  proof_requested_at: string | null;
  proof_files: string | null;
  proof_note: string | null;
  appeal_status: "open" | "upheld" | "overturned" | null;
  appeal_text: string | null;
  appeal_at: string | null;
  appeal_note: string | null;
  appeal_decided_at: string | null;
  clipper_name?: string;
  clipper_banned?: number;
  handle?: string;
  campaign_title?: string;
};

export type ViewReport = {
  id: number;
  clip_id: number;
  views: number;
  source: "clipper" | "auto" | "admin";
  proof: string | null;
  status: "pending" | "accepted" | "rejected";
  created_at: string;
  likes: number | null;
  comments: number | null;
  url?: string;
  platform?: Platform;
  current_views?: number;
  clipper_name?: string;
  campaign_id?: number;
  campaign_title?: string;
};

export type Withdrawal = {
  id: number;
  user_id: number;
  amount: number;
  method: PayMethod;
  account: string;
  account_name: string;
  status: "pending" | "paid" | "rejected";
  txn_ref: string | null;
  admin_note: string | null;
  created_at: string;
  decided_at: string | null;
  username?: string;
  banned?: number;
  under_review?: number;
};

export type LedgerRow = {
  id: number;
  user_id: number;
  amount: number;
  kind: "earning" | "withdrawal" | "withdrawal_reversal" | "clawback";
  campaign_id: number | null;
  clip_id: number | null;
  note: string | null;
  created_at: string;
  available_at: string | null;
};

// ---------- connection ----------
const DATA_DIR = process.env.DATA_DIR ?? path.join(process.cwd(), "data");
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");

const g = globalThis as unknown as { __clipzayDb?: DatabaseSync };

function open(): DatabaseSync {
  mkdirSync(UPLOAD_DIR, { recursive: true });
  const db = new DatabaseSync(path.join(DATA_DIR, "clipzay.db"));
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      display_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('clipper','brand','admin')),
      phone TEXT,
      payout_method TEXT,
      payout_account TEXT,
      payout_name TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS social_accounts (
      id INTEGER PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      platform TEXT NOT NULL,
      handle TEXT NOT NULL COLLATE NOCASE,
      profile_url TEXT NOT NULL,
      verify_code TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (platform, handle)
    );
    CREATE TABLE IF NOT EXISTS campaigns (
      id INTEGER PRIMARY KEY,
      brand_id INTEGER NOT NULL REFERENCES users(id),
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      rules TEXT NOT NULL DEFAULT '',
      source_url TEXT NOT NULL,
      platforms TEXT NOT NULL,
      rate_per_1k INTEGER NOT NULL,
      max_per_clip INTEGER NOT NULL,
      min_views INTEGER NOT NULL DEFAULT 0,
      budget INTEGER NOT NULL DEFAULT 0,
      fee INTEGER NOT NULL DEFAULT 0,
      pool INTEGER NOT NULL DEFAULT 0,
      spent INTEGER NOT NULL DEFAULT 0,
      refunded INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'draft',
      ends_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      CHECK (spent <= pool)
    );
    CREATE TABLE IF NOT EXISTS deposits (
      id INTEGER PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id),
      campaign_id INTEGER NOT NULL REFERENCES campaigns(id),
      amount INTEGER NOT NULL,
      method TEXT NOT NULL,
      txn_ref TEXT NOT NULL,
      proof TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      admin_note TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      decided_at TEXT
    );
    CREATE TABLE IF NOT EXISTS clips (
      id INTEGER PRIMARY KEY,
      campaign_id INTEGER NOT NULL REFERENCES campaigns(id),
      clipper_id INTEGER NOT NULL REFERENCES users(id),
      social_account_id INTEGER NOT NULL REFERENCES social_accounts(id),
      url TEXT NOT NULL UNIQUE,
      platform TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      views INTEGER NOT NULL DEFAULT 0,
      earned INTEGER NOT NULL DEFAULT 0,
      reject_reason TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      last_checked_at TEXT
    );
    CREATE TABLE IF NOT EXISTS view_reports (
      id INTEGER PRIMARY KEY,
      clip_id INTEGER NOT NULL REFERENCES clips(id) ON DELETE CASCADE,
      views INTEGER NOT NULL,
      source TEXT NOT NULL,
      proof TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS ugc_videos (
      id INTEGER PRIMARY KEY,
      campaign_id INTEGER NOT NULL REFERENCES campaigns(id),
      creator_id INTEGER NOT NULL REFERENCES users(id),
      file TEXT NOT NULL UNIQUE,
      size INTEGER NOT NULL,
      note TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      reject_reason TEXT,
      earned INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      decided_at TEXT
    );
    CREATE INDEX IF NOT EXISTS ugc_campaign ON ugc_videos(campaign_id, status);
    CREATE TABLE IF NOT EXISTS ledger (
      id INTEGER PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id),
      amount INTEGER NOT NULL,
      kind TEXT NOT NULL,
      campaign_id INTEGER,
      clip_id INTEGER,
      withdrawal_id INTEGER,
      note TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS withdrawals (
      id INTEGER PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id),
      amount INTEGER NOT NULL,
      method TEXT NOT NULL,
      account TEXT NOT NULL,
      account_name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      txn_ref TEXT,
      admin_note TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      decided_at TEXT
    );
    CREATE TABLE IF NOT EXISTS view_snapshots (
      id INTEGER PRIMARY KEY,
      clip_id INTEGER NOT NULL REFERENCES clips(id) ON DELETE CASCADE,
      views INTEGER NOT NULL,
      likes INTEGER,
      comments INTEGER,
      at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    -- one row per "Continue with TikTok" click (OAuth state → who started it); payload = link data waiting for a
    -- sign-in when TikTok sent the person back to a different browser (iPhone: TikTok app → Safari). Lives ≤ 1 h.
    CREATE TABLE IF NOT EXISTS tiktok_pending (
      state TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      payload TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    -- admin-editable settings (payment QR, company details for receipts)
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS idx_clips_campaign ON clips(campaign_id);
    CREATE INDEX IF NOT EXISTS idx_clips_clipper ON clips(clipper_id);
    CREATE INDEX IF NOT EXISTS idx_ledger_user ON ledger(user_id);
    CREATE INDEX IF NOT EXISTS idx_snap_clip ON view_snapshots(clip_id);
  `);
  // additive migrations (safe to re-run)
  const addCol = (table: string, col: string, def: string) => {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
    if (!cols.some((c) => c.name === col)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
  };
  addCol("users", "banned", "INTEGER NOT NULL DEFAULT 0");
  addCol("users", "google_sub", "TEXT"); // "Continue with Google": Google's stable account id
  addCol("users", "email", "TEXT"); // verified email from Google (not shown publicly)
  db.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google ON users(google_sub) WHERE google_sub IS NOT NULL");
  addCol("clips", "likes", "INTEGER");
  addCol("clips", "comments", "INTEGER");
  addCol("clips", "shares", "INTEGER");
  addCol("clips", "risk", "INTEGER NOT NULL DEFAULT 0");
  addCol("clips", "flags", "TEXT NOT NULL DEFAULT ''");
  addCol("clips", "frozen", "INTEGER NOT NULL DEFAULT 0"); // 1 = payout paused for human review
  addCol("clips", "cleared_views", "INTEGER NOT NULL DEFAULT 0"); // views when a human last cleared it
  addCol("view_reports", "likes", "INTEGER");
  addCol("view_reports", "comments", "INTEGER");
  addCol("ledger", "available_at", "TEXT"); // earnings unlock after the hold period
  addCol("clips", "saves", "INTEGER");
  addCol("clips", "followers", "INTEGER"); // poster's follower count (TikTok)
  addCol("clips", "posted_at", "TEXT"); // when the video was posted (TikTok)
  addCol("clips", "peak_views", "INTEGER NOT NULL DEFAULT 0"); // highest reading ever (drop detection)
  addCol("view_snapshots", "followers", "INTEGER");
  // proof requests: reviewer asks the clipper for evidence (TikTok Studio analytics, Promote page…)
  addCol("clips", "proof_status", "TEXT"); // null | 'requested' | 'submitted'
  addCol("clips", "proof_request", "TEXT"); // what the reviewer asked for
  addCol("clips", "proof_requested_at", "TEXT");
  addCol("clips", "proof_files", "TEXT"); // comma-separated upload names
  addCol("clips", "proof_note", "TEXT"); // clipper's explanation
  // appeals: a clipper can contest a rejection once; an admin decides
  addCol("clips", "appeal_status", "TEXT"); // null | 'open' | 'upheld' | 'overturned'
  addCol("clips", "appeal_text", "TEXT");
  addCol("clips", "appeal_at", "TEXT");
  addCol("clips", "appeal_note", "TEXT"); // admin's answer
  addCol("clips", "appeal_decided_at", "TEXT");
  addCol("deposits", "fee", "INTEGER"); // ShalClip's cut, recorded when approved
  addCol("campaigns", "kind", "TEXT NOT NULL DEFAULT 'clip'"); // clip | ugc
  addCol("clips", "base_views", "INTEGER NOT NULL DEFAULT 0"); // views at submission (not paid); old clips count from 0
  addCol("ugc_videos", "change_note", "TEXT"); // what the brand asked the creator to fix
  addCol("ugc_videos", "revisions", "INTEGER NOT NULL DEFAULT 0"); // times the creator re-uploaded after a change request
  addCol("campaigns", "house", "INTEGER NOT NULL DEFAULT 0"); // ShalClip's own money in this campaign (beta), no fee
  // official TikTok login (Login Kit): ownership proven by TikTok itself; tokens are AES-GCM sealed
  addCol("social_accounts", "verified_via", "TEXT"); // 'bio' | 'admin' | 'tiktok_login'
  addCol("social_accounts", "open_id", "TEXT");
  addCol("social_accounts", "display_name", "TEXT");
  addCol("social_accounts", "avatar_url", "TEXT");
  addCol("social_accounts", "access_token", "TEXT");
  addCol("social_accounts", "refresh_token", "TEXT");
  addCol("social_accounts", "access_expires_at", "TEXT");
  // campaign content brief (2026-12-02): "any" = clip anything from the source(s); "specific" = only the linked videos
  addCol("campaigns", "content_mode", "TEXT NOT NULL DEFAULT 'any'");
  addCol("campaigns", "extra_sources", "TEXT NOT NULL DEFAULT ''"); // more links after source_url, one per line
  addCol("campaigns", "caption_tags", "TEXT NOT NULL DEFAULT ''"); // @tags / #hashtags clippers must put in the caption
  addCol("clips", "caption", "TEXT");
  addCol("campaigns", "cover", "TEXT");
  // Telegram alerts (2026-12-02): each user links their own chat with a one-time /start code
  addCol("users", "tg_chat_id", "TEXT");
  addCol("users", "tg_code", "TEXT");
  addCol("users", "tg_code_at", "TEXT");
  addCol("campaigns", "budget_alert", "INTEGER NOT NULL DEFAULT 0");
  addCol("users", "tg_campaigns", "INTEGER NOT NULL DEFAULT 1"); // clipper wants "new campaign" alerts (opt-out)
  addCol("campaigns", "announced", "INTEGER NOT NULL DEFAULT 0"); // "new campaign" alert already sent // 0 none · 1 "running low" sent · 2 "used up" sent // uploads/covers file name, or a /public path for the example campaigns // the video's caption when submitted (TikTok API / page)
  addCol("social_accounts", "refresh_expires_at", "TEXT");
  // TikTok's numeric user id, pinned at bio verification / first clip. Survives handle renames, so a
  // renamed-away handle can't be used to pass off the new owner's videos as ours.
  addCol("social_accounts", "platform_uid", "TEXT");
  addCol("social_accounts", "follower_count", "INTEGER"); // from TikTok Login (user.info.stats)
  addCol("social_accounts", "video_count", "INTEGER");
  db.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_social_open_id ON social_accounts(open_id) WHERE open_id IS NOT NULL");
  return db;
}

export function db(): DatabaseSync {
  if (!g.__clipzayDb) g.__clipzayDb = open();
  return g.__clipzayDb;
}

function all<T>(sql: string, ...p: SQLInputValue[]): T[] {
  return db().prepare(sql).all(...p) as T[];
}
function one<T>(sql: string, ...p: SQLInputValue[]): T | undefined {
  return db().prepare(sql).get(...p) as T | undefined;
}
function run(sql: string, ...p: SQLInputValue[]) {
  return db().prepare(sql).run(...p);
}

// Every money movement goes through here so a failure halfway rolls everything back.
// Re-entrant: an inner tx() joins the outer transaction (the outermost one commits or rolls back).
let txDepth = 0;
export function tx<T>(fn: () => T): T {
  if (txDepth > 0) return fn();
  const d = db();
  d.exec("BEGIN IMMEDIATE");
  txDepth++;
  try {
    const r = fn();
    d.exec("COMMIT");
    return r;
  } catch (e) {
    d.exec("ROLLBACK");
    throw e;
  } finally {
    txDepth--;
  }
}

class UserError extends Error {}
export { UserError };
function fail(msg: string): never {
  throw new UserError(msg);
}

// ---------- users & sessions ----------
export function createUser(input: {
  username: string;
  displayName: string;
  passwordHash: string;
  role: Role;
  phone?: string;
}): User {
  const r = run(
    "INSERT INTO users (username, display_name, password_hash, role, phone) VALUES (?,?,?,?,?)",
    input.username,
    input.displayName,
    input.passwordHash,
    input.role,
    input.phone ?? null,
  );
  return getUser(Number(r.lastInsertRowid))!;
}
export function getUser(id: number): User | undefined {
  return one<User>(`SELECT ${USER_COLS} FROM users WHERE id = ?`, id);
}
// ---- settings ----
export type SettingKey = "mmqr_file" | "mmqr_name" | "company_name" | "company_address" | "company_phone";
export function getSetting(key: SettingKey): string | null {
  return one<{ value: string }>("SELECT value FROM settings WHERE key = ?", key)?.value ?? null;
}
export function setSetting(key: SettingKey, value: string | null) {
  if (value === null || value === "") run("DELETE FROM settings WHERE key = ?", key);
  else run("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", key, value);
}

// ---- money overview (admin) ----
/**
 * Where every kyat sits. Deposited − refunded − paid out = what the ShalClip account should hold, split into:
 * brand money not spent yet, money owed to clippers (held + available + pending withdrawals), and ShalClip's fee.
 */
export function moneyOverview() {
  const c = one<{ budget: number; fee: number; pool: number; spent: number; refunded: number; house: number; unspent: number; refund_due: number; house_left: number }>(
    `SELECT COALESCE(SUM(budget),0) budget, COALESCE(SUM(fee),0) fee, COALESCE(SUM(pool),0) pool, COALESCE(SUM(spent),0) spent,
            COALESCE(SUM(refunded),0) refunded, COALESCE(SUM(house),0) house,
            COALESCE(SUM(CASE WHEN status = 'ended' THEN MAX(0, MIN(pool - house, pool - spent) - refunded) ELSE pool - spent - refunded END),0) unspent,
            COALESCE(SUM(CASE WHEN status = 'ended' THEN MAX(0, MIN(pool - house, pool - spent) - refunded) ELSE 0 END),0) refund_due,
            COALESCE(SUM(CASE WHEN status = 'ended' THEN pool - spent - refunded - MAX(0, MIN(pool - house, pool - spent) - refunded) ELSE 0 END),0) house_left
     FROM campaigns`,
  )!;
  const ledger = one<{ b: number; held: number }>(
    `SELECT COALESCE(SUM(amount),0) b,
            COALESCE(SUM(CASE WHEN amount > 0 AND available_at > datetime('now') THEN amount ELSE 0 END),0) held FROM ledger`,
  )!;
  const w = one<{ pending: number; pending_n: number; paid: number }>(
    `SELECT COALESCE(SUM(CASE WHEN status='pending' THEN amount END),0) pending, COUNT(CASE WHEN status='pending' THEN 1 END) pending_n,
            COALESCE(SUM(CASE WHEN status='paid' THEN amount END),0) paid FROM withdrawals`,
  )!;
  const pendingDeposits = one<{ n: number; total: number }>(
    "SELECT COUNT(*) n, COALESCE(SUM(amount),0) total FROM deposits WHERE status = 'pending'",
  )!;
  const clipperOwed = ledger.b + w.pending;
  return {
    deposited: c.budget - c.house, // what brands paid in
    house: c.house, // ShalClip's own money put into campaigns (beta), no fee
    houseLeft: c.house_left, // ShalClip's own money left in ended campaigns: back with ShalClip, not owed to anyone
    fee: c.fee,
    spent: c.spent,
    refunded: c.refunded,
    paidOut: w.paid,
    brandUnspent: c.unspent,
    refundDue: c.refund_due,
    clipperOwed,
    clipperHeld: ledger.held,
    pendingWithdrawals: w.pending,
    pendingWithdrawalCount: w.pending_n,
    pendingDeposits,
    shouldHold: c.budget - c.refunded - w.paid, // = fee + brandUnspent + houseLeft + clipperOwed (house money must sit in the account too)
  };
}
/** Pending withdrawals with the clipper's details, oldest first — the Friday payout sheet. */
export function payoutSheet() {
  return all<{ id: number; created_at: string; username: string; display_name: string; amount: number; method: string; account: string; account_name: string; banned: number }>(
    `SELECT w.id, w.created_at, u.username, u.display_name, w.amount, w.method, w.account, w.account_name, u.banned
     FROM withdrawals w JOIN users u ON u.id = w.user_id WHERE w.status = 'pending' ORDER BY w.id`,
  );
}
/** One approved deposit with everything a receipt needs; only for its brand (or an admin: brandId null). */
export function receiptFor(depositId: number, brandId: number | null) {
  const r = one<{ id: number; user_id: number; amount: number; fee: number | null; method: string; txn_ref: string; status: string; decided_at: string | null; created_at: string;
                  campaign_id: number; title: string; display_name: string; username: string; phone: string | null }>(
    `SELECT d.id, d.user_id, d.amount, d.fee, d.method, d.txn_ref, d.status, d.decided_at, d.created_at, d.campaign_id, c.title,
            u.display_name, u.username, u.phone
     FROM deposits d JOIN campaigns c ON c.id = d.campaign_id JOIN users u ON u.id = d.user_id WHERE d.id = ?`,
    depositId,
  );
  if (!r || r.status !== "approved" || r.method === "house" || (brandId !== null && r.user_id !== brandId)) return null;
  return r;
}

// ---- Telegram link ----
export function tgChatOf(userId: number): string | null {
  return one<{ tg_chat_id: string | null }>("SELECT tg_chat_id FROM users WHERE id = ?", userId)?.tg_chat_id ?? null;
}
export function setTgCode(userId: number, code: string) {
  run("UPDATE users SET tg_code = ?, tg_code_at = datetime('now') WHERE id = ?", code, userId);
}
/** /start <code> from Telegram: link that chat to the user who made the code (codes live 30 min, single use). */
export function linkTgByCode(code: string, chatId: string): { id: number; display_name: string } | null {
  const u = one<{ id: number; display_name: string }>(
    "SELECT id, display_name FROM users WHERE tg_code = ? AND tg_code_at >= datetime('now', '-30 minutes')",
    code,
  );
  if (!u) return null;
  run("UPDATE users SET tg_chat_id = ?, tg_code = NULL, tg_code_at = NULL WHERE id = ?", chatId, u.id);
  return u;
}
export function unlinkTg(userId: number) {
  run("UPDATE users SET tg_chat_id = NULL WHERE id = ?", userId);
}
/** The bot was blocked or the chat is gone: forget it everywhere. */
export function unlinkTgChat(chatId: string) {
  run("UPDATE users SET tg_chat_id = NULL WHERE tg_chat_id = ?", chatId);
}
/** Clippers who linked Telegram, aren't banned and still want "new campaign" alerts. */
export function campaignAlertChats(): string[] {
  return all<{ tg_chat_id: string }>(
    "SELECT tg_chat_id FROM users WHERE role = 'clipper' AND banned = 0 AND tg_chat_id IS NOT NULL AND tg_campaigns = 1",
  ).map((r) => r.tg_chat_id);
}
/** Claim the one-time "new campaign" broadcast. True only for the first caller (atomic). */
export function claimAnnouncement(campaignId: number): boolean {
  return run("UPDATE campaigns SET announced = 1 WHERE id = ? AND announced = 0 AND status = 'active'", campaignId).changes === 1;
}
export function setTgCampaigns(userId: number, on: boolean) {
  run("UPDATE users SET tg_campaigns = ? WHERE id = ?", on ? 1 : 0, userId);
}
export function setTgCampaignsByChat(chatId: string, on: boolean): number {
  return Number(run("UPDATE users SET tg_campaigns = ? WHERE tg_chat_id = ?", on ? 1 : 0, chatId).changes);
}
export function tgCampaignsOn(userId: number): boolean {
  return one<{ tg_campaigns: number }>("SELECT tg_campaigns FROM users WHERE id = ?", userId)?.tg_campaigns === 1;
}
export function tgAdminChats(usernames: string[]): string[] {
  if (!usernames.length) return [];
  return all<{ tg_chat_id: string; username: string }>("SELECT tg_chat_id, username FROM users WHERE role = 'admin' AND tg_chat_id IS NOT NULL")
    .filter((r) => usernames.includes(r.username.toLowerCase()))
    .map((r) => r.tg_chat_id);
}
/** Campaigns whose budget just crossed a line, marked so each alert goes out once (a new deposit resets it). */
export function takeBudgetAlerts(): { id: number; brand_id: number; title: string; kind: "low" | "out"; left: number }[] {
  const out: { id: number; brand_id: number; title: string; kind: "low" | "out"; left: number }[] = [];
  for (const c of all<{ id: number; brand_id: number; title: string; status: string; pool: number; spent: number; budget_alert: number }>(
    "SELECT id, brand_id, title, status, pool, spent, budget_alert FROM campaigns WHERE pool > 0 AND budget_alert < 2 AND status IN ('active','ended')",
  )) {
    const left = c.pool - c.spent;
    if (c.status === "ended" && c.spent > 0 && left < c.pool * 0.2) {
      run("UPDATE campaigns SET budget_alert = 2 WHERE id = ?", c.id);
      out.push({ id: c.id, brand_id: c.brand_id, title: c.title, kind: "out", left });
    } else if (c.status === "active" && c.budget_alert < 1 && left <= c.pool * 0.2) {
      run("UPDATE campaigns SET budget_alert = 1 WHERE id = ?", c.id);
      out.push({ id: c.id, brand_id: c.brand_id, title: c.title, kind: "low", left });
    }
  }
  return out;
}
export function getDepositRow(id: number) {
  return one<{ id: number; user_id: number; campaign_id: number; amount: number; status: string; title: string }>(
    "SELECT d.id, d.user_id, d.campaign_id, d.amount, d.status, c.title FROM deposits d JOIN campaigns c ON c.id = d.campaign_id WHERE d.id = ?",
    id,
  );
}
export function getWithdrawalRow(id: number) {
  return one<{ id: number; user_id: number; amount: number; status: string; admin_note: string | null }>(
    "SELECT id, user_id, amount, status, admin_note FROM withdrawals WHERE id = ?",
    id,
  );
}
export function getViewReportRow(id: number) {
  return one<{ id: number; clipper_id: number; clip_id: number; status: string; views: number }>(
    "SELECT r.id, k.clipper_id, r.clip_id, r.status, r.views FROM view_reports r JOIN clips k ON k.id = r.clip_id WHERE r.id = ?",
    id,
  );
}

export function getAuthByUsername(username: string) {
  return one<{ id: number; password_hash: string }>(
    "SELECT id, password_hash FROM users WHERE username = ?",
    username,
  );
}
export function updateProfile(userId: number, displayName: string, phone: string) {
  run("UPDATE users SET display_name = ?, phone = ? WHERE id = ?", displayName, phone || null, userId);
}
export function setPasswordHash(userId: number, hash: string) {
  run("UPDATE users SET password_hash = ? WHERE id = ?", hash, userId);
}
export function userIdByGoogle(sub: string): number | undefined {
  return one<{ id: number }>("SELECT id FROM users WHERE google_sub = ?", sub)?.id;
}
/** New account from a Google sign-in. Username comes from the email, made unique; no password (it can't be used to log in). */
export function createGoogleUser(input: { sub: string; email: string; name: string; role: "clipper" | "brand" }): number {
  return tx(() => {
    const existing = userIdByGoogle(input.sub);
    if (existing) return existing;
    let base = input.email.split("@")[0].toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 14);
    if (base.length < 3) base = `user${base}`;
    let username = base;
    for (let i = 0; getAuthByUsername(username) && i < 50; i++) username = `${base}${randomBytes(2).readUInt16BE() % 10000}`.slice(0, 20);
    if (getAuthByUsername(username)) fail("username_taken");
    const display = (input.name || base).slice(0, 40);
    const r = run(
      "INSERT INTO users (username, display_name, password_hash, role, google_sub, email) VALUES (?,?,?,?,?,?)",
      username, display.length >= 2 ? display : username, "!google", input.role, input.sub, input.email,
    );
    return Number(r.lastInsertRowid);
  });
}
export function setRole(userId: number, role: Role) {
  run("UPDATE users SET role = ? WHERE id = ?", role, userId);
}
/** A clipper or brand account may switch role only while it has no money or activity yet
 *  (no clips, campaigns, deposits, ledger rows or withdrawals) and is not banned. */
export function canSwitchRole(userId: number): boolean {
  const r = one<{ busy: number }>(
    `SELECT (SELECT COUNT(*) FROM clips WHERE clipper_id = ?) + (SELECT COUNT(*) FROM campaigns WHERE brand_id = ?)
          + (SELECT COUNT(*) FROM deposits WHERE user_id = ?) + (SELECT COUNT(*) FROM ledger WHERE user_id = ?)
          + (SELECT COUNT(*) FROM withdrawals WHERE user_id = ?) + (SELECT COUNT(*) FROM users WHERE id = ? AND banned = 1) AS busy`,
    userId, userId, userId, userId, userId, userId,
  );
  return r?.busy === 0;
}
export function switchRole(userId: number, to: "clipper" | "brand") {
  tx(() => {
    const u = getUser(userId);
    if (!u || (u.role !== "clipper" && u.role !== "brand") || u.role === to) fail("bad_input");
    if (!canSwitchRole(userId)) fail("role_locked");
    setRole(userId, to);
  });
}
// Normalise "09-791 234 567" / "+959791234567" to "09791234567" so the same wallet can't hide behind formatting.
function normAccount(a: string) {
  const d = a.replace(/\D/g, "");
  return d.startsWith("959") ? "0" + d.slice(2) : d;
}
export function updatePayout(userId: number, method: PayMethod, account: string, name: string) {
  // One KBZPay/Wave number = one person. Stops a farm of fake clipper accounts cashing out to one wallet.
  const others = all<{ payout_account: string }>(
    "SELECT payout_account FROM users WHERE id != ? AND payout_account IS NOT NULL",
    userId,
  );
  if (others.some((o) => normAccount(o.payout_account) === normAccount(account))) fail("payout_in_use");
  // ...and against every wallet another user was ever paid to (they may have changed their number since)
  const paidTo = all<{ account: string }>("SELECT DISTINCT account FROM withdrawals WHERE user_id != ?", userId);
  if (paidTo.some((o) => normAccount(o.account) === normAccount(account))) fail("payout_in_use");
  run(
    "UPDATE users SET payout_method = ?, payout_account = ?, payout_name = ? WHERE id = ?",
    method,
    account,
    name,
    userId,
  );
}
export function createSession(userId: number, days = 30): string {
  const token = randomBytes(32).toString("hex");
  run("DELETE FROM sessions WHERE expires_at <= datetime('now')");
  run(
    "INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', ?))",
    token,
    userId,
    `+${days} days`,
  );
  return token;
}
export function userBySession(token: string): User | undefined {
  return one<User>(
    `SELECT ${USER_COLS.split(", ").map((c) => `u.${c}`).join(", ")} FROM sessions s
     JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.expires_at > datetime('now')`,
    token,
  );
}
export function deleteSession(token: string) {
  run("DELETE FROM sessions WHERE token = ?", token);
}
export function deleteOtherSessions(userId: number, keepToken: string) {
  run("DELETE FROM sessions WHERE user_id = ? AND token != ?", userId, keepToken);
}

// ---------- social accounts ----------
/** How long an unverified handle claim blocks other users from claiming the same handle. */
const CLAIM_TTL_HOURS = 72;
export function addSocialAccount(userId: number, platform: Platform, handle: string, profileUrl: string) {
  const clean = handle.trim().replace(/^@/, "");
  if (!/^[\w.\-]{2,60}$/u.test(clean)) fail("bad_handle");
  tx(() => {
    const ex = one<{ id: number; user_id: number; status: string; stale: number }>(
      `SELECT id, user_id, status, created_at < datetime('now', ?) AS stale FROM social_accounts WHERE platform = ? AND handle = ?`,
      `-${CLAIM_TTL_HOURS} hours`,
      platform,
      clean,
    );
    if (ex) {
      // An unverified claim by someone else that sat for CLAIM_TTL_HOURS is released, so squatting a
      // handle can't lock its real owner out. Verified accounts, or ones with clips, are never released.
      const releasable =
        ex.user_id !== userId && ex.status !== "verified" && ex.stale && !one("SELECT 1 FROM clips WHERE social_account_id = ?", ex.id);
      if (!releasable) fail("handle_taken");
      run("DELETE FROM social_accounts WHERE id = ?", ex.id);
    }
    const code = `CZ-${randomBytes(3).toString("hex").toUpperCase()}`;
    run(
      "INSERT INTO social_accounts (user_id, platform, handle, profile_url, verify_code) VALUES (?,?,?,?,?)",
      userId,
      platform,
      clean,
      profileUrl,
      code,
    );
  });
}
export function listSocialAccounts(userId: number): SocialAccount[] {
  return all(`SELECT ${SOCIAL_COLS} FROM social_accounts WHERE user_id = ? ORDER BY id`, userId);
}
export function getSocialAccount(id: number): SocialAccount | undefined {
  return one(`SELECT ${SOCIAL_COLS} FROM social_accounts WHERE id = ?`, id);
}
export function setSocialStatus(id: number, status: SocialAccount["status"], via?: "bio" | "admin", uid?: string | null) {
  tx(() => {
    run(
      `UPDATE social_accounts SET status = ?, verified_via = CASE WHEN ? = 'verified' THEN ? ELSE verified_via END,
       platform_uid = COALESCE(?, platform_uid) WHERE id = ?`,
      status,
      status,
      via ?? null,
      uid ?? null,
      id,
    );
    // Revoking an account also pauses its approved clips until a human looks at them again.
    if (status === "rejected")
      run("UPDATE clips SET frozen = 1 WHERE social_account_id = ? AND status = 'approved'", id);
  });
}
/** Pin TikTok's user id to an account the first time we see it (trust on first use after verification). */
export function pinPlatformUid(id: number, uid: string) {
  run("UPDATE social_accounts SET platform_uid = ? WHERE id = ? AND platform_uid IS NULL", uid, id);
}

export type SealedTokens = {
  access: string; // sealed
  refresh: string; // sealed
  accessExpiresAt: string; // 'YYYY-MM-DD HH:MM:SS' UTC
  refreshExpiresAt: string;
};

// ---- TikTok OAuth attempts (see tiktok_pending) ----
export function savePendingTikTok(state: string, userId: number) {
  run("DELETE FROM tiktok_pending WHERE created_at < datetime('now', '-1 hour')");
  run("INSERT INTO tiktok_pending (state, user_id) VALUES (?, ?)", state, userId);
}
/** A fresh (≤ 15 min) attempt, or undefined. */
export function pendingTikTok(state: string): { user_id: number; payload: string | null } | undefined {
  if (!state) return undefined;
  return one("SELECT user_id, payload FROM tiktok_pending WHERE state = ? AND created_at >= datetime('now', '-15 minutes')", state);
}
export function setPendingTikTokPayload(state: string, payload: string) {
  run("UPDATE tiktok_pending SET payload = ? WHERE state = ? AND payload IS NULL", payload, state);
}
export function dropPendingTikTok(state: string) {
  run("DELETE FROM tiktok_pending WHERE state = ?", state);
}

/**
 * A clipper logged in with TikTok: TikTok itself proved they own @username.
 * - same TikTok account already linked to another ShalClip user → refuse
 * - someone else had only a PENDING claim on that handle (bio code) → the real owner wins
 * - this user's own pending/bio row for the handle → upgraded in place
 */
export function linkTikTokLogin(
  userId: number,
  t: {
    openId: string;
    username: string;
    displayName: string;
    avatarUrl: string | null;
    followers?: number | null;
    videos?: number | null;
    tokens: SealedTokens;
  },
) {
  tx(() => {
    const handle = t.username.toLowerCase();
    const byOpen = one<{ id: number; user_id: number }>("SELECT id, user_id FROM social_accounts WHERE open_id = ?", t.openId);
    if (byOpen && byOpen.user_id !== userId) fail("tiktok_linked_elsewhere");
    const byHandle = one<{ id: number; user_id: number; status: string }>(
      "SELECT id, user_id, status FROM social_accounts WHERE platform = 'tiktok' AND handle = ?",
      handle,
    );
    if (byHandle && byHandle.user_id !== userId) {
      if (byHandle.status === "verified" || one("SELECT 1 FROM clips WHERE social_account_id = ?", byHandle.id))
        fail("handle_taken");
      run("DELETE FROM social_accounts WHERE id = ?", byHandle.id); // squatted pending claim
    }
    if (byOpen && byHandle && byHandle.user_id === userId && byHandle.id !== byOpen.id) {
      // their own separate (bio) row for the handle the TikTok account now has → fold it into the login row
      if (one("SELECT 1 FROM clips WHERE social_account_id = ?", byHandle.id)) fail("handle_taken");
      run("DELETE FROM social_accounts WHERE id = ?", byHandle.id);
    }
    const target = byOpen?.id ?? (byHandle && byHandle.user_id === userId ? byHandle.id : undefined);
    const vals = [
      handle,
      `https://www.tiktok.com/@${handle}`,
      t.openId,
      t.displayName,
      t.avatarUrl,
      t.followers ?? null,
      t.videos ?? null,
      t.tokens.access,
      t.tokens.refresh,
      t.tokens.accessExpiresAt,
      t.tokens.refreshExpiresAt,
    ] as const;
    if (target) {
      run(
        `UPDATE social_accounts SET handle = ?, profile_url = ?, open_id = ?, display_name = ?, avatar_url = ?,
         follower_count = ?, video_count = ?, access_token = ?, refresh_token = ?, access_expires_at = ?, refresh_expires_at = ?,
         status = 'verified', verified_via = 'tiktok_login' WHERE id = ?`,
        ...vals,
        target,
      );
    } else {
      run(
        `INSERT INTO social_accounts (user_id, platform, handle, profile_url, open_id, display_name, avatar_url,
         follower_count, video_count, access_token, refresh_token, access_expires_at, refresh_expires_at, verify_code, status, verified_via)
         VALUES (?, 'tiktok', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'tiktok-login', 'verified', 'tiktok_login')`,
        userId,
        ...vals,
      );
    }
  });
}

export function getSealedTokens(accountId: number) {
  return one<{ access_token: string | null; refresh_token: string | null; access_expires_at: string | null; refresh_expires_at: string | null }>(
    "SELECT access_token, refresh_token, access_expires_at, refresh_expires_at FROM social_accounts WHERE id = ?",
    accountId,
  );
}
export function saveSealedTokens(accountId: number, t: SealedTokens) {
  run(
    "UPDATE social_accounts SET access_token = ?, refresh_token = ?, access_expires_at = ?, refresh_expires_at = ? WHERE id = ?",
    t.access,
    t.refresh,
    t.accessExpiresAt,
    t.refreshExpiresAt,
    accountId,
  );
}
/** Refresh token expired or revoked → drop tokens (account stays verified; views fall back to page reading). */
export function clearTokens(accountId: number) {
  run(
    "UPDATE social_accounts SET access_token = NULL, refresh_token = NULL, access_expires_at = NULL, refresh_expires_at = NULL WHERE id = ?",
    accountId,
  );
}
export function deleteSocialAccount(userId: number, id: number) {
  if (one("SELECT 1 FROM clips WHERE social_account_id = ?", id)) fail("account_has_clips");
  run("DELETE FROM social_accounts WHERE id = ? AND user_id = ?", id, userId);
}
export function pendingSocialAccounts() {
  return all<SocialAccount & { username: string }>(
    `SELECT ${SOCIAL_COLS.split(", ").map((c) => `s.${c}`).join(", ")}, u.username FROM social_accounts s JOIN users u ON u.id = s.user_id
     WHERE s.status = 'pending' ORDER BY s.id`,
  );
}

// ---------- campaigns ----------
export function createCampaign(
  brandId: number,
  c: {
    title: string;
    description: string;
    rules: string;
    sourceUrl: string;
    extraSources?: string[];
    contentMode?: ContentMode;
    captionTags?: string;
    cover?: string | null;
    platforms: Platform[];
    ratePer1k: number;
    maxPerClip: number;
    minViews: number;
    endsAt: string | null;
    kind?: CampaignKind;
  },
): number {
  const kind: CampaignKind = c.kind === "ugc" ? "ugc" : "clip";
  if (c.title.length < 4 || c.title.length > 90) fail("bad_title");
  if (c.description.length < 10) fail("bad_description");
  // UGC: creators film their own video, so a product/brand link is optional
  if (!(kind === "ugc" && !c.sourceUrl) && !/^https?:\/\/\S+$/.test(c.sourceUrl)) fail("bad_source");
  if (kind === "ugc") {
    if (!Number.isInteger(c.ratePer1k) || c.ratePer1k < UGC_MIN_PRICE) fail("bad_price");
    c = { ...c, maxPerClip: c.ratePer1k, minViews: 0, contentMode: "any", captionTags: "", platforms: c.platforms.length ? c.platforms : ["tiktok"] };
  }
  const extra = (c.extraSources ?? []).map((x) => x.trim()).filter(Boolean);
  if (extra.length > 3 || extra.some((x) => !/^https?:\/\/\S+$/.test(x) || x.length > 500)) fail("bad_source");
  const mode: ContentMode = c.contentMode === "specific" ? "specific" : "any";
  const tags = parseCaptionTags(c.captionTags ?? "").join(" ");
  if (c.platforms.length === 0) fail("pick_platform");
  if (!Number.isInteger(c.ratePer1k) || c.ratePer1k < MIN_RATE) fail("bad_rate");
  if (!Number.isInteger(c.maxPerClip) || c.maxPerClip < c.ratePer1k) fail("bad_cap");
  if (!Number.isInteger(c.minViews) || c.minViews < 0) fail("bad_min_views");
  const r = run(
    `INSERT INTO campaigns (brand_id, title, description, rules, source_url, extra_sources, content_mode, caption_tags, cover, platforms, rate_per_1k, max_per_clip, min_views, ends_at, kind)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    brandId,
    c.title,
    c.description,
    c.rules,
    c.sourceUrl,
    extra.join("\n"),
    mode,
    tags,
    c.cover ?? null,
    c.platforms.join(","),
    c.ratePer1k,
    c.maxPerClip,
    c.minViews,
    c.endsAt,
    kind,
  );
  return Number(r.lastInsertRowid);
}

const CAMPAIGN_SELECT = `SELECT c.*, u.display_name AS brand_name FROM campaigns c JOIN users u ON u.id = c.brand_id`;

/** True when this cover file belongs to a campaign (covers are public, but only real ones are served). */
export function isCampaignCover(name: string): boolean {
  return !!one("SELECT 1 FROM campaigns WHERE cover = ?", name);
}
export function getCampaign(id: number): Campaign | undefined {
  return one(`${CAMPAIGN_SELECT} WHERE c.id = ?`, id);
}
export function listActiveCampaigns(): Campaign[] {
  return all(`${CAMPAIGN_SELECT} WHERE c.status = 'active' ORDER BY (c.pool - c.spent) DESC`);
}
export function listBrandCampaigns(brandId: number): Campaign[] {
  return all(`${CAMPAIGN_SELECT} WHERE c.brand_id = ? ORDER BY c.id DESC`, brandId);
}
export function listAllCampaigns(): Campaign[] {
  return all(`${CAMPAIGN_SELECT} ORDER BY c.id DESC`);
}
export function setCampaignStatus(id: number, brandId: number | null, status: CampaignStatus) {
  const c = getCampaign(id);
  if (!c || (brandId !== null && c.brand_id !== brandId)) fail("not_found");
  if (c.status === "ended") fail("campaign_ended");
  if (status === "active" && c.pool - c.spent < c.rate_per_1k) fail("needs_funding");
  run("UPDATE campaigns SET status = ? WHERE id = ?", status, id);
}
/** Replace (or clear, with null) a campaign's cover. Returns the previous cover so the caller can delete its file. */
export function setCampaignCover(id: number, brandId: number | null, cover: string | null): string | null {
  const c = getCampaign(id);
  if (!c || (brandId !== null && c.brand_id !== brandId)) fail("not_found");
  run("UPDATE campaigns SET cover = ? WHERE id = ?", cover, id);
  return c.cover;
}
export function markRefunded(id: number) {
  tx(() => {
    const c = getCampaign(id);
    if (!c) fail("not_found");
    if (c.status !== "ended") fail("end_first");
    const due = refundDue(c);
    if (due <= 0) fail("nothing_due");
    run("UPDATE campaigns SET refunded = refunded + ? WHERE id = ?", due, id);
  });
}

// End campaigns whose deadline passed (called on page loads / cron).
export function expireCampaigns() {
  run(
    "UPDATE campaigns SET status = 'ended' WHERE status IN ('active','paused') AND ends_at IS NOT NULL AND ends_at < datetime('now')",
  );
}

// ---------- deposits (brand funds a campaign) ----------
/** ShalClip puts its own money into a campaign (beta, before brands pay): approved at once, no fee, no transfer slip.
 *  Recorded as a deposit by the admin (so it never shows in the brand's receipts) and counted in campaigns.house. */
export function houseFund(adminId: number, campaignId: number, amount: number, note: string): { activated: boolean } {
  return tx(() => {
    const c = getCampaign(campaignId);
    if (!c) fail("not_found");
    if (c.status === "ended") fail("campaign_ended");
    if (!Number.isInteger(amount) || amount < c.rate_per_1k || amount > 100_000_000) fail("bad_amount");
    run(
      `INSERT INTO deposits (user_id, campaign_id, amount, method, txn_ref, status, admin_note, fee, decided_at)
       VALUES (?, ?, ?, 'house', 'SHALCLIP', 'approved', ?, 0, datetime('now'))`,
      adminId,
      campaignId,
      amount,
      note || null,
    );
    run(
      `UPDATE campaigns SET budget = budget + ?, pool = pool + ?, house = house + ?,
       status = CASE WHEN status = 'draft' THEN 'active' ELSE status END, budget_alert = 0 WHERE id = ?`,
      amount,
      amount,
      amount,
      campaignId,
    );
    return { activated: c.status === "draft" };
  });
}
export function createDeposit(
  userId: number,
  campaignId: number,
  amount: number,
  method: DepositMethod,
  txnRef: string,
  proof: string | null,
) {
  checkDeposit(userId, campaignId, amount, txnRef);
  run(
    "INSERT INTO deposits (user_id, campaign_id, amount, method, txn_ref, proof) VALUES (?,?,?,?,?,?)",
    userId,
    campaignId,
    amount,
    method,
    txnRef.trim(),
    proof,
  );
}
/** Validation for a deposit, run BEFORE its payment slip is written to disk. */
export function checkDeposit(userId: number, campaignId: number, amount: number, txnRef: string) {
  const c = getCampaign(campaignId);
  if (!c || c.brand_id !== userId) fail("not_found");
  if (c.status === "ended") fail("campaign_ended");
  if (!Number.isInteger(amount) || amount < grossFor(MIN_DEPOSIT)) fail("min_deposit");
  if (txnRef.trim().length < 4) fail("need_txn_ref");
}
export function listDeposits(filter: { status?: string; userId?: number; campaignId?: number }): Deposit[] {
  const where: string[] = [];
  const p: SQLInputValue[] = [];
  if (filter.status) (where.push("d.status = ?"), p.push(filter.status));
  if (filter.userId) (where.push("d.user_id = ?"), p.push(filter.userId));
  if (filter.campaignId) (where.push("d.campaign_id = ?"), p.push(filter.campaignId));
  return all(
    `SELECT d.*, u.username, c.title AS campaign_title,
       EXISTS (SELECT 1 FROM deposits o WHERE o.id != d.id AND LOWER(TRIM(o.txn_ref)) = LOWER(TRIM(d.txn_ref))) AS dup_ref
     FROM deposits d
     JOIN users u ON u.id = d.user_id JOIN campaigns c ON c.id = d.campaign_id
     ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY d.id DESC`,
    ...p,
  );
}
export function decideDeposit(id: number, approve: boolean, note: string) {
  tx(() => {
    const d = one<Deposit>("SELECT * FROM deposits WHERE id = ?", id);
    if (!d || d.status !== "pending") fail("already_decided");
    run(
      "UPDATE deposits SET status = ?, admin_note = ?, decided_at = datetime('now') WHERE id = ?",
      approve ? "approved" : "rejected",
      note || null,
      id,
    );
    if (!approve) return;
    const { fee } = splitDeposit(d.amount);
    run("UPDATE deposits SET fee = ? WHERE id = ?", fee, id);
    run(
      `UPDATE campaigns SET budget = budget + ?, fee = fee + ?, pool = pool + ?,
       status = CASE WHEN status = 'draft' THEN 'active' ELSE status END, budget_alert = 0 WHERE id = ?`,
      d.amount,
      fee,
      d.amount - fee,
      d.campaign_id,
    );
  });
}

// ---------- UGC videos (creator uploads a file; the brand approves and pays a fixed price) ----------
export type UgcVideo = {
  id: number;
  campaign_id: number;
  creator_id: number;
  file: string;
  size: number;
  note: string | null;
  status: "pending" | "changes" | "approved" | "rejected"; // changes = brand asked for a fix, waiting for the creator
  reject_reason: string | null;
  change_note: string | null;
  revisions: number;
  earned: number;
  created_at: string;
  decided_at: string | null;
  creator_name?: string;
  username?: string;
  campaign_title?: string;
};
const UGC_SELECT = `SELECT v.*, u.display_name AS creator_name, u.username, c.title AS campaign_title
  FROM ugc_videos v JOIN users u ON u.id = v.creator_id JOIN campaigns c ON c.id = v.campaign_id`;

/** Can this creator upload a video to this campaign right now? (checked before the upload is accepted) */
export function checkUgcUpload(creatorId: number, campaignId: number): Campaign {
  const u = getUser(creatorId);
  if (!u || u.banned) fail("banned");
  const c = getCampaign(campaignId);
  if (!c || c.status !== "active") fail("campaign_not_active");
  if (c.kind !== "ugc") fail("not_found");
  if (c.pool - c.spent < c.rate_per_1k) fail("campaign_not_active");
  const today = one<{ n: number }>(
    "SELECT COUNT(*) AS n FROM ugc_videos WHERE creator_id = ? AND campaign_id = ? AND created_at > datetime('now','-1 day')",
    creatorId,
    campaignId,
  )!.n;
  if (today >= UGC_DAILY) fail("ugc_daily_limit");
  return c;
}
export function addUgcVideo(creatorId: number, campaignId: number, file: string, size: number, note: string): number {
  return tx(() => {
    checkUgcUpload(creatorId, campaignId);
    const r = run(
      "INSERT INTO ugc_videos (campaign_id, creator_id, file, size, note) VALUES (?,?,?,?,?)",
      campaignId,
      creatorId,
      file,
      size,
      note.slice(0, 500) || null,
    );
    return Number(r.lastInsertRowid);
  });
}
export function getUgcVideo(id: number): UgcVideo | undefined {
  return one(`${UGC_SELECT} WHERE v.id = ?`, id);
}
export function listUgcVideos(filter: { campaignId?: number; creatorId?: number; status?: string; brandId?: number }): UgcVideo[] {
  const where: string[] = [];
  const p: SQLInputValue[] = [];
  if (filter.campaignId) (where.push("v.campaign_id = ?"), p.push(filter.campaignId));
  if (filter.creatorId) (where.push("v.creator_id = ?"), p.push(filter.creatorId));
  if (filter.status) (where.push("v.status = ?"), p.push(filter.status));
  if (filter.brandId) (where.push("c.brand_id = ?"), p.push(filter.brandId));
  return all(`${UGC_SELECT} ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY v.id DESC LIMIT 200`, ...p);
}
/** Who may see a UGC file: the creator who uploaded it, the campaign's brand (and admins). */
export function ugcFileOwner(file: string): { creatorId: number; brandId: number; status: string; id: number } | undefined {
  return one(
    "SELECT v.id, v.creator_id AS creatorId, c.brand_id AS brandId, v.status FROM ugc_videos v JOIN campaigns c ON c.id = v.campaign_id WHERE v.file = ?",
    file,
  );
}
/** The creator may upload a fixed version of this video (the brand asked for changes). */
export function checkUgcReplace(creatorId: number, videoId: number): UgcVideo {
  const v = one<UgcVideo>("SELECT * FROM ugc_videos WHERE id = ?", videoId);
  if (!v || v.creator_id !== creatorId) fail("not_found");
  if (v.status !== "changes") fail("already_decided");
  const c = getCampaign(v.campaign_id);
  if (!c || c.status !== "active") fail("campaign_not_active");
  if (getUser(creatorId)?.banned) fail("banned");
  return v;
}
/** Swap in the fixed file; the video goes back to the brand for review. Returns the old file name (to delete). */
export function replaceUgcVideo(creatorId: number, videoId: number, file: string, size: number, note: string): string {
  return tx(() => {
    const v = checkUgcReplace(creatorId, videoId);
    run(
      "UPDATE ugc_videos SET file = ?, size = ?, note = COALESCE(?, note), status = 'pending', revisions = revisions + 1 WHERE id = ?",
      file,
      size,
      note.slice(0, 500) || null,
      videoId,
    );
    return v.file;
  });
}

/**
 * Brand (or admin) decides on a pending video:
 *   approve → the fixed price is credited to the creator (held like clip earnings)
 *   changes → the creator is asked to fix something and re-upload (up to UGC_MAX_REVISIONS times)
 *   reject  → nothing is paid; needs a reason
 */
export function decideUgc(id: number, reviewer: { id: number; role: Role }, decision: "approve" | "changes" | "reject", reason: string) {
  const approve = decision === "approve";
  tx(() => {
    const v = one<UgcVideo>("SELECT * FROM ugc_videos WHERE id = ?", id);
    if (!v) fail("not_found");
    const c = getCampaign(v.campaign_id)!;
    if (reviewer.role !== "admin" && c.brand_id !== reviewer.id) fail("not_found");
    if (v.status !== "pending") fail("already_decided");
    if (decision === "changes") {
      if (reason.trim().length < 3) fail("changes_note_required");
      if (v.revisions >= UGC_MAX_REVISIONS) fail("too_many_revisions");
      run("UPDATE ugc_videos SET status = 'changes', change_note = ? WHERE id = ?", reason.trim().slice(0, 500), id);
      return;
    }
    if (!approve) {
      if (reason.trim().length < 3) fail("reason_required");
      run("UPDATE ugc_videos SET status = 'rejected', reject_reason = ?, decided_at = datetime('now') WHERE id = ?", reason.trim().slice(0, 300), id);
      return;
    }
    const price = c.rate_per_1k;
    if (c.pool - c.spent < price) fail("needs_funding");
    run("UPDATE ugc_videos SET status = 'approved', earned = ?, decided_at = datetime('now') WHERE id = ?", price, id);
    run("UPDATE campaigns SET spent = spent + ? WHERE id = ?", price, c.id);
    run(
      `INSERT INTO ledger (user_id, amount, kind, campaign_id, note, available_at)
       VALUES (?,?,'earning',?,?, datetime('now', ?))`,
      v.creator_id,
      price,
      c.id,
      `UGC video #${id}`,
      `+${HOLD_DAYS} days`,
    );
    if (c.pool - (c.spent + price) < price) run("UPDATE campaigns SET status = 'ended' WHERE id = ?", c.id);
  });
}

// ---------- clips ----------
export type ClipMeta = {
  author?: string;
  authorUid?: string; // TikTok numeric user id of the video's author, when the page showed it
  postedAt?: Date;
  followers?: number | null;
  ownerUnchecked?: boolean;
  caption?: string;
};

export function submitClip(
  clipperId: number,
  campaignId: number,
  socialAccountId: number,
  url: string,
  platform: Platform,
  meta: ClipMeta = {},
) {
  tx(() => {
    if (getUser(clipperId)?.banned) fail("banned");
    const c = getCampaign(campaignId);
    if (!c || c.status !== "active") fail("campaign_not_active");
    if (c.kind === "ugc") fail("ugc_upload_only"); // UGC = upload the video file, not a posted link
    if (!c.platforms.split(",").includes(platform)) fail("platform_not_allowed");
    const acct = getSocialAccount(socialAccountId);
    if (!acct || acct.user_id !== clipperId) fail("not_found");
    if (acct.status !== "verified") fail("account_not_verified");
    if (acct.platform !== platform) fail("link_platform_mismatch");
    // TikTok links include the username — must be the clipper's own verified account.
    if (platform === "tiktok" && !url.toLowerCase().includes(`/@${acct.handle.toLowerCase()}/`)) fail("link_not_your_account");
    // When TikTok / YouTube told us who posted it, that must match too.
    const bare = (h: string) => h.trim().replace(/^@/, "").toLowerCase();
    if (meta.author && bare(meta.author) !== bare(acct.handle)) fail("link_not_your_account");
    // Handles can be renamed and re-taken by someone else; TikTok's user id can't. Once pinned, it must match.
    if (meta.authorUid && acct.platform_uid && meta.authorUid !== acct.platform_uid) fail("link_not_your_account");
    // Old videos can't be recycled into a new campaign: must be posted after the campaign was created.
    if (meta.postedAt && meta.postedAt.getTime() < Date.parse(c.created_at.replace(" ", "T") + "Z") - 3_600_000)
      fail("clip_too_old");
    if (one("SELECT 1 FROM clips WHERE url = ?", url)) fail("clip_duplicate");
    const today = one<{ n: number }>(
      "SELECT COUNT(*) AS n FROM clips WHERE clipper_id = ? AND created_at > datetime('now','-1 day')",
      clipperId,
    )!.n;
    if (today >= 30) fail("daily_limit");
    // per campaign: 3 a day until the clipper's first approved clip, then 5
    const inCampaign = one<{ n: number; today: number }>(
      "SELECT COUNT(*) AS n, COUNT(CASE WHEN created_at > datetime('now','-1 day') THEN 1 END) AS today FROM clips WHERE clipper_id = ? AND campaign_id = ?",
      clipperId,
      campaignId,
    )!;
    const proven = !!one("SELECT 1 FROM clips WHERE clipper_id = ? AND status = 'approved' LIMIT 1", clipperId);
    if (inCampaign.today >= (proven ? CAMPAIGN_DAILY : CAMPAIGN_DAILY_NEW)) fail(proven ? "campaign_daily_limit" : "campaign_daily_limit_new");
    // budget nearly spent: only clippers already in the campaign can add clips
    if (isLocked(c) && inCampaign.n === 0) fail("campaign_locked");
    run(
      "INSERT INTO clips (campaign_id, clipper_id, social_account_id, url, platform, posted_at, followers, caption, base_views) VALUES (?,?,?,?,?,?,?,?,-1)",
      campaignId,
      clipperId,
      socialAccountId,
      url,
      platform,
      meta.postedAt ? meta.postedAt.toISOString().replace("T", " ").slice(0, 19) : null,
      meta.followers ?? null,
      meta.caption?.slice(0, 2200) ?? null,
    );
    // Owner couldn't be read automatically (e.g. YouTube page blocked): keep a sticky flag so the
    // reviewer checks the channel by hand before approving.
    if (meta.ownerUnchecked) run("UPDATE clips SET flags = 'owner_unchecked' WHERE url = ?", url);
    if (meta.authorUid && !acct.platform_uid) pinPlatformUid(acct.id, meta.authorUid);
  });
}

const CLIP_SELECT = `SELECT k.*, u.display_name AS clipper_name, u.banned AS clipper_banned, s.handle, c.title AS campaign_title, c.caption_tags
  FROM clips k JOIN users u ON u.id = k.clipper_id JOIN social_accounts s ON s.id = k.social_account_id
  JOIN campaigns c ON c.id = k.campaign_id`;

export function getClip(id: number): Clip | undefined {
  return one(`${CLIP_SELECT} WHERE k.id = ?`, id);
}
export function listClipsByCampaign(campaignId: number): Clip[] {
  return all(`${CLIP_SELECT} WHERE k.campaign_id = ? ORDER BY k.views DESC, k.id DESC`, campaignId);
}
export function listClipsByClipper(clipperId: number): Clip[] {
  return all(`${CLIP_SELECT} WHERE k.clipper_id = ? ORDER BY k.id DESC`, clipperId);
}
export function listPendingClips(brandId?: number): Clip[] {
  return brandId
    ? all(`${CLIP_SELECT} WHERE k.status = 'pending' AND c.brand_id = ? ORDER BY k.id`, brandId)
    : all(`${CLIP_SELECT} WHERE k.status = 'pending' ORDER BY k.id`);
}
export function listFlaggedClips(brandId?: number): Clip[] {
  return brandId
    ? all(`${CLIP_SELECT} WHERE k.frozen = 1 AND k.status = 'approved' AND c.brand_id = ? ORDER BY k.risk DESC`, brandId)
    : all(`${CLIP_SELECT} WHERE k.frozen = 1 AND k.status = 'approved' ORDER BY k.risk DESC`);
}
export function listSnapshots(clipId: number): Snapshot[] {
  return all("SELECT views, likes, followers, at FROM view_snapshots WHERE clip_id = ? ORDER BY id", clipId);
}
/**
 * Clips to re-read every hour: live campaigns, PLUS any clip whose earnings are still inside the
 * hold window (even if its campaign already ended) — so views that drop before payout are caught.
 */
export function listAutoCheckableClips(): Clip[] {
  return all(
    `${CLIP_SELECT} WHERE k.status = 'approved' AND k.platform IN ('youtube','tiktok')
     AND (c.status = 'active' OR EXISTS (
       SELECT 1 FROM ledger l WHERE l.clip_id = k.id AND l.kind = 'earning' AND l.available_at > datetime('now', '-1 day')))
     ORDER BY COALESCE(k.last_checked_at, '') LIMIT 300`,
  );
}

/**
 * Trust ladder: a clipper's per-clip payout is capped (NEW_CLIPPER_CAP) until NEW_CLIPPER_CLIPS of their
 * clips have earned money that already passed the hold period without being reversed.
 */
export function clipperTrust(clipperId: number): { trusted: boolean; passed: number; need: number; cap: number } {
  const passed = one<{ n: number }>(
    `SELECT COUNT(DISTINCT k.id) AS n FROM clips k JOIN ledger l ON l.clip_id = k.id AND l.kind = 'earning'
     WHERE k.clipper_id = ? AND k.status = 'approved' AND k.earned > 0 AND l.available_at <= datetime('now')`,
    clipperId,
  )!.n;
  return { trusted: passed >= NEW_CLIPPER_CLIPS, passed, need: NEW_CLIPPER_CLIPS, cap: NEW_CLIPPER_CAP };
}

/**
 * Core payout rule — keeps clip.earned equal to what its CURRENT verified views are worth:
 *   target = min(cap, views/1000 × rate) once views ≥ min_views
 *   cap    = campaign's per-clip max, or the new-clipper cap until the clipper is trusted
 * Views up  → credit the difference (only while the campaign is live, the clip isn't frozen, and the pool has money).
 * Views down (TikTok removed views — typical of bought views) → claw back the excess, back into the campaign pool.
 */
function creditClip(clipId: number) {
  const k = one<Clip>("SELECT * FROM clips WHERE id = ?", clipId)!;
  if (k.status !== "approved") return;
  const c = one<Campaign>("SELECT * FROM campaigns WHERE id = ?", k.campaign_id)!;
  const trust = clipperTrust(k.clipper_id);
  // only views gained after submission count (base_views)
  const counted = Math.max(0, k.views - Math.max(0, k.base_views));
  const cap = trust.trusted ? c.max_per_clip : Math.min(c.max_per_clip, trust.cap);
  const target = counted >= c.min_views ? Math.min(cap, Math.floor((counted * c.rate_per_1k) / 1000)) : 0;

  if (target < k.earned) {
    // only claw back for real drops: views fell below what was already paid for
    const back = k.earned - target;
    run("UPDATE clips SET earned = earned - ? WHERE id = ?", back, clipId);
    run("UPDATE campaigns SET spent = spent - ? WHERE id = ?", back, c.id);
    run(
      "INSERT INTO ledger (user_id, amount, kind, campaign_id, clip_id, note) VALUES (?,?,'clawback',?,?,?)",
      k.clipper_id,
      -back,
      c.id,
      clipId,
      `Views dropped to ${k.views.toLocaleString()}`,
    );
    return;
  }

  if (k.frozen || c.status !== "active") return; // frozen = waiting for a human to check for fake views
  if (one<{ banned: number }>("SELECT banned FROM users WHERE id = ?", k.clipper_id)?.banned) return;
  let delta = target - k.earned;
  if (delta <= 0) return;
  delta = Math.min(delta, c.pool - c.spent);
  if (delta <= 0) return;
  run("UPDATE clips SET earned = earned + ? WHERE id = ?", delta, clipId);
  run("UPDATE campaigns SET spent = spent + ? WHERE id = ?", delta, c.id);
  run(
    `INSERT INTO ledger (user_id, amount, kind, campaign_id, clip_id, note, available_at)
     VALUES (?,?,'earning',?,?,?, datetime('now', ?))`,
    k.clipper_id,
    delta,
    c.id,
    clipId,
    `${k.views.toLocaleString()} views`,
    `+${HOLD_DAYS} days`,
  );
  if (c.pool - (c.spent + delta) < c.rate_per_1k) run("UPDATE campaigns SET status = 'ended' WHERE id = ?", c.id);
}

export function reviewClip(clipId: number, reviewer: { id: number; role: Role }, approve: boolean, reason: string) {
  tx(() => {
    const k = getClip(clipId);
    if (!k) fail("not_found");
    const c = getCampaign(k.campaign_id)!;
    if (reviewer.role !== "admin" && c.brand_id !== reviewer.id) fail("not_found");
    if (k.status !== "pending") fail("already_decided");
    if (!approve && reason.trim().length < 3) fail("reason_required"); // every rejection says why (appeals need it)
    run(
      "UPDATE clips SET status = ?, reject_reason = ? WHERE id = ?",
      approve ? "approved" : "rejected",
      approve ? null : reason.trim().slice(0, 300),
      clipId,
    );
    if (approve) creditClip(clipId);
  });
}

export type Engagement = {
  likes: number | null;
  comments: number | null;
  shares?: number | null;
  saves?: number | null;
  followers?: number | null;
};

/**
 * New verified reading for a clip. Views only ever go up (a lower reading = flaky scrape, ignored).
 * Every reading is snapshotted so the view curve can be checked for bought-view spikes,
 * then the clip is re-scored; a high score freezes payouts until a human clears it.
 */
export function setVerifiedViews(clipId: number, views: number, eng?: Engagement) {
  tx(() => {
    const k = one<Clip>("SELECT * FROM clips WHERE id = ?", clipId);
    if (!k) fail("not_found");
    if (!Number.isFinite(views) || views < 0) return;
    run("UPDATE clips SET last_checked_at = datetime('now') WHERE id = ?", clipId);
    if (eng) {
      run(
        `UPDATE clips SET likes = COALESCE(?, likes), comments = COALESCE(?, comments), shares = COALESCE(?, shares),
         saves = COALESCE(?, saves), followers = COALESCE(?, followers) WHERE id = ?`,
        eng.likes,
        eng.comments,
        eng.shares ?? null,
        eng.saves ?? null,
        eng.followers ?? null,
        clipId,
      );
    }
    // Views can now go DOWN: small wobbles (<3%) are ignored, real drops are accepted and settled.
    let newViews = views;
    if (views < k.views && views > k.views * (1 - VIEW_DROP_SETTLE)) newViews = k.views;
    if (newViews === k.views && !eng) return;
    const peak = Math.max(k.peak_views, k.views, newViews);
    run("UPDATE clips SET views = ?, peak_views = ? WHERE id = ?", newViews, peak, clipId);
    // First reading = the views it had when submitted; those aren't paid. If the first reading only comes much
    // later (link couldn't be read at submit), count from 0 rather than eat the clipper's real views.
    if (k.base_views < 0) {
      const fresh = Date.now() - Date.parse(k.created_at.replace(" ", "T") + "Z") < 2 * 3_600_000;
      run("UPDATE clips SET base_views = ? WHERE id = ?", fresh ? newViews : 0, clipId);
    }
    run(
      "INSERT INTO view_snapshots (clip_id, views, likes, comments, followers) VALUES (?,?,?,?,?)",
      clipId,
      newViews,
      eng?.likes ?? null,
      eng?.comments ?? null,
      eng?.followers ?? null,
    );
    rescore(clipId);
    if (newViews < peak * (1 - VIEW_DROP_FREEZE)) {
      // big drop from the peak → TikTok purged views; freeze until a human looks
      const kk = one<Clip>("SELECT flags FROM clips WHERE id = ?", clipId)!;
      const flags = new Set(kk.flags.split(",").filter(Boolean));
      flags.add("views_dropped");
      run("UPDATE clips SET frozen = 1, risk = MAX(risk, ?), flags = ? WHERE id = ?", RISK_THRESHOLD, [...flags].join(","), clipId);
    }
    creditClip(clipId);
  });
}

function rescore(clipId: number) {
  const k = one<Clip>("SELECT * FROM clips WHERE id = ?", clipId)!;
  const c = one<Campaign>("SELECT * FROM campaigns WHERE id = ?", k.campaign_id)!;
  const r = scoreRisk({
    platform: k.platform,
    views: k.views,
    likes: k.likes,
    comments: k.comments,
    shares: k.shares,
    saves: k.saves,
    followers: k.followers,
    snapshots: listSnapshots(clipId),
    capViews: Math.ceil((c.max_per_clip * 1000) / c.rate_per_1k),
  });
  // Once a human cleared a clip, only re-freeze if views more than doubled since.
  const recheck = k.cleared_views === 0 || k.views > k.cleared_views * 2;
  const frozen = k.frozen || (recheck && r.score >= RISK_THRESHOLD) ? 1 : 0;
  // flags set outside the score (deleted video, purged views) stay until a human clears them
  const sticky = k.flags.split(",").filter((f) => f === "video_unavailable" || f === "views_dropped");
  // "owner_unchecked" is a reviewer note (channel not auto-verified) — kept, but doesn't raise risk
  const notes = k.flags.split(",").filter((f) => f === "owner_unchecked");
  const flags = [...new Set([...r.flags, ...sticky, ...notes])];
  const risk = sticky.length ? Math.max(r.score, RISK_THRESHOLD) : r.score;
  run("UPDATE clips SET risk = ?, flags = ?, frozen = ? WHERE id = ?", risk, flags.join(","), frozen, clipId);
}

// Video deleted or made private after it was submitted (classic move after bought views get noticed).
export function markUnavailable(clipId: number) {
  tx(() => {
    const k = one<Clip>("SELECT * FROM clips WHERE id = ?", clipId);
    if (!k || k.status !== "approved") return;
    const flags = new Set(k.flags.split(",").filter(Boolean));
    flags.add("video_unavailable");
    run(
      "UPDATE clips SET frozen = 1, risk = MAX(risk, ?), flags = ?, last_checked_at = datetime('now') WHERE id = ?",
      RISK_THRESHOLD,
      [...flags].join(","),
      clipId,
    );
  });
}

// Human looked at a flagged clip and believes the views are real → unfreeze and pay.
export function clearFlag(clipId: number, reviewer: { id: number; role: Role }) {
  tx(() => {
    const k = getClip(clipId);
    if (!k) fail("not_found");
    if (reviewer.role !== "admin" && getCampaign(k.campaign_id)!.brand_id !== reviewer.id) fail("not_found");
    if (k.status !== "approved") fail("not_flagged");
    // reviewer accepted the current numbers: they become the new baseline for drop detection
    run(
      `UPDATE clips SET frozen = 0, cleared_views = views, peak_views = views, proof_status = NULL,
       flags = TRIM(REPLACE(REPLACE(REPLACE(flags, 'views_dropped', ''), 'video_unavailable', ''), ',,', ','), ',') WHERE id = ?`,
      clipId,
    );
    creditClip(clipId);
  });
}

/**
 * Confirmed fake views: reject the clip, claw back everything it earned (money returns to the
 * campaign pool), optionally ban the clipper. If they already withdrew it, their balance goes
 * negative and is recovered from future earnings.
 */
export function markFraud(clipId: number, reviewer: { id: number; role: Role }, ban: boolean) {
  tx(() => {
    const k = getClip(clipId);
    if (!k) fail("not_found");
    const c = getCampaign(k.campaign_id)!;
    if (reviewer.role !== "admin" && c.brand_id !== reviewer.id) fail("not_found");
    if (reviewer.role !== "admin") {
      // Brands may only confirm fake views on a clip that is under review (approved + frozen), and
      // never re-open a clip a ShalClip admin already decided on appeal — the admin's decision is final.
      if (k.appeal_status === "overturned" || k.appeal_status === "upheld") fail("appeal_decided");
      if (k.status !== "approved" || !k.frozen) fail("not_flagged");
    }
    if (k.earned > 0) {
      run(
        "INSERT INTO ledger (user_id, amount, kind, campaign_id, clip_id, note) VALUES (?,?,'clawback',?,?,?)",
        k.clipper_id,
        -k.earned,
        c.id,
        clipId,
        "Fake views — earnings reversed",
      );
      run("UPDATE campaigns SET spent = spent - ? WHERE id = ?", k.earned, c.id);
    }
    run(
      "UPDATE clips SET status = 'rejected', earned = 0, frozen = 0, reject_reason = 'Fake / bought views' WHERE id = ?",
      clipId,
    );
    if (ban && reviewer.role === "admin") {
      run("UPDATE users SET banned = 1 WHERE id = ?", k.clipper_id);
      // a banned clipper's other pending clips are rejected too
      run(
        "UPDATE clips SET status = 'rejected', reject_reason = 'Account banned' WHERE clipper_id = ? AND status = 'pending'",
        k.clipper_id,
      );
      // ...and their approved clips stop earning and go back to review (brand/admin clear or reject each)
      run("UPDATE clips SET frozen = 1 WHERE clipper_id = ? AND status = 'approved'", k.clipper_id);
    }
  });
}

// ---------- view reports (screenshot fallback when TikTok can't be read automatically, or disputes) ----------
export function createViewReport(
  clipperId: number,
  clipId: number,
  views: number,
  likes: number,
  comments: number,
  proof: string | null,
) {
  checkViewReport(clipperId, clipId, views, likes, comments);
  if (!proof) fail("need_proof");
  run(
    "INSERT INTO view_reports (clip_id, views, likes, comments, source, proof) VALUES (?,?,?,?,'clipper',?)",
    clipId,
    views,
    likes,
    comments,
    proof,
  );
}
/** Validation for a view report, run BEFORE its screenshot is written to disk. */
export function checkViewReport(clipperId: number, clipId: number, views: number, likes: number, comments: number) {
  const k = getClip(clipId);
  if (!k || k.clipper_id !== clipperId) fail("not_found");
  if (k.status === "rejected") fail("clip_rejected");
  if (!Number.isInteger(views) || views <= k.views) fail("views_must_increase");
  if (!Number.isInteger(likes) || likes < 0 || !Number.isInteger(comments) || comments < 0) fail("need_engagement");
  if (one("SELECT 1 FROM view_reports WHERE clip_id = ? AND status = 'pending'", clipId)) fail("report_pending");
}
export function listPendingViewReports(brandId?: number): ViewReport[] {
  return all(
    `SELECT r.*, k.url, k.platform, k.views AS current_views, u.display_name AS clipper_name,
            c.id AS campaign_id, c.title AS campaign_title
     FROM view_reports r JOIN clips k ON k.id = r.clip_id JOIN users u ON u.id = k.clipper_id
     JOIN campaigns c ON c.id = k.campaign_id
     WHERE r.status = 'pending' ${brandId ? "AND c.brand_id = ?" : ""} ORDER BY r.id`,
    ...(brandId ? [brandId] : []),
  );
}
export function decideViewReport(id: number, reviewer: { id: number; role: Role }, accept: boolean, overrideViews?: number) {
  tx(() => {
    const r = one<ViewReport>("SELECT * FROM view_reports WHERE id = ?", id);
    if (!r || r.status !== "pending") fail("already_decided");
    const k = getClip(r.clip_id)!;
    const c = getCampaign(k.campaign_id)!;
    if (reviewer.role !== "admin" && c.brand_id !== reviewer.id) fail("not_found");
    if (accept && k.status === "rejected") fail("clip_rejected");
    // a corrected number must sit between what we already count and what the clipper reported
    const views = overrideViews && overrideViews > 0 ? overrideViews : r.views;
    if (accept && (views < k.views || views > r.views)) fail("override_range");
    run("UPDATE view_reports SET status = ? WHERE id = ?", accept ? "accepted" : "rejected", id);
    if (accept) setVerifiedViews(r.clip_id, views, { likes: r.likes, comments: r.comments });
  });
}
// ---------- proof requests (manual review of suspicious clips) ----------
export function requestProof(clipId: number, reviewer: { id: number; role: Role }, message: string) {
  const k = getClip(clipId);
  if (!k) fail("not_found");
  if (reviewer.role !== "admin" && getCampaign(k.campaign_id)!.brand_id !== reviewer.id) fail("not_found");
  if (message.trim().length < 5) fail("bad_input");
  // Proof is only asked for on paid (approved) clips; a pending clip is simply approved or rejected.
  if (k.status !== "approved") fail("not_approved");
  // An admin's appeal decision is final for the brand — it can't re-freeze that clip (admins still can).
  if (reviewer.role !== "admin" && (k.appeal_status === "overturned" || k.appeal_status === "upheld")) fail("appeal_decided");
  // Don't wipe a request the clipper is still answering.
  if (k.proof_status === "requested") fail("proof_pending");
  run(
    `UPDATE clips SET proof_status = 'requested', proof_request = ?, proof_requested_at = datetime('now'),
     proof_files = NULL, proof_note = NULL, frozen = CASE WHEN status = 'approved' THEN 1 ELSE frozen END WHERE id = ?`,
    message.trim().slice(0, 600),
    clipId,
  );
}
/** Validation for a proof answer, run BEFORE any file is written to disk. */
export function checkSubmitProof(clipperId: number, clipId: number) {
  const k = getClip(clipId);
  if (!k || k.clipper_id !== clipperId) fail("not_found");
  if (k.status !== "approved" || k.proof_status !== "requested") fail("already_decided");
}
export function submitProof(clipperId: number, clipId: number, files: string[], note: string) {
  checkSubmitProof(clipperId, clipId);
  if (!files.length) fail("need_proof");
  run(
    "UPDATE clips SET proof_status = 'submitted', proof_files = ?, proof_note = ? WHERE id = ?",
    files.join(","),
    note.trim().slice(0, 1000) || null,
    clipId,
  );
}
// ---------- appeals (clipper contests a rejection; only an admin decides) ----------
export function submitAppeal(clipperId: number, clipId: number, text: string) {
  const k = getClip(clipId);
  if (!k || k.clipper_id !== clipperId) fail("not_found");
  if (k.status !== "rejected") fail("already_decided");
  if (k.appeal_status) fail("appeal_used");
  if (text.trim().length < 10) fail("appeal_short");
  run(
    "UPDATE clips SET appeal_status = 'open', appeal_text = ?, appeal_at = datetime('now') WHERE id = ?",
    text.trim().slice(0, 1000),
    clipId,
  );
}
export function listOpenAppeals(): Clip[] {
  return all(`${CLIP_SELECT} WHERE k.appeal_status = 'open' ORDER BY k.appeal_at`);
}
/**
 * Overturn = the clip becomes approved and is credited for its current views (if the campaign is still live).
 * Uphold = the rejection stays. Either way the clipper sees the admin's note. Bans are lifted separately.
 */
export function decideAppeal(clipId: number, admin: { id: number; role: Role }, overturn: boolean, note: string) {
  if (admin.role !== "admin") fail("not_found");
  tx(() => {
    const k = getClip(clipId);
    if (!k || k.appeal_status !== "open") fail("already_decided");
    run(
      `UPDATE clips SET appeal_status = ?, appeal_note = ?, appeal_decided_at = datetime('now'),
       status = CASE WHEN ? THEN 'approved' ELSE status END,
       reject_reason = CASE WHEN ? THEN NULL ELSE reject_reason END,
       frozen = 0, cleared_views = CASE WHEN ? THEN views ELSE cleared_views END,
       proof_status = CASE WHEN ? THEN NULL ELSE proof_status END
       WHERE id = ?`,
      overturn ? "overturned" : "upheld",
      note.trim().slice(0, 600) || null,
      overturn ? 1 : 0,
      overturn ? 1 : 0,
      overturn ? 1 : 0,
      overturn ? 1 : 0,
      clipId,
    );
    if (overturn) creditClip(clipId);
  });
}

/** Clipper's clips that are paused for review (and whether proof is being asked for). */
export function listClipsUnderReview(clipperId: number): Clip[] {
  return all(
    `${CLIP_SELECT} WHERE k.clipper_id = ? AND k.status = 'approved' AND (k.frozen = 1 OR k.proof_status = 'requested')
     ORDER BY k.proof_status = 'requested' DESC, k.id DESC`,
    clipperId,
  );
}

export function proofOwner(file: string): { clipperId?: number; brandId?: number } | undefined {
  const pf = one<{ clipper_id: number; brand_id: number }>(
    `SELECT k.clipper_id, c.brand_id FROM clips k JOIN campaigns c ON c.id = k.campaign_id
     WHERE ',' || k.proof_files || ',' LIKE '%,' || ? || ',%'`,
    file,
  );
  if (pf) return { clipperId: pf.clipper_id, brandId: pf.brand_id };
  const vr = one<{ clipper_id: number; brand_id: number }>(
    `SELECT k.clipper_id, c.brand_id FROM view_reports r JOIN clips k ON k.id = r.clip_id
     JOIN campaigns c ON c.id = k.campaign_id WHERE r.proof = ?`,
    file,
  );
  if (vr) return { clipperId: vr.clipper_id, brandId: vr.brand_id };
  const dep = one<{ user_id: number }>("SELECT user_id FROM deposits WHERE proof = ?", file);
  if (dep) return { brandId: dep.user_id };
  return undefined;
}

// ---------- wallet ----------
// Total balance including earnings still in the hold period.
export function balance(userId: number): number {
  return one<{ b: number }>("SELECT COALESCE(SUM(amount),0) AS b FROM ledger WHERE user_id = ?", userId)!.b;
}
// What can be withdrawn now: unlocked earnings minus every debit (debits count immediately).
export function availableBalance(userId: number): number {
  return one<{ b: number }>(
    `SELECT COALESCE(SUM(amount),0) AS b FROM ledger WHERE user_id = ?
     AND (amount < 0 OR available_at IS NULL OR available_at <= datetime('now'))`,
    userId,
  )!.b;
}
/** Available balance minus what is earned by clips currently frozen for review. */
export function withdrawableBalance(userId: number): number {
  const frozen = one<{ e: number }>(
    "SELECT COALESCE(SUM(earned),0) AS e FROM clips WHERE clipper_id = ? AND status = 'approved' AND frozen = 1",
    userId,
  )!.e;
  return availableBalance(userId) - frozen;
}
export function heldEarnings(userId: number): { amount: number; next: string | null } {
  return one<{ amount: number; next: string | null }>(
    `SELECT COALESCE(SUM(amount),0) AS amount, MIN(available_at) AS next FROM ledger
     WHERE user_id = ? AND amount > 0 AND available_at > datetime('now')`,
    userId,
  )!;
}
export function ledger(userId: number): LedgerRow[] {
  return all("SELECT * FROM ledger WHERE user_id = ? ORDER BY id DESC LIMIT 100", userId);
}
export function requestWithdrawal(userId: number, amount: number) {
  tx(() => {
    const u = getUser(userId)!;
    if (u.banned) fail("banned");
    if (!u.payout_method || !u.payout_account || !u.payout_name) fail("set_payout_first");
    if (!Number.isInteger(amount) || amount < MIN_WITHDRAW) fail("min_withdraw");
    if (amount > availableBalance(userId)) fail("insufficient");
    // Earnings of clips frozen for a fake-view review stay held until a human decides; the rest of the
    // wallet can still be withdrawn (one brand's freeze can't lock a clipper's whole balance).
    if (amount > withdrawableBalance(userId)) fail("under_review");
    if (one("SELECT 1 FROM withdrawals WHERE user_id = ? AND status = 'pending'", userId)) fail("withdraw_pending");
    const r = run(
      "INSERT INTO withdrawals (user_id, amount, method, account, account_name) VALUES (?,?,?,?,?)",
      userId,
      amount,
      u.payout_method,
      u.payout_account,
      u.payout_name,
    );
    // Hold the money immediately so it can't be withdrawn twice.
    run(
      "INSERT INTO ledger (user_id, amount, kind, withdrawal_id, note) VALUES (?,?,'withdrawal',?,?)",
      userId,
      -amount,
      Number(r.lastInsertRowid),
      "Withdrawal requested",
    );
  });
}
export function listWithdrawals(filter: { status?: string; userId?: number }): Withdrawal[] {
  const where: string[] = [];
  const p: SQLInputValue[] = [];
  if (filter.status) (where.push("w.status = ?"), p.push(filter.status));
  if (filter.userId) (where.push("w.user_id = ?"), p.push(filter.userId));
  return all(
    `SELECT w.*, u.username, u.banned,
       EXISTS (SELECT 1 FROM clips k WHERE k.clipper_id = w.user_id AND k.status = 'approved' AND k.frozen = 1) AS under_review
     FROM withdrawals w JOIN users u ON u.id = w.user_id
     ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY w.id DESC LIMIT 200`,
    ...p,
  );
}
export function decideWithdrawal(id: number, paid: boolean, txnRef: string, note: string) {
  tx(() => {
    const w = one<Withdrawal>("SELECT * FROM withdrawals WHERE id = ?", id);
    if (!w || w.status !== "pending") fail("already_decided");
    if (paid && txnRef.trim().length < 4) fail("need_txn_ref");
    run(
      "UPDATE withdrawals SET status = ?, txn_ref = ?, admin_note = ?, decided_at = datetime('now') WHERE id = ?",
      paid ? "paid" : "rejected",
      txnRef.trim() || null,
      note || null,
      id,
    );
    if (!paid)
      run(
        "INSERT INTO ledger (user_id, amount, kind, withdrawal_id, note) VALUES (?,?,'withdrawal_reversal',?,?)",
        w.user_id,
        w.amount,
        id,
        note || "Withdrawal returned",
      );
  });
}

// ---------- stats ----------
export function platformStats() {
  return one<{ paid: number; earned: number; clippers: number; clips: number; views: number; live: number; fees: number }>(
    `SELECT
      (SELECT COALESCE(SUM(amount),0) FROM withdrawals WHERE status='paid') AS paid,
      (SELECT COALESCE(SUM(spent),0) FROM campaigns) AS earned,
      (SELECT COUNT(*) FROM users WHERE role='clipper') AS clippers,
      (SELECT COUNT(*) FROM clips WHERE status='approved') AS clips,
      (SELECT COALESCE(SUM(views),0) FROM clips WHERE status='approved') AS views,
      (SELECT COUNT(*) FROM campaigns WHERE status='active') AS live,
      (SELECT COALESCE(SUM(fee),0) FROM campaigns) AS fees`,
  )!;
}
export function campaignLeaderboard(campaignId: number) {
  return all<{ name: string; views: number; earned: number; clips: number }>(
    `SELECT u.display_name AS name, SUM(k.views) AS views, SUM(k.earned) AS earned, COUNT(*) AS clips
     FROM clips k JOIN users u ON u.id = k.clipper_id
     WHERE k.campaign_id = ? AND k.status = 'approved' AND k.frozen = 0 -- flagged clips stay off the public board
     GROUP BY k.clipper_id ORDER BY views DESC LIMIT 10`,
    campaignId,
  );
}

// ---------- leaderboard ----------
export type LeaderPeriod = "week" | "month" | "all";
export type Leader = {
  user_id: number;
  display_name: string;
  username: string;
  clips: number;
  views: number;
  earned: number;
  handle: string | null;
  avatar_url: string | null;
  /** passed NEW_CLIPPER_CLIPS clips through the earnings hold (same rule as clipperTrust) */
  trusted: boolean;
};

/**
 * Clippers ranked by money earned (then views) on clips submitted in the period.
 * Only counts approved clips that are not frozen for review, from clippers who are not banned.
 */
export function leaderboard(period: LeaderPeriod, limit = 50): Leader[] {
  const since = period === "week" ? "-7 days" : period === "month" ? "-30 days" : "-100 years";
  return all<Omit<Leader, "trusted">>(
    `SELECT u.id AS user_id, u.display_name, u.username,
            COUNT(c.id) AS clips, COALESCE(SUM(c.views), 0) AS views, COALESCE(SUM(c.earned), 0) AS earned,
            (SELECT s.handle FROM social_accounts s WHERE s.user_id = u.id AND s.status = 'verified' AND s.platform = 'tiktok'
               ORDER BY s.avatar_url IS NULL, s.id LIMIT 1) AS handle,
            (SELECT s.avatar_url FROM social_accounts s WHERE s.user_id = u.id AND s.avatar_url IS NOT NULL LIMIT 1) AS avatar_url
       FROM clips c JOIN users u ON u.id = c.clipper_id
      WHERE c.status = 'approved' AND c.frozen = 0 AND u.banned = 0 AND u.role = 'clipper'
        AND c.created_at >= datetime('now', ?)
      GROUP BY u.id
     HAVING views > 0
      ORDER BY earned DESC, views DESC, clips DESC
      LIMIT ?`,
    since,
    limit,
  ).map((r) => ({ ...r, trusted: clipperTrust(r.user_id).trusted }));
}
