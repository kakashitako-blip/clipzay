// "Continue with Google" (OAuth 2.0 authorization-code flow with PKCE). No SDK: two HTTPS calls.
// Needs GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET (Google Cloud Console → OAuth client, type "Web application").
// Redirect URI to register there: <SITE_URL>/api/auth/google/callback (and http://localhost:3030/... for dev).
import { createHash, randomBytes } from "node:crypto";

export function googleConfigured(): boolean {
  return !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function googleRedirectUri(): string {
  if (process.env.GOOGLE_REDIRECT_URI) return process.env.GOOGLE_REDIRECT_URI;
  const site = process.env.NODE_ENV === "production" ? (process.env.SITE_URL ?? "https://shalclip.com") : "http://localhost:3030";
  return `${site}/api/auth/google/callback`;
}

const b64url = (b: Buffer) => b.toString("base64url");

/** New state + PKCE pair. The verifier stays in an httpOnly cookie; Google only sees the challenge. */
export function newGoogleAttempt() {
  const state = b64url(randomBytes(24));
  const verifier = b64url(randomBytes(32));
  const challenge = b64url(createHash("sha256").update(verifier).digest());
  return { state, verifier, challenge };
}

export function googleAuthorizeUrl(state: string, challenge: string): string {
  const q = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: googleRedirectUri(),
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
}

export type GoogleProfile = { sub: string; email: string; name: string };

/** Code → tokens → userinfo. Returns null unless Google says the email is verified. */
export async function googleProfile(code: string, verifier: string): Promise<GoogleProfile | null> {
  const tr = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: googleRedirectUri(),
      grant_type: "authorization_code",
      code_verifier: verifier,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!tr.ok) throw new Error(`google token ${tr.status}`);
  const { access_token } = (await tr.json()) as { access_token?: string };
  if (!access_token) throw new Error("google token missing");
  const ur = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { authorization: `Bearer ${access_token}` },
    signal: AbortSignal.timeout(10_000),
  });
  if (!ur.ok) throw new Error(`google userinfo ${ur.status}`);
  const p = (await ur.json()) as { sub?: string; email?: string; email_verified?: boolean; name?: string };
  if (!p.sub || !p.email || p.email_verified !== true) return null;
  return { sub: p.sub, email: p.email.toLowerCase(), name: (p.name ?? "").trim() };
}
