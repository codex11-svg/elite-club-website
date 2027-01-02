import type { MetadataRoute } from "next";
import { pages, siteUrl } from "@/lib/seo";
import { collections } from "@/lib/discover";

export default function sitemap(): MetadataRoute.Sitemap {
  return [...Object.keys(pages), ...collections.map(name => "/" + name)]
    .map(path => ({url:new URL(path,siteUrl).href}));
}
