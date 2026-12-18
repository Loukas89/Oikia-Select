import { connection } from "next/server";
import { cache } from "react";
import { demoProperties } from "./demo-properties";
import { isPublicSite } from "./site-settings";
import type { Property } from "./properties";

type PropertyRow = Pick<Property, "id" | "slug"> & {
  details: Omit<Property, "id" | "slug">;
};

export function isSupabaseConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}

async function fetchProperties(slug?: string): Promise<Property[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url && !key) {
    if (isPublicSite) throw new Error("Public listings require Supabase.");
    return slug ? demoProperties.filter((property) => property.slug === slug) : demoProperties;
  }

  if (!url || !key || !key.startsWith("sb_publishable_")) {
    throw new Error("Set the Supabase URL and publishable key to enable the catalog.");
  }

  await connection();

  const endpoint = new URL("/rest/v1/properties", url);
  endpoint.searchParams.set("select", "id,slug,details");
  endpoint.searchParams.set("order", "id.asc");
  if (slug) {
    endpoint.searchParams.set("slug", `eq.${slug}`);
    endpoint.searchParams.set("limit", "1");
  }

  const properties: Property[] = [];
  const pageSize = 100;
  for (let offset = 0; ; offset += pageSize) {
    if (!slug) {
      endpoint.searchParams.set("limit", String(pageSize));
      endpoint.searchParams.set("offset", String(offset));
    }

    const response = await fetch(endpoint, {
      headers: { apikey: key },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      throw new Error(`Supabase property catalog request failed (${response.status}).`);
    }

    const rows: PropertyRow[] = await response.json();
    properties.push(...rows.map(({ id, slug, details }) => ({ ...details, id, slug })));
    if (slug || rows.length < pageSize) break;
  }

  if (!isPublicSite) return properties;
  const samples = new Set(demoProperties.map((property) => property.slug));
  return properties.filter((property) => !samples.has(property.slug));
}

export const getProperties = cache(() => fetchProperties());

export const findProperty = cache(async (slug: string) => {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return undefined;
  }
  const [property] = await fetchProperties(slug);
  return property;
});
