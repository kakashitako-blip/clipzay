import { readFile } from "node:fs/promises";
import path from "node:path";
import { isCampaignCover } from "@/lib/db";
import { COVER_DIR } from "@/lib/uploads";

// Campaign covers are public (they sit on campaign cards), but only files a campaign actually uses are served.
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!/^[a-f0-9]{24}\.webp$/.test(name) || !isCampaignCover(name)) return new Response("Not found", { status: 404 });
  try {
    const buf = await readFile(path.join(COVER_DIR, name));
    return new Response(new Uint8Array(buf), {
      headers: {
        "content-type": "image/webp",
        "cache-control": "public, max-age=86400, immutable", // names are random and never reused
        "x-content-type-options": "nosniff",
        "content-security-policy": "default-src 'none'; sandbox",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
