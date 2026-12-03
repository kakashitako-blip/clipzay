import { headers } from "next/headers";

// In-memory rate limits (one process).
// The app listens on 127.0.0.1 behind the Cloudflare tunnel, which always sets CF-Connecting-IP and
// overwrites any client-sent value. X-Forwarded-For is NOT trusted (a client can write anything there).
const hits = ((globalThis as unknown as { __czrl?: Map<string, number[]> }).__czrl ??= new Map());
const WINDOW_MAX = 60 * 60_000; // longest window any caller uses
function bump(k: string, max: number, ms: number) {
  const now = Date.now();
  const arr = (hits.get(k) ?? []).filter((t: number) => now - t < ms);
  arr.push(now);
  hits.set(k, arr);
  // evict idle keys so the map can't grow forever
  if (hits.size > 5000)
    for (const [key, ts] of hits) if (!ts.length || now - ts[ts.length - 1] > WINDOW_MAX) hits.delete(key);
  return arr.length > max;
}
export async function limited(key: string, max: number, ms: number) {
  const ip = ((await headers()).get("cf-connecting-ip") || "local").trim();
  return bump(`${key}:${ip}`, max, ms);
}
/** Per-account limit (not per IP), e.g. password guesses against one username from many IPs. */
export const limitedKey = (key: string, max: number, ms: number) => bump(key, max, ms);

