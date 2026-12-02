// Turning a TikTok OAuth code into a linked account, including the "different browser" case:
// on iPhone the TikTok app handles the consent and then opens the redirect URI in the DEFAULT browser (often Safari),
// not the browser where the clipper started (e.g. Chrome), so the callback arrives without a ShalClip session.
// We then keep the result for 15 min and finish it only after the person signs in in THAT browser as the same user
// who started. The other browser's cookie is never enough on its own: that would let someone send a victim their own
// TikTok consent link and get the victim's TikTok linked to the sender's account.
import { cookies } from "next/headers";
import { dropPendingTikTok, linkTikTokLogin, pendingTikTok } from "./db";
import { exchangeCode, userInfo } from "./tiktok-auth";
import { sealTokens } from "./tiktok-session";

export type LinkData = Parameters<typeof linkTikTokLogin>[1];
export type Fetched = { data: LinkData; views: boolean };

export const PENDING_COOKIE = "tt_pending";

/** Code → tokens + profile. "noprofile" = user.info.profile not granted. Throws on API errors. */
export async function fetchLinkData(code: string, grantedScopes: string): Promise<Fetched | "noprofile"> {
  const tokens = await exchangeCode(code);
  const me = await userInfo(tokens.access_token);
  if (!me.username) return "noprofile";
  return {
    data: {
      openId: tokens.open_id,
      username: me.username,
      displayName: me.display_name ?? me.username,
      avatarUrl: me.avatar_url ?? null,
      followers: me.follower_count ?? null,
      videos: me.video_count ?? null,
      tokens: sealTokens(tokens),
    },
    views: grantedScopes.split(",").includes("video.list") || tokens.scope.includes("video.list"),
  };
}

/** Link it; returns the ?tt= result code for /dashboard/accounts. */
export function linkFetched(userId: number, f: Fetched): string {
  try {
    linkTikTokLogin(userId, f.data);
    return f.views ? "ok" : "ok_noviews";
  } catch (e) {
    const m = (e as Error).message;
    if (m === "tiktok_linked_elsewhere" || m === "handle_taken") return m;
    console.error("tiktok link failed:", m);
    return "error";
  }
}

/** Called right after a sign-in: finishes a TikTok link that was waiting in this browser. null = nothing waiting. */
export async function finishPendingTikTok(userId: number): Promise<string | null> {
  const store = await cookies();
  const state = store.get(PENDING_COOKIE)?.value;
  if (!state) return null;
  store.delete(PENDING_COOKIE);
  const p = pendingTikTok(state);
  if (!p?.payload) return null;
  dropPendingTikTok(state);
  if (p.user_id !== userId) return null; // signed in as someone else than who started → never link
  return linkFetched(userId, JSON.parse(p.payload) as Fetched);
}
