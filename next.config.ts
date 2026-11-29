import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["*.trycloudflare.com", "*.loca.lt", "*.ngrok-free.app"],
  experimental: {
    // payment / view-count screenshots are uploaded through server actions
    serverActions: { bodySizeLimit: "6mb" },
  },
};

export default nextConfig;
