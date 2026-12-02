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
    return [{ source: "/:path*", headers: security }];
  },
};

export default nextConfig;
