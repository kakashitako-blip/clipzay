// Clips shown in the homepage showcase.
// For now: a hand-picked set of well-known creator & streamer TikToks (sample content).
// As real campaigns run, the top approved ShalClip clips are shown first and fill the carousel.
import { db } from "./db";
import { fetchVideo } from "./tiktok";

export type Featured = {
  id: string;
  handle: string;
  name: string;
  kind: "streamer" | "creator" | "clipzay";
  caption: string;
  views: number;
  likes: number;
  duration: number | null;
};

// sample set (public videos; played through TikTok's official embed player)
const SAMPLES: { handle: string; id: string; kind: Featured["kind"]; name: string; views: number }[] = [
  { handle: "ishowspeed", id: "7646535020106108173", kind: "streamer", name: "IShowSpeed", views: 136_200_000 },
  { handle: "mrbeast", id: "7703595535009156383", kind: "creator", name: "MrBeast", views: 43_600_000 },
  { handle: "complex", id: "7660907907348696351", kind: "streamer", name: "Kai Cenat · clipped by COMPLEX", views: 62_500 },
  { handle: "khaby.lame", id: "7681719358225239326", kind: "creator", name: "Khaby Lame", views: 20_900_000 },
  { handle: "kai_cenat", id: "7276845765064969515", kind: "streamer", name: "Kai Cenat", views: 33_800_000 },
  { handle: "mrbeast", id: "7705603633437527327", kind: "creator", name: "MrBeast", views: 13_500_000 },
  { handle: "ishowspeed", id: "7621300668329905422", kind: "streamer", name: "IShowSpeed", views: 265_000_000 },
  { handle: "mrbeast", id: "7692976442463866142", kind: "creator", name: "MrBeast", views: 113_300_000 },
];

type Cache = { at: number; items: Featured[]; covers: Map<string, string> };
const g = globalThis as unknown as { __featured?: Cache };
const TTL = 60 * 60 * 1000;

async function build(): Promise<Cache> {
  const covers = new Map<string, string>();
  // real ShalClip clips first (approved, not frozen, TikTok)
  const real = db()
    .prepare(
      `SELECT k.url, k.views, k.likes, u.display_name AS name FROM clips k JOIN users u ON u.id = k.clipper_id
       WHERE k.status = 'approved' AND k.frozen = 0 AND k.platform = 'tiktok' ORDER BY k.views DESC LIMIT 4`,
    )
    .all() as { url: string; views: number; likes: number | null; name: string }[];
  const picks = [
    ...real
      .map((r) => {
        const m = r.url.match(/@([\w.\-]+)\/video\/(\d+)/);
        return m ? { handle: m[1], id: m[2], kind: "clipzay" as const, name: r.name, views: r.views } : null;
      })
      .filter((x): x is NonNullable<typeof x> => !!x),
    ...SAMPLES,
  ].slice(0, 9);

  const items = (
    await Promise.all(
      picks.map(async (p): Promise<Featured | null> => {
        const v = await fetchVideo(`https://www.tiktok.com/@${p.handle}/video/${p.id}`).catch(() => null);
        // a card without a cover looks broken — only show clips TikTok actually returned
        if (!v || v === "missing" || !v.cover) return null;
        covers.set(p.id, v.cover);
        return { id: p.id, handle: p.handle, name: p.name, kind: p.kind, caption: v.caption, views: v.views, likes: v.likes, duration: v.duration };
      }),
    )
  ).filter((x): x is Featured => !!x);
  return { at: Date.now(), items, covers };
}

let inflight: Promise<Cache> | null = null;
// Serve the cached set; refresh in the background once it's older than an hour.
function cache(): Promise<Cache> {
  const c = g.__featured;
  if (c && Date.now() - c.at < (c.items.length ? TTL : 5 * 60 * 1000)) return Promise.resolve(c);
  inflight ??= build()
    .then((n) => (g.__featured = n))
    .finally(() => (inflight = null));
  return c ? Promise.resolve(c) : inflight;
}

export async function featuredClips(): Promise<Featured[]> {
  return (await cache()).items;
}

/** Cover URL for a showcased clip — only ids in the showcase are allowed (no open proxy). */
export async function coverFor(id: string): Promise<string | null> {
  return (await cache()).covers.get(id) ?? null;
}
