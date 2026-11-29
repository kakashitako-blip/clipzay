import { writeFile } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import path from "node:path";
import { UPLOAD_DIR } from "./db";

const TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};
const MAX = 5 * 1024 * 1024;

// Saves a screenshot (payment slip / view-count proof). Returns the stored file name or null.
export async function saveProof(file: FormDataEntryValue | null): Promise<string | null> {
  if (!file || typeof file === "string" || file.size === 0) return null;
  const ext = TYPES[file.type];
  if (!ext) throw new Error("proof_type");
  if (file.size > MAX) throw new Error("proof_size");
  const buf = Buffer.from(await file.arrayBuffer());
  // check magic bytes so a renamed file can't slip through
  const ok =
    (ext === "png" && buf[0] === 0x89 && buf[1] === 0x50) ||
    (ext === "jpg" && buf[0] === 0xff && buf[1] === 0xd8) ||
    (ext === "webp" && buf.subarray(8, 12).toString() === "WEBP");
  if (!ok) throw new Error("proof_type");
  const name = `${randomBytes(12).toString("hex")}.${ext}`;
  await writeFile(path.join(UPLOAD_DIR, name), buf);
  return name;
}

export const UPLOAD_MIME: Record<string, string> = { png: "image/png", jpg: "image/jpeg", webp: "image/webp" };
