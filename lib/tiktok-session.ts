// Keeps a clipper's TikTok access token fresh (2 h lifetime, rotating refresh token).
import { clearTokens, getSealedTokens, saveSealedTokens, type SealedTokens } from "./db";
import { refreshTokens, seal, unseal, type Tokens } from "./tiktok-auth";

const ts = (secondsFromNow: number) => new Date(Date.now() + secondsFromNow * 1000).toISOString().replace("T", " ").slice(0, 19);
const now = () => new Date().toISOString().replace("T", " ").slice(0, 19);

export function sealTokens(t: Tokens): SealedTokens {
  return {
    access: seal(t.access_token),
    refresh: seal(t.refresh_token),
    accessExpiresAt: ts(t.expires_in - 120), // refresh 2 min early
    refreshExpiresAt: ts(t.refresh_expires_in),
  };
}

/** A valid access token for this social account, refreshing it if needed. null = no (usable) TikTok login. */
export async function accessTokenFor(accountId: number): Promise<string | null> {
  const row = getSealedTokens(accountId);
  if (!row?.access_token || !row.refresh_token) return null;
  if (row.access_expires_at && row.access_expires_at > now()) return unseal(row.access_token);
  if (row.refresh_expires_at && row.refresh_expires_at <= now()) {
    clearTokens(accountId);
    return null;
  }
  try {
    const t = await refreshTokens(unseal(row.refresh_token));
    saveSealedTokens(accountId, sealTokens(t)); // rotation: always store the NEW refresh token
    return t.access_token;
  } catch (e) {
    // invalid_grant = revoked / reused refresh token → user must log in again
    if (String((e as Error).message).includes("invalid_grant")) clearTokens(accountId);
    return null;
  }
}
