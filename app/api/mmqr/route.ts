import { readFile } from "node:fs/promises";
import path from "node:path";
import { getSetting, UPLOAD_DIR } from "@/lib/db";
import { currentUser } from "@/lib/session";

// ShalClip's payment QR, shown to signed-in brands on the fund box (and to admins).
export async function GET() {
  const user = await currentUser();
  if (!user || user.role === "clipper") return new Response("Not found", { status: 404 });
  const name = getSetting("mmqr_file");
  if (!name || !/^mmqr-[a-f0-9]{16}\.png$/.test(name)) return new Response("Not found", { status: 404 });
  try {
    const buf = await readFile(path.join(UPLOAD_DIR, name));
    return new Response(new Uint8Array(buf), {
      headers: { "content-type": "image/png", "cache-control": "private, max-age=300", "x-content-type-options": "nosniff" },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
