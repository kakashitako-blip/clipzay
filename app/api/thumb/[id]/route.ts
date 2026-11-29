import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { UPLOAD_DIR } from "@/lib/db";
import { coverFor } from "@/lib/featured";

// Serves TikTok cover images for the homepage showcase through our own server:
// TikTok's signed CDN links expire and may block hotlinking, and Myanmar phones get one fast origin.
const DIR = path.join(path.dirname(UPLOAD_DIR), "thumbs");
const DAY = 24 * 60 * 60 * 1000;

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{8,25}$/.test(id)) return new Response("Not found", { status: 404 });
  const file = path.join(DIR, `${id}.jpg`);
  const headers = { "content-type": "image/jpeg", "cache-control": "public, max-age=86400" };
  try {
    const s = await stat(file);
    if (Date.now() - s.mtimeMs < DAY) return new Response(new Uint8Array(await readFile(file)), { headers });
  } catch {}
  const url = await coverFor(id);
  if (!url) return new Response("Not found", { status: 404 });
  const host = new URL(url).hostname;
  if (!/(^|\.)tiktokcdn(-us|-eu)?\.com$/.test(host)) return new Response("Not found", { status: 404 });
  const r = await fetch(url, { signal: AbortSignal.timeout(15_000) }).catch(() => null);
  if (!r?.ok) return new Response("Not found", { status: 404 });
  const buf = Buffer.from(await r.arrayBuffer());
  await mkdir(DIR, { recursive: true });
  await writeFile(file, buf).catch(() => {});
  return new Response(new Uint8Array(buf), { headers: { ...headers, "content-type": r.headers.get("content-type") ?? "image/jpeg" } });
}
