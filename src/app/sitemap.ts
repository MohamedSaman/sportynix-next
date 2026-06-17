import { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://sportynix.com";
  const routes = [
    "",
    "/about",
    "/blog",
    "/careers",
    "/community",
    "/contact",
    "/cookies",
    "/delete-account",
    "/gdpr",
    "/help",
    "/press",
    "/privacy",
    "/refund-policy",
    "/refund-request",
    "/status",
    "/terms",
  ];

  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" ? "daily" : "weekly",
    priority: route === "" ? 1.0 : 0.8,
  }));
}
