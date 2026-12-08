import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import {
  createSession,
  createUser,
  deleteOtherSessions,
  deleteSession,
  getAuthByUsername,
  setPasswordHash,
  userBySession,
  type Role,
  type User,
} from "./db";

const COOKIE = "cz_sid";

export function hashPassword(pw: string): string {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(pw, salt, 64).toString("hex")}`;
}
function verifyPassword(pw: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const a = Buffer.from(hash, "hex");
  const b = scryptSync(pw, salt, 64);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * ADMIN_USERS is an allow-list, never a way to BECOME admin: the admin role is only ever set in the
 * database by deploy/create-admin.mjs (or the dev seed). An account counts as admin only when its DB role
 * is admin AND its username is listed — so removing a name from ADMIN_USERS revokes it, and signing up
 * with a listed name gets an ordinary account.
 */
function admins(): Set<string> {
  return new Set(
    (process.env.ADMIN_USERS ?? (process.env.NODE_ENV === "production" ? "" : "admin"))
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  );
}

export async function currentUser(): Promise<User | null> {
  const t = (await cookies()).get(COOKIE)?.value;
  const u = t ? (userBySession(t) ?? null) : null;
  // a DB admin whose name was removed from ADMIN_USERS loses admin powers immediately
  if (u?.role === "admin" && !admins().has(u.username.toLowerCase())) return { ...u, role: "brand" };
  return u;
}

export async function requireUser(...roles: Role[]): Promise<User> {
  const u = await currentUser();
  if (!u) redirect("/login");
  if (roles.length && !roles.includes(u.role) && u.role !== "admin") redirect("/dashboard");
  return u;
}

/** Starts a session for an already-verified user (e.g. after Google sign-in). */
export async function startSession(userId: number) {
  const store = await cookies();
  // a token already in this browser (another account, or a planted one) is ended, never reused
  const prev = store.get(COOKIE)?.value;
  if (prev) deleteSession(prev);
  store.set(COOKIE, createSession(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function signUp(input: {
  username: string;
  displayName: string;
  password: string;
  role: "clipper" | "brand";
  phone: string;
}): Promise<string | null> {
  const username = input.username.trim();
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) return "bad_username";
  if (input.password.length < 8) return "bad_password";
  if (input.displayName.trim().length < 2) return "bad_display";
  if (getAuthByUsername(username)) return "username_taken";
  const u = createUser({
    username,
    displayName: input.displayName.trim().slice(0, 40),
    passwordHash: hashPassword(input.password),
    role: input.role,
    phone: input.phone.trim() || undefined,
  });
  await startSession(u.id);
  return null;
}

export async function signIn(username: string, password: string): Promise<string | null> {
  const a = getAuthByUsername(username.trim());
  if (!a || !verifyPassword(password, a.password_hash)) return "wrong_login";
  await startSession(a.id);
  return null;
}

export async function signOut() {
  const store = await cookies();
  const t = store.get(COOKIE)?.value;
  if (t) deleteSession(t);
  store.delete(COOKIE);
}

/** Change password after checking the current one; logs out every other device. */
export async function changePassword(user: User, current: string, next: string): Promise<string | null> {
  const a = getAuthByUsername(user.username);
  if (!a || !verifyPassword(current, a.password_hash)) return "wrong_password";
  if (next.length < 8) return "bad_password";
  setPasswordHash(user.id, hashPassword(next));
  const keep = (await cookies()).get(COOKIE)?.value;
  deleteOtherSessions(user.id, keep ?? "");
  return null;
}
