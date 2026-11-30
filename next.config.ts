import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["*.trycloudflare.com", "*.loca.lt", "*.ngrok-free.app"],
  experimental: {
    // page / tab transitions via React <ViewTransition> (see app/components/client.tsx PageTransition)
    viewTransition: true,
    // payment / view-count screenshots are uploaded through server actions
    serverActions: { bodySizeLimit: "6mb" },
  },
};

export default nextConfig;
