import { createWriteStream } from "node:fs";
import { mkdir, open, rename, unlink } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { addUgcVideo, checkUgcReplace, checkUgcUpload, getCampaign, getUser, replaceUgcVideo, UPLOAD_DIR } from "@/lib/db";
import { currentUser } from "@/lib/session";
import { errText, getLang } from "@/lib/i18n";
import { UGC_MAX_MB } from "@/lib/config";
import { limited } from "@/lib/ratelimit";
import { notify, SITE, esc } from "@/lib/telegram";

const UGC_DIR = path.join(UPLOAD_DIR, "ugc");
const MAX = UGC_MAX_MB * 1024 * 1024;

// UGC upload: the creator's video file is the request body itself (no multipart), streamed to disk so a 90 MB file
// never sits in memory. ?campaign=<id> for a new video, or ?replace=<videoId> for a fixed version after the brand asked
// for changes; optional x-note header (URI-encoded). Only MP4 / MOV are kept.
export async function POST(req: Request) {
  const lang = await getLang();
  const bad = (code: string, status = 400) => Response.json({ error: errText(code, lang) }, { status });
  // route handlers have no built-in CSRF check (server actions do): the request must come from our own pages
  const origin = req.headers.get("origin");
  if (!origin || new URL(origin).host !== req.headers.get("host")) return bad("bad_input", 403);
  const user = await currentUser();
  if (!user || user.role !== "clipper") return bad("not_found", 401);
  if (await limited(`ugc:${user.id}`, 6, 60_000)) return bad("too_many", 429);
  const q = new URL(req.url).searchParams;
  const replaceId = Number(q.get("replace")) || 0;
  let campaignId = Number(q.get("campaign"));
  const len = Number(req.headers.get("content-length") || 0);
  if (len > MAX) return bad("ugc_size", 413);
  if (!req.body) return bad("ugc_type");
  let campaign;
  try {
    if (replaceId) {
      campaignId = checkUgcReplace(user.id, replaceId).campaign_id;
      campaign = getCampaign(campaignId)!;
    } else campaign = checkUgcUpload(user.id, campaignId);
  } catch (e) {
    return bad((e as Error).message);
  }

  await mkdir(UGC_DIR, { recursive: true });
  const id = randomBytes(12).toString("hex");
  const tmp = path.join(UGC_DIR, `${id}.part`);
  let size = 0;
  const counter = new Transform({
    transform(chunk, _enc, cb) {
      size += chunk.length;
      if (size > MAX) return cb(new Error("ugc_size"));
      cb(null, chunk);
    },
  });
  try {
    await pipeline(Readable.fromWeb(req.body as import("node:stream/web").ReadableStream), counter, createWriteStream(tmp));
    if (size < 10_000) throw new Error("ugc_type");
    // magic bytes: MP4 / MOV both carry "ftyp" at offset 4; QuickTime brand "qt  " = .mov
    const fh = await open(tmp, "r");
    const head = Buffer.alloc(12);
    await fh.read(head, 0, 12, 0);
    await fh.close();
    if (head.subarray(4, 8).toString("latin1") !== "ftyp") throw new Error("ugc_type");
    const ext = head.subarray(8, 12).toString("latin1") === "qt  " ? "mov" : "mp4";
    const name = `${id}.${ext}`;
    await rename(tmp, path.join(UGC_DIR, name));
    const note = decodeURIComponent(req.headers.get("x-note") || "").trim();
    try {
      if (replaceId) {
        const old = replaceUgcVideo(user.id, replaceId, name, size, note);
        await unlink(path.join(UGC_DIR, old)).catch(() => {});
      } else addUgcVideo(user.id, campaignId, name, size, note);
    } catch (e) {
      await unlink(path.join(UGC_DIR, name)).catch(() => {});
      throw e;
    }
    const brand = getUser(campaign.brand_id);
    if (brand)
      notify(
        brand.id,
        `🎬 ${replaceId ? "ပြင်ပြီးသား UGC ဗီဒီယို" : "UGC ဗီဒီယို အသစ်"} — <b>${esc(campaign.title)}</b>\nကြည့်ပြီး approve / reject လုပ်ပေးပါ။\n${SITE}/brand/campaigns/${campaign.id}`,
      );
    return Response.json({ ok: true });
  } catch (e) {
    await unlink(tmp).catch(() => {});
    const code = (e as Error).message;
    return bad(errText(code, lang) !== code ? code : "ugc_failed");
  }
}
