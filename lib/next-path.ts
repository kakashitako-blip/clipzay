// Where to send someone right after they sign in: the page the sign-in wall (proxy.ts) stopped them at, if any.
import { cookies } from "next/headers";

export async function takeNextPath(fallback: string): Promise<string> {
  const store = await cookies();
  const p = store.get("cz_next")?.value;
  if (p) store.delete("cz_next");
  // same-site paths only (no //host or /\host), and never back to the auth pages
  if (!p || !p.startsWith("/") || p.startsWith("//") || p.startsWith("/\\") || /^\/(login|signup)\b/.test(p)) return fallback;
  return p;
}
