import type { MetadataRoute } from "next";
import { listActiveCampaigns } from "@/lib/db";

// Tells Google which pages are real content: the public pages plus every live campaign.
// Built on each request so new campaigns show up without a redeploy.
export const dynamic = "force-dynamic";

const BASE = process.env.SITE_URL ?? "https://shalclip.com";
const PAGES: { path: string; priority: number; freq: "daily" | "weekly" | "monthly" }[] = [
  { path: "/", priority: 1, freq: "daily" },
  { path: "/campaigns", priority: 0.9, freq: "daily" },
  { path: "/brands", priority: 0.8, freq: "weekly" },
  { path: "/how-it-works", priority: 0.7, freq: "monthly" },
  { path: "/guide", priority: 0.7, freq: "monthly" },
  { path: "/help", priority: 0.6, freq: "monthly" },
  { path: "/ugc", priority: 0.6, freq: "monthly" },
  { path: "/leaderboard", priority: 0.6, freq: "daily" },
  { path: "/signup", priority: 0.5, freq: "monthly" },
  { path: "/terms", priority: 0.2, freq: "monthly" },
  { path: "/privacy", priority: 0.2, freq: "monthly" },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: MetadataRoute.Sitemap = PAGES.map((p) => ({ url: `${BASE}${p.path}`, changeFrequency: p.freq, priority: p.priority }));
  const campaigns: MetadataRoute.Sitemap = listActiveCampaigns().map((c) => ({
    url: `${BASE}/campaigns/${c.id}`,
    changeFrequency: "daily",
    priority: 0.8,
  }));
  return [...pages, ...campaigns];
}
