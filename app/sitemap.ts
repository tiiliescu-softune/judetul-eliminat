// Built per request so it always uses the live domain (SITE_URL), not the build machine's.
export const dynamic = "force-dynamic";

import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { COUNTIES, countySlug } from "@/lib/counties";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const now = new Date();
  const pages: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: "hourly", priority: 1 },
    { url: `${base}/rezultate`, lastModified: now, changeFrequency: "hourly", priority: 0.9 },
    { url: `${base}/comentarii`, lastModified: now, changeFrequency: "hourly", priority: 0.8 },
    { url: `${base}/sustine`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${base}/termeni`, changeFrequency: "yearly", priority: 0.1 },
    { url: `${base}/confidentialitate`, changeFrequency: "yearly", priority: 0.1 },
  ];
  for (const c of COUNTIES) {
    pages.push({ url: `${base}/judet/${countySlug(c.code)}`, lastModified: now, changeFrequency: "daily", priority: 0.7 });
  }
  return pages;
}
