import { test } from "node:test";
import assert from "node:assert/strict";
import { seedDemo, reduceDemo, stateSchema } from "../lib/demo-workspace.ts";
import { demoProperties } from "../lib/demo-properties.ts";
const listings = demoProperties.map((p) => ({ ...p, published: true }));
const seed = () => seedDemo(listings, new Date("2026-12-10T12:00:00Z"));
const action = {
  type: "lead",
  id: "test-request",
  at: "2026-12-10T12:05:00Z",
  value: {
    name: "Tester Demo",
    email: "tester@example.com",
    phone: "",
    message: "Please arrange a viewing",
    propertyId: 1,
    budget: 900000,
    area: "Γλυφάδα, Αθήνα",
  },
};
test("enquiry persists, creates a simulated receipt and retries do not duplicate it", () => {
  const s = seed();
  const next = reduceDemo(s, action);
  assert.equal(next.leads.length, s.leads.length + 1);
  assert.equal(next.outbox[0].to, "tester@example.com");
  assert.deepEqual(reduceDemo(next, action), next);
  assert.equal(s.outbox.length, 0);
  assert.deepEqual(stateSchema.parse(JSON.parse(JSON.stringify(next))), next);
});
test("withdrawal removes availability and refuses new enquiries", () => {
  const s = seed();
  const next = reduceDemo(s, {
    type: "listing",
    value: { ...s.properties[0], published: false },
  });
  assert.throws(() => reduceDemo(next, action), /διαθέσιμο/);
  assert.equal(next.leads.length, s.leads.length);
});
test("assignment and stage changes retain audit history", () => {
  const s = reduceDemo(seed(), action);
  const next = reduceDemo(s, {
    type: "updateLead",
    id: action.id,
    stage: "Επίσκεψη",
    agent: "Σοφία Demo",
    at: action.at,
  });
  assert.equal(next.leads[0].agent, "Σοφία Demo");
  assert.equal(next.leads[0].history.length, 2);
  assert.equal(s.leads[0].stage, "Νέο");
});
test("task and offer lifecycle with referential checks", () => {
  let s = reduceDemo(seed(), action);
  s = reduceDemo(s, {
    type: "task",
    value: {
      id: "task-x",
      leadId: action.id,
      title: "Viewing",
      at: action.at,
      done: false,
      kind: "Επίσκεψη",
    },
  });
  s = reduceDemo(s, { type: "toggleTask", id: "task-x" });
  assert.equal(s.tasks[0].done, true);
  s = reduceDemo(s, {
    type: "offer",
    value: {
      id: "offer-x",
      leadId: action.id,
      amount: 750000,
      status: "Εκκρεμεί",
    },
  });
  s = reduceDemo(s, {
    type: "offer",
    value: { ...s.offers[0], status: "Αποδεκτή" },
  });
  assert.equal(s.offers[0].status, "Αποδεκτή");
  assert.throws(() =>
    reduceDemo(s, {
      type: "offer",
      value: { id: "bad", leadId: "unknown", amount: 1, status: "Εκκρεμεί" },
    }),
  );
});
test("new listing, validation, favorites and reset isolation", () => {
  let s = seed();
  s = reduceDemo(s, {
    type: "listing",
    value: { ...s.properties[0], id: 99, title: "New listing" },
  });
  assert.equal(s.properties.length, listings.length + 1);
  assert.throws(() =>
    reduceDemo(s, {
      type: "listing",
      value: { ...s.properties[0], price: -1 },
    }),
  );
  assert.throws(() =>
    reduceDemo(s, {
      type: "listing",
      value: { ...s.properties[0], image: "javascript:alert(1)" },
    }),
  );
  s = reduceDemo(s, { type: "favorite", id: 99 });
  assert.deepEqual(s.favorites, [99]);
  s = reduceDemo(s, { type: "favorite", id: 99 });
  assert.deepEqual(s.favorites, []);
  assert.equal(seed().properties.length, listings.length);
  assert.equal(stateSchema.safeParse({ version: 0 }).success, false);
});

test("uploaded cover survives reload, HTTPS gallery stays valid, transient URLs are rejected", () => {
  const s = seed();
  const id = "photo:" + crypto.randomUUID();
  const p = s.properties[0];
  const value = { ...p, image: id, gallery: [p.image] };
  const saved = reduceDemo(s, { type: "listing", value });
  const hydrated = stateSchema.parse(JSON.parse(JSON.stringify(saved)));
  assert.deepEqual(hydrated.properties.find(x => x.id === p.id), value);
  for (const gallery of [["blob:https://example.com/tmp"], ["photo:bad"], Array(9).fill(id)]) {
    assert.throws(() => reduceDemo(s, { type: "listing", value: { ...value, gallery } }));
  }
});
