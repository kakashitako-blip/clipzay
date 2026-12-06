import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { UPLOAD_DIR } from "@/lib/db";
import { coverFor } from "@/lib/featured";

// Serves TikTok cover images for the homepage showcase through our own server:
// TikTok's signed CDN links expire and may block hotlinking, and Myanmar phones get one fast origin.
const DIR = path.join(path.dirname(UPLOAD_DIR), "thumbs");
const DAY = 24 * 60 * 60 * 1000;
const MAX_BYTES = 2 * 1024 * 1024;
const TYPES = new Set(["image/jpeg", "image/webp", "image/png"]);
const HEADERS = { "content-type": "image/webp", "cache-control": "public, max-age=86400", "x-content-type-options": "nosniff" };
// TikTok covers arrive as ~300 KB JPEGs. Phones get a 540 px WebP (carousel cards) or a 120 px one (?s=sm, the blurred hero backdrop).
const WIDTHS = { lg: 540, sm: 120 } as const;

async function shrink(buf: Buffer, width: number): Promise<Buffer> {
  const sharp = (await import("sharp")).default;
  return sharp(buf, { limitInputPixels: 40_000_000 }).resize({ width, withoutEnlargement: true }).webp({ quality: width > 200 ? 72 : 50 }).toBuffer();
}

const notFound = () => new Response("Not found", { status: 404 });

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{8,25}$/.test(id)) return notFound();
  const variant = new URL(req.url).searchParams.get("s") === "sm" ? "sm" : "lg";
  const file = path.join(DIR, `${id}-${variant}.webp`);
  try {
    const s = await stat(file);
    if (Date.now() - s.mtimeMs < DAY) return new Response(new Uint8Array(await readFile(file)), { headers: HEADERS });
  } catch {}
  const url = await coverFor(id);
  if (!url) return notFound();
  const u = new URL(url);
  if (u.protocol !== "https:" || !/(^|\.)tiktokcdn(-us|-eu)?\.com$/.test(u.hostname)) return notFound();
  // redirects are not followed: a CDN answer that points elsewhere is simply not used
  const r = await fetch(u, { redirect: "manual", signal: AbortSignal.timeout(15_000) }).catch(() => null);
  if (!r?.ok || !r.body) return notFound();
  const type = (r.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  if (!TYPES.has(type)) return notFound();
  if (Number(r.headers.get("content-length") ?? 0) > MAX_BYTES) return notFound();
  // read with a hard size cap, whatever content-length claimed
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = r.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BYTES) {
      await reader.cancel().catch(() => {});
      return notFound();
    }
    chunks.push(value);
  }
  const buf = await shrink(Buffer.concat(chunks), WIDTHS[variant]).catch(() => null);
  if (!buf) return notFound();
  await mkdir(DIR, { recursive: true });
  await writeFile(file, buf).catch(() => {});
  return new Response(new Uint8Array(buf), { headers: HEADERS });
}
