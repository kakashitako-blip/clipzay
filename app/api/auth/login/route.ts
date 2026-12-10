import { getAuthByUsername } from "@/lib/db";
import { limited, limitedKey } from "@/lib/ratelimit";
import { signIn } from "@/lib/session";
import { finishPendingTikTok } from "@/lib/tiktok-link";
import { go, sameOrigin } from "@/lib/auth-post";
import { takeNextPath } from "@/lib/next-path";

// Plain form POST from /login. Errors go back as ?e=<code> (the page shows the text).
export async function POST(req: Request) {
  if (!(await sameOrigin())) return go("/login");
  const f = await req.formData();
  const username = String(f.get("username") ?? "").trim();
  const password = String(f.get("password") ?? "");
  const back = (e: string) => go(`/login?e=${e}${username ? `&u=${encodeURIComponent(username.slice(0, 20))}` : ""}`);
  if (await limited("login", 12, 60_000)) return back("too_many");
  if (limitedKey(`login-user:${username.toLowerCase()}`, 20, 15 * 60_000)) return back("too_many");
  const err = await signIn(username, password);
  if (err) return back(err);
  // a TikTok connect that came back to this browser while signed out (iPhone: TikTok app → Safari) finishes now
  const me = getAuthByUsername(username);
  const tt = me ? await finishPendingTikTok(me.id) : null;
  return go(tt ? `/dashboard/accounts?tt=${tt}` : await takeNextPath("/dashboard"));
}
