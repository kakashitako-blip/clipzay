// Shared bits for the plain-form auth endpoints (/api/auth/login, /api/auth/signup).
// A normal form POST answered with Set-Cookie + 303 in ONE response is the one sign-in path every browser keeps:
// iOS Chrome (WKWebView) dropped cookies set by a background fetch when the page navigated right after.
import { headers } from "next/headers";

/** 303 to a same-site path (relative Location: behind the tunnel req.url says localhost). */
export const go = (path: string) => new Response(null, { status: 303, headers: { location: path, "cache-control": "no-store" } });

/** Cross-site form posts are refused (login CSRF). Browsers send Origin on form POSTs. */
export async function sameOrigin(): Promise<boolean> {
  const h = await headers();
  const origin = h.get("origin");
  if (!origin) return false;
  const allowed = new Set([process.env.SITE_URL ?? "https://shalclip.com"]);
  if (process.env.NODE_ENV !== "production") allowed.add("http://localhost:3030");
  const host = h.get("host");
  if (host) allowed.add(`https://${host}`);
  return allowed.has(origin);
}
