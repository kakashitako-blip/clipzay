// Sign-in wall (owner, 2026-12-10): a visitor without an account sees the Google sign-up page before anything else.
// This is only an optimistic cookie check so pages stay fast; every page, action and API still checks the session itself.
// After signing in, the visitor is sent back to the page they first asked for (cz_next cookie, read by lib/next-path.ts).
import { NextResponse, type NextRequest } from "next/server";

// Open without an account: the auth pages, the legal pages (Google sign-in needs terms and privacy public),
// and every /api route (each one checks its own auth; webhooks, cron and the Google callback must stay reachable).
const OPEN = ["/login", "/signup", "/terms", "/privacy"];

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (req.cookies.has("cz_sid") || OPEN.some((p) => pathname === p || pathname.startsWith(p + "/"))) return NextResponse.next();
  const res = NextResponse.redirect(new URL("/signup", req.url), 307);
  if (pathname !== "/" && req.method === "GET") {
    res.cookies.set("cz_next", (pathname + search).slice(0, 300), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 1800, secure: process.env.NODE_ENV === "production" });
  }
  return res;
}

export const config = {
  // everything except API routes, Next's own files, and files with an extension (public/ images, videos, robots.txt, sitemap.xml, icons)
  matcher: ["/((?!api/|_next/|.*\\.[a-zA-Z0-9]+$).*)"],
};
