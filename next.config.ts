import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["*.trycloudflare.com", "*.loca.lt", "*.ngrok-free.app"],
  experimental: {
    // page / tab transitions via React <ViewTransition> (see app/components/client.tsx PageTransition)
    viewTransition: true,
    // keep visited tabs in the client cache for 30 s so going back is instant (server actions still revalidate)
    staleTimes: { dynamic: 30 },
    // payment / view-count screenshots are uploaded through server actions
    serverActions: { bodySizeLimit: "6mb" },
  },
  // One host only. The login cookie is per host, and TikTok's registered redirect URI is https://shalclip.com/…, so a
  // visitor who signed in on www. came back from TikTok signed out and landed on the home page (2026-12-02, phone report).
  async redirects() {
    return [
      // Plain http:// was served as-is (Cloudflare does not force https here). The session cookie is Secure, so on http
      // the browser silently dropped it: login "worked" on the server but bounced back to /login every time, and Chrome
      // warned the form "is not secure" (iPhone Chrome, 2026-12-03). cf-visitor is set by Cloudflare's edge only.
      {
        source: "/:path*",
        has: [{ type: "header", key: "cf-visitor", value: '.*"scheme":"http".*' }],
        destination: "https://shalclip.com/:path*",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.shalclip.com" }],
        destination: "https://shalclip.com/:path*",
        permanent: true,
      },
    ];
  },
  async headers() {
    const security = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ];
    // HTTPS-only in production (shalclip.com is always served over TLS through Cloudflare)
    if (process.env.NODE_ENV === "production")
      security.push({ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" });
    // static images in public/ never change in place (new art gets a new name): let phones and Cloudflare keep them for 30 days
    const longCache = [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }];
    return [
      { source: "/:path*", headers: security },
      { source: "/campaign-samples/:file*", headers: longCache },
      { source: "/hero-cards/:file*", headers: longCache },
      { source: "/story/:file*", headers: longCache },
      { source: "/sample-avatars/:file*", headers: longCache },
      { source: "/brand/:file(.*\\.(?:svg|png|webp))", headers: longCache },
    ];
  },
};

export default nextConfig;
