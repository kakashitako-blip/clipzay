import { cookies } from "next/headers";
import { linkTikTokLogin } from "@/lib/db";
import { currentUser } from "@/lib/session";
import { exchangeCode, userInfo } from "@/lib/tiktok-auth";
import { sealTokens } from "@/lib/tiktok-session";

// Relative Location header: behind the Cloudflare tunnel req.url says localhost, so never build absolute URLs from it.
const go = (path: string) => new Response(null, { status: 303, headers: { location: path } });

// TikTok redirects here (via the registered redirect URI) with ?code&state, or ?error.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const back = (q: string) => go(`/dashboard/accounts?tt=${q}`);
  const store = await cookies();
  const saved = store.get("tt_state")?.value;
  store.delete("tt_state");
  const user = await currentUser();
  // Signed-out visitors (and scanners) go to the home page, never to a password form: a "tiktok/auth" URL that lands on a
  // login form looks like TikTok phishing and got the site flagged as "Deceptive pages" by Google Safe Browsing (2026-12-01).
  if (!user) return go("/");
  if (url.searchParams.get("error")) return back("denied");
  const [state, uid] = (saved ?? "").split(".");
  if (!state || state !== url.searchParams.get("state") || Number(uid) !== user.id) return back("state");
  const code = url.searchParams.get("code");
  if (!code) return back("denied");
  const scopes = (url.searchParams.get("scopes") ?? "").split(",");
  try {
    const tokens = await exchangeCode(code);
    const me = await userInfo(tokens.access_token);
    if (!me.username) return back("noprofile"); // user.info.profile not granted
    linkTikTokLogin(user.id, {
      openId: tokens.open_id,
      username: me.username,
      displayName: me.display_name ?? me.username,
      avatarUrl: me.avatar_url ?? null,
      followers: me.follower_count ?? null,
      videos: me.video_count ?? null,
      tokens: sealTokens(tokens),
    });
    return back(scopes.includes("video.list") || tokens.scope.includes("video.list") ? "ok" : "ok_noviews");
  } catch (e) {
    const m = (e as Error).message;
    if (m === "tiktok_linked_elsewhere" || m === "handle_taken") return back(m);
    console.error("tiktok login failed:", m);
    return back("error");
  }
}
