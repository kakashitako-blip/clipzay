import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { savePendingTikTok } from "@/lib/db";
import { currentUser } from "@/lib/session";
import { authorizeUrl, tiktokLoginConfigured } from "@/lib/tiktok-auth";

// Relative Location header: behind the Cloudflare tunnel req.url says localhost, so never build absolute URLs from it.
const go = (path: string) => new Response(null, { status: 303, headers: { location: path } });

// "Continue with TikTok" → TikTok's consent page. Only for signed-in clippers (we attach the TikTok account to them).
export async function GET() {
  const user = await currentUser();
  // Signed-out visitors (and scanners) go to the home page, never to a password form: a "tiktok/auth" URL that lands on a
  // login form looks like TikTok phishing and got the site flagged as "Deceptive pages" by Google Safe Browsing (2026-12-01).
  if (!user) return go("/");
  if (!tiktokLoginConfigured()) return go("/dashboard/accounts?tt=off");
  const state = randomBytes(24).toString("hex");
  savePendingTikTok(state, user.id); // lets the callback finish even if TikTok opens it in another browser
  (await cookies()).set("tt_state", `${state}.${user.id}`, {
    httpOnly: true,
    sameSite: "lax", // sent on the top-level redirect back from TikTok
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });
  return go(authorizeUrl(state));
}
