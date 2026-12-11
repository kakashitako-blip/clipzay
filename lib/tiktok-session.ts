// Keeps a clipper's TikTok access token fresh (2 h lifetime, rotating refresh token).
import { clearTokens, getSealedTokens, saveSealedTokens, tryLock, unlock, type SealedTokens } from "./db";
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
  // Only one worker process refreshes a given account at a time: refresh tokens rotate, and a second
  // refresh with the old one could be refused and log the clipper out. The others wait for the new token.
  const lock = `tiktok-refresh:${accountId}`;
  if (!tryLock(lock, 30_000)) {
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 500));
      const r = getSealedTokens(accountId);
      if (r?.access_token && r.access_expires_at && r.access_expires_at > now()) return unseal(r.access_token);
    }
    return null;
  }
  try {
    // another process may have refreshed it between our read and the lock
    const fresh = getSealedTokens(accountId);
    if (fresh?.access_token && fresh.access_expires_at && fresh.access_expires_at > now()) return unseal(fresh.access_token);
    if (!fresh?.refresh_token) return null;
    const t = await refreshTokens(unseal(fresh.refresh_token));
    saveSealedTokens(accountId, sealTokens(t)); // rotation: always store the NEW refresh token
    return t.access_token;
  } catch (e) {
    // invalid_grant = revoked / reused refresh token → user must log in again
    if (String((e as Error).message).includes("invalid_grant")) clearTokens(accountId);
    return null;
  } finally {
    unlock(lock);
  }
}
