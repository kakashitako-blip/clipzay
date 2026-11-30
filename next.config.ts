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
