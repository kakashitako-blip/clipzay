import type { MetadataRoute } from "next";

// Keep crawlers on the public pages: /api routes are OAuth and data endpoints, not content.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/dashboard", "/brand/", "/demo/"] },
    sitemap: `${process.env.SITE_URL ?? "https://shalclip.com"}/sitemap.xml`,
  };
}
