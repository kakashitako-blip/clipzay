import { readFile } from "node:fs/promises";
import path from "node:path";
import { proofOwner, UPLOAD_DIR } from "@/lib/db";
import { currentUser } from "@/lib/session";
import { UPLOAD_MIME } from "@/lib/uploads";

// Screenshots are private: only admins, the uploader, and the campaign's brand may see them.
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!/^[a-f0-9]{24}\.(png|jpg|webp)$/.test(name)) return new Response("Not found", { status: 404 });
  const user = await currentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const owner = proofOwner(name);
  const allowed = user.role === "admin" || owner?.clipperId === user.id || owner?.brandId === user.id;
  if (!allowed) return new Response("Not found", { status: 404 });
  try {
    const buf = await readFile(path.join(UPLOAD_DIR, name));
    return new Response(new Uint8Array(buf), {
      headers: { "content-type": UPLOAD_MIME[name.split(".")[1]], "cache-control": "private, max-age=3600" },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
