import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { ugcFileOwner, UPLOAD_DIR } from "@/lib/db";
import { currentUser } from "@/lib/session";

const UGC_DIR = path.join(UPLOAD_DIR, "ugc");

// UGC videos are private: the creator who uploaded it, the campaign's brand, and admins. Range requests are answered
// so the <video> player can seek (Safari won't play without them). ?dl=1 downloads, for the brand only once approved.
export async function GET(req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!/^[a-f0-9]{24}\.(mp4|mov)$/.test(name)) return new Response("Not found", { status: 404 });
  const user = await currentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const owner = ugcFileOwner(name);
  if (!owner || !(user.role === "admin" || owner.creatorId === user.id || owner.brandId === user.id))
    return new Response("Not found", { status: 404 });
  const download = new URL(req.url).searchParams.get("dl") === "1";
  if (download && user.role !== "admin" && !(owner.brandId === user.id && owner.status === "approved"))
    return new Response("Not found", { status: 404 });

  const file = path.join(UGC_DIR, name);
  let size: number;
  try {
    size = (await stat(file)).size;
  } catch {
    return new Response("Not found", { status: 404 });
  }
  const ext = name.split(".")[1];
  const headers: Record<string, string> = {
    "content-type": ext === "mov" ? "video/quicktime" : "video/mp4",
    "accept-ranges": "bytes",
    "cache-control": "private, max-age=3600",
    "x-content-type-options": "nosniff",
    "content-disposition": download ? `attachment; filename="shalclip-ugc-${owner.id}.${ext}"` : "inline",
  };
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") || "");
  if (m && (m[1] || m[2])) {
    let start = m[1] ? Number(m[1]) : size - Number(m[2]);
    let end = m[1] && m[2] ? Number(m[2]) : size - 1;
    start = Math.max(0, start);
    end = Math.min(end, size - 1);
    if (start > end) return new Response(null, { status: 416, headers: { "content-range": `bytes */${size}` } });
    const body = Readable.toWeb(createReadStream(file, { start, end })) as ReadableStream;
    return new Response(body, {
      status: 206,
      headers: { ...headers, "content-range": `bytes ${start}-${end}/${size}`, "content-length": String(end - start + 1) },
    });
  }
  const body = Readable.toWeb(createReadStream(file)) as ReadableStream;
  return new Response(body, { headers: { ...headers, "content-length": String(size) } });
}
