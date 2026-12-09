import type { MetadataRoute } from "next";
import { getProperties } from "@/lib/property-catalog";
import { isPublicSite, siteUrl } from "@/lib/site-settings";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!isPublicSite || !siteUrl) return [];

  const properties = await getProperties();
  return ["/", "/properties", "/about", "/contact",
    ...properties.map(({ slug }) => `/properties/${slug}`),
  ].map((path) => ({ url: new URL(path, siteUrl).href }));
}
