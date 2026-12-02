import { mkdir, unlink, writeFile } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import path from "node:path";
import { UPLOAD_DIR } from "./db";

const TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};
const MAX = 5 * 1024 * 1024;

/**
 * Re-encode the image: it must really decode as an image, EXIF orientation is applied, and all metadata
 * (GPS location, phone model, timestamps) is dropped — sharp writes no metadata unless asked to.
 */
async function clean(buf: Buffer, ext: string): Promise<Buffer> {
  const sharp = (await import("sharp")).default;
  const img = sharp(buf, { limitInputPixels: 40_000_000 }).rotate();
  if (ext === "png") return img.png().toBuffer();
  if (ext === "webp") return img.webp({ quality: 90 }).toBuffer();
  return img.jpeg({ quality: 90, mozjpeg: true }).toBuffer();
}

// Saves a screenshot (payment slip / view-count proof). Returns the stored file name or null.
export async function saveProof(file: FormDataEntryValue | null): Promise<string | null> {
  if (!file || typeof file === "string" || file.size === 0) return null;
  const ext = TYPES[file.type];
  if (!ext) throw new Error("proof_type");
  if (file.size > MAX) throw new Error("proof_size");
  const raw = Buffer.from(await file.arrayBuffer());
  // check magic bytes so a renamed file can't slip through
  const ok =
    (ext === "png" && raw[0] === 0x89 && raw[1] === 0x50) ||
    (ext === "jpg" && raw[0] === 0xff && raw[1] === 0xd8) ||
    (ext === "webp" && raw.subarray(8, 12).toString() === "WEBP");
  if (!ok) throw new Error("proof_type");
  const buf = await clean(raw, ext).catch(() => {
    throw new Error("proof_type"); // not a decodable image
  });
  const name = `${randomBytes(12).toString("hex")}.${ext}`;
  await writeFile(path.join(UPLOAD_DIR, name), buf);
  return name;
}

// Campaign cover (public): validated like a proof, then cropped to 2:1 and stored as 1200×600 WebP in uploads/covers.
export const COVER_DIR = path.join(UPLOAD_DIR, "covers");
export async function saveCover(file: FormDataEntryValue | null): Promise<string | null> {
  if (!file || typeof file === "string" || file.size === 0) return null;
  const ext = TYPES[file.type];
  if (!ext) throw new Error("cover_type");
  if (file.size > MAX) throw new Error("cover_size");
  const raw = Buffer.from(await file.arrayBuffer());
  const sharp = (await import("sharp")).default;
  const buf = await sharp(raw, { limitInputPixels: 40_000_000 })
    .rotate()
    .resize(1200, 600, { fit: "cover", position: "attention" })
    .webp({ quality: 82 })
    .toBuffer()
    .catch(() => {
      throw new Error("cover_type"); // not a decodable image
    });
  await mkdir(COVER_DIR, { recursive: true });
  const name = `${randomBytes(12).toString("hex")}.webp`;
  await writeFile(path.join(COVER_DIR, name), buf);
  return name;
}

/** Delete an uploaded cover file (ignores example covers, which are "/…" public paths, and missing files). */
export async function deleteCover(name: string | null) {
  if (!name || !/^[a-f0-9]{24}\.webp$/.test(name)) return;
  await unlink(path.join(COVER_DIR, name)).catch(() => {});
}

// Payment QR (MMQR) uploaded by an admin: re-encoded as lossless PNG (a QR must stay crisp), max 1000 px.
export async function saveMmqr(file: FormDataEntryValue | null): Promise<string | null> {
  if (!file || typeof file === "string" || file.size === 0) return null;
  if (!TYPES[file.type]) throw new Error("cover_type");
  if (file.size > MAX) throw new Error("cover_size");
  const sharp = (await import("sharp")).default;
  const buf = await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 40_000_000 })
    .rotate()
    .resize(1000, 1000, { fit: "inside", withoutEnlargement: true })
    .png()
    .toBuffer()
    .catch(() => {
      throw new Error("cover_type");
    });
  const name = `mmqr-${randomBytes(8).toString("hex")}.png`;
  await writeFile(path.join(UPLOAD_DIR, name), buf);
  return name;
}
export async function deleteUpload(name: string | null) {
  if (!name || !/^mmqr-[a-f0-9]{16}\.png$/.test(name)) return;
  await unlink(path.join(UPLOAD_DIR, name)).catch(() => {});
}

export const UPLOAD_MIME: Record<string, string> = { png: "image/png", jpg: "image/jpeg", webp: "image/webp" };
