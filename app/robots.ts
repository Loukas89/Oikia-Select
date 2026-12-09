import type { MetadataRoute } from "next";
import { isPublicSite, siteUrl } from "@/lib/site-settings";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", ...(isPublicSite ? { allow: "/", disallow: "/api/" } : { disallow: "/" }) },
    sitemap: isPublicSite ? new URL("/sitemap.xml", siteUrl).href : undefined,
  };
}
