import type { Property } from "./properties";

export function catalogSummary(properties: Pick<Property, "area" | "type">[]) {
  const counts = new Map<string, number>();
  const types = new Set<string>();
  for (const { area, type } of properties) {
    counts.set(area, (counts.get(area) ?? 0) + 1);
    types.add(type);
  }
  const areas = Array.from(counts, ([name, count]) => ({
    name,
    count,
    href: `/properties?area=${encodeURIComponent(name)}`,
  })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "el"));

  return { listings: properties.length, areas, types: types.size };
}
