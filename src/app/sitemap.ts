import type { MetadataRoute } from "next";

const SITE_URL = "https://manvor.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: `${SITE_URL}/`,
      lastModified: "2026-12-06T00:00:00.000Z",
      changeFrequency: "weekly",
      priority: 1,
    },
  ];
}
