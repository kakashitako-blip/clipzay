import { headers } from "next/headers";
import { rateHit } from "./db";

// Rate limits, stored in SQLite so every worker process sees the same counts.
// The app listens on 127.0.0.1 behind the Cloudflare tunnel, which always sets CF-Connecting-IP and
// overwrites any client-sent value. X-Forwarded-For is NOT trusted (a client can write anything there).
export async function limited(key: string, max: number, ms: number) {
  const ip = ((await headers()).get("cf-connecting-ip") || "local").trim();
  return rateHit(`${key}:${ip}`, max, ms);
}
/** Per-account limit (not per IP), e.g. password guesses against one username from many IPs. */
export const limitedKey = (key: string, max: number, ms: number) => rateHit(key, max, ms);
