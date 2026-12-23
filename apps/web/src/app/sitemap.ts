import type { MetadataRoute } from "next";
import { LEGAL_LINKS, getSiteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  const page = (path: string, priority: number) => ({
    url: `${siteUrl}${path}`,
    lastModified: new Date(),
    priority,
  });
  return [
    page("", 1),
    page("/about", 0.6),
    page("/contact", 0.6),
    ...LEGAL_LINKS.map((l) => page(l.href, 0.3)),
  ];
}
