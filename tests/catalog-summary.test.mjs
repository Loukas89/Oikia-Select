import test from "node:test";
import assert from "node:assert/strict";
import { catalogSummary } from "../lib/catalog-summary.ts";
import { demoProperties } from "../lib/demo-properties.ts";

test("each home page area opens a matching catalog filter", () => {
  const { listings, areas, types } = catalogSummary(demoProperties);
  assert.equal(listings, demoProperties.length);
  assert.equal(areas.length, 6);
  assert.equal(types, 4);
  for (const { name, count, href } of areas) {
    const url = new URL(href, "https://example.invalid");
    assert.equal(url.pathname, "/properties");
    assert.equal(url.searchParams.get("area"), name);
    assert.equal(count, demoProperties.filter((row) => row.area === name).length);
  }
});

test("publishing and withdrawing listings updates counts and area links", () => {
  const first = { area: "Νέα Σμύρνη & Κέντρο", type: "Διαμέρισμα" };
  const second = { area: "Νέα Σμύρνη & Κέντρο", type: "Μεζονέτα" };
  const { areas, types, listings } = catalogSummary([first, second]);
  assert.equal(types, 2);
  assert.equal(listings, 2);
  assert.equal(areas.length, 1);
  assert.equal(areas[0].count, 2);
  assert.equal(new URL(areas[0].href, "https://example.invalid").searchParams.get("area"), first.area);
  assert.equal(catalogSummary([first]).areas[0].count, 1);
  assert.deepEqual(catalogSummary([]), { listings: 0, areas: [], types: 0 });
});
