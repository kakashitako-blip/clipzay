import type { MetadataRoute } from "next";

// Tells Google which pages it can open. Since the sign-in wall (proxy.ts, 2026-12-10) only these are public.
export const dynamic = "force-dynamic";

const BASE = process.env.SITE_URL ?? "https://shalclip.com";
const PAGES: { path: string; priority: number; freq: "daily" | "weekly" | "monthly" }[] = [
  { path: "/signup", priority: 1, freq: "weekly" },
  { path: "/login", priority: 0.5, freq: "monthly" },
  { path: "/terms", priority: 0.2, freq: "monthly" },
  { path: "/privacy", priority: 0.2, freq: "monthly" },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((p) => ({ url: `${BASE}${p.path}`, changeFrequency: p.freq, priority: p.priority }));
}
