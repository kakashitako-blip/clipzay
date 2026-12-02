import { cookies } from "next/headers";
import { dropPendingTikTok, pendingTikTok, setPendingTikTokPayload } from "@/lib/db";
import { currentUser } from "@/lib/session";
import { fetchLinkData, linkFetched, PENDING_COOKIE } from "@/lib/tiktok-link";

// Relative Location header: behind the Cloudflare tunnel req.url says localhost, so never build absolute URLs from it.
const go = (path: string) => new Response(null, { status: 303, headers: { location: path } });

// TikTok redirects here (via the registered redirect URI) with ?code&state, or ?error.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const back = (q: string) => go(`/dashboard/accounts?tt=${q}`);
  const store = await cookies();
  const saved = store.get("tt_state")?.value;
  store.delete("tt_state");
  const state = url.searchParams.get("state") ?? "";
  const code = url.searchParams.get("code");
  const pending = pendingTikTok(state);
  const user = await currentUser();

  if (!user) {
    // Signed-out visitors (and scanners) go to the home page, never to a password form: a "tiktok/auth" URL that lands on a
    // login form looks like TikTok phishing and got the site flagged as "Deceptive pages" by Google Safe Browsing (2026-12-01).
    // Exception: a fresh attempt WE started, whose callback TikTok opened in another browser (iPhone: TikTok app → Safari).
    // Keep the result and finish it once they sign in here as the same user (lib/tiktok-link.ts says why).
    if (!pending || pending.payload || !code || url.searchParams.get("error")) return go("/");
    try {
      const f = await fetchLinkData(code, url.searchParams.get("scopes") ?? "");
      if (f === "noprofile") return go("/");
      setPendingTikTokPayload(state, JSON.stringify(f));
    } catch (e) {
      console.error("tiktok login failed (other browser):", (e as Error).message);
      return go("/");
    }
    store.set(PENDING_COOKIE, state, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 900,
    });
    return go("/login?tt=finish");
  }

  if (url.searchParams.get("error")) return back("denied");
  // Started in this browser (cookie), or in another browser by this same user (server-side record).
  const [cookieState, uid] = (saved ?? "").split(".");
  const sameBrowser = !!cookieState && cookieState === state && Number(uid) === user.id;
  const sameUser = !!pending && !pending.payload && pending.user_id === user.id;
  if (!sameBrowser && !sameUser) return back("state");
  if (state) dropPendingTikTok(state);
  if (!code) return back("denied");
  try {
    const f = await fetchLinkData(code, url.searchParams.get("scopes") ?? "");
    if (f === "noprofile") return back("noprofile");
    return back(linkFetched(user.id, f));
  } catch (e) {
    console.error("tiktok login failed:", (e as Error).message);
    return back("error");
  }
}
