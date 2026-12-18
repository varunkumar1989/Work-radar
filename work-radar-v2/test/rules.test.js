const test = require("node:test");
const assert = require("node:assert/strict");
const DEMO = require("../js/data.js");
const { RULES, dayDiff, buildModel } = require("../js/rules.js");

const m = buildModel(DEMO, null);
const item = (id) => m.items.find((i) => i.id === id);

test("day difference counts whole days", () => {
  assert.equal(dayDiff("2026-12-18", "2026-12-18"), 0);
  assert.equal(dayDiff("2026-12-17", "2026-12-18"), -1);
  assert.equal(dayDiff("2026-12-20", "2026-12-18"), 2);
});

test("a task waiting on an open task is blocked and shows which one", () => {
  assert.equal(item("T3").blocker, "T1");
  assert.ok(item("T3").reasons.some((r) => /Waiting on T1/.test(r.label)));
});

test("a done blocker no longer blocks", () => {
  const m2 = buildModel(DEMO, { done: ["T1"], owners: {}, accepted: [] });
  assert.equal(m2.byId.T3.blocker, undefined);
  assert.equal(m2.items.find((i) => i.id === "T3").blocker, null);
});

test("the top task sums its listed points", () => {
  const top = m.items[0];
  const sum = top.reasons.reduce((a, r) => a + r.pts, 0);
  assert.equal(top.score, sum);
});

test("T1 holds up T3, T4 and everything after them", () => {
  assert.deepEqual(m.downstream("T1").sort(), ["T3", "T4", "T5", "T6"]);
});

test("bands follow the thresholds", () => {
  m.items.forEach((i) => {
    if (i.band === "now") assert.ok(i.score >= RULES.bands[0].min);
    if (i.band === "later") assert.ok(i.score < RULES.bands[1].min);
  });
});

test("health starts at 100 and drops for overdue, blocked, unowned and unaccepted work", () => {
  // T6 overdue, T3/T4/T5/T6/T7 blocked (5 times 5), T5 has no owner, T4 handoff waiting
  assert.equal(m.counts.overdue, 1);
  assert.equal(m.health, Math.max(0, 100 - 10 * m.counts.overdue - 5 * m.counts.blocked - 5 * m.counts.noOwner - 5 * m.counts.handoffs - 5 * m.counts.away));
});

test("finishing the blocker raises health", () => {
  const after = buildModel(DEMO, { done: ["T1"], owners: {}, accepted: [] });
  assert.ok(after.health > m.health);
});

const { recoveryPlan, applyMoves, whatIf, sees, emptyState } = require("../js/rules.js");

test("recovery plan suggests at most three moves and raises health", () => {
  const plan = recoveryPlan(m);
  assert.ok(plan.length >= 1 && plan.length <= 3);
  const after = buildModel(DEMO, applyMoves(emptyState(), plan));
  assert.ok(after.health > m.health, `${m.health} -> ${after.health}`);
});

test("applying the plan never changes the seed data", () => {
  const copy = JSON.stringify(DEMO);
  applyMoves(emptyState(), recoveryPlan(m));
  assert.equal(JSON.stringify(DEMO), copy);
});

test("what-if: someone away lowers health when they own open work", () => {
  const r = whatIf(DEMO, emptyState(), "pooja");
  assert.ok(r.healthAfter < r.healthBefore, `${r.healthBefore} -> ${r.healthAfter}`);
  assert.ok(r.affected.includes("T1"));
});

test("handoff states: changes requested scores, accepted clears it", () => {
  const t11 = m.items.find((i) => i.id === "T11");
  assert.ok(t11.reasons.some((r) => /Changes requested/.test(r.label)));
  const acc = buildModel(DEMO, Object.assign(emptyState(), { accepted: ["T11"] }));
  assert.equal(acc.items.find((i) => i.id === "T11").handoff, null);
});

test("viewers: manager sees all, member sees only own work", () => {
  const all = m.items.filter((i) => sees(m, "varun", i)).length;
  const own = m.items.filter((i) => sees(m, "rohan", i));
  assert.equal(all, m.items.length);
  assert.ok(own.every((i) => i.owner === "rohan"));
});

test("snoozed work leaves the ranking but is not lost", () => {
  const s = buildModel(DEMO, Object.assign(emptyState(), { snoozed: ["T8"] }));
  assert.ok(!s.items.some((i) => i.id === "T8"));
  assert.deepEqual(s.snoozed, ["T8"]);
});
