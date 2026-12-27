import type { MetadataRoute } from "next";

const BASE_URL = "https://elite.aiktc.ac.in";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = ["", "/about", "/events", "/team", "/join", "/contact"];
  return routes.map((route) => ({
    url: `${BASE_URL}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "/events" ? "weekly" : "monthly",
    priority: route === "" ? 1 : 0.8,
  }));
}
