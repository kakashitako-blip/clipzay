import { cookies } from "next/headers";
import { googleAuthorizeUrl, googleConfigured, newGoogleAttempt } from "@/lib/google-auth";
import { limited } from "@/lib/ratelimit";
import { go } from "@/lib/auth-post";

// "Continue with Google" → Google's account chooser. ?role=brand|clipper is only used if this creates a new account.
export async function GET(req: Request) {
  if (!googleConfigured()) return go("/login");
  if (await limited("google-start", 20, 60_000)) return go("/login?e=too_many");
  const role = new URL(req.url).searchParams.get("role") === "brand" ? "brand" : "clipper";
  const { state, verifier, challenge } = newGoogleAttempt();
  (await cookies()).set("g_auth", `${state}.${verifier}.${role}`, {
    httpOnly: true,
    sameSite: "lax", // sent on the top-level redirect back from Google
    secure: process.env.NODE_ENV === "production",
    path: "/api/auth/google",
    maxAge: 600,
  });
  return go(googleAuthorizeUrl(state, challenge));
}
