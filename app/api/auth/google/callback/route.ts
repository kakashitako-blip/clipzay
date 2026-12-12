import { cookies } from "next/headers";
import { createGoogleUser, userIdByGoogle } from "@/lib/db";
import { googleConfigured, googleProfile } from "@/lib/google-auth";
import { startSession } from "@/lib/session";
import { finishPendingTikTok } from "@/lib/tiktok-link";
import { go } from "@/lib/auth-post";
import { PRIVATE_MODE } from "@/lib/config";
import { takeNextPath } from "@/lib/next-path";

// Google redirects here with ?code&state (or ?error). Signs in the Google account's user, creating it on first visit.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const store = await cookies();
  const saved = store.get("g_auth")?.value ?? "";
  store.delete({ name: "g_auth", path: "/api/auth/google" });
  const [state, verifier, role] = saved.split(".");
  const code = url.searchParams.get("code");
  if (!googleConfigured() || url.searchParams.get("error") || !code) return go("/login");
  if (!state || !verifier || state !== url.searchParams.get("state")) return go("/login?e=google_failed");
  try {
    const p = await googleProfile(code, verifier);
    if (!p) return go("/login?e=google_failed");
    const known = userIdByGoogle(p.sub);
    if (!known && PRIVATE_MODE) return go("/login?e=closed"); // opening soon: existing accounts only
    const id = known ?? createGoogleUser({ ...p, role: role === "brand" ? "brand" : "clipper" });
    await startSession(id);
    if (!known) return go(role === "brand" ? "/brand/new" : "/dashboard/accounts");
    const tt = await finishPendingTikTok(id);
    return go(tt ? `/dashboard/accounts?tt=${tt}` : await takeNextPath("/dashboard"));
  } catch (e) {
    console.error("google login failed:", (e as Error).message);
    return go("/login?e=google_failed");
  }
}
