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

const { tracks } = require("../js/rules.js");
test("three launch tracks cover every task exactly once", () => {
  const tr = tracks(m, DEMO);
  assert.equal(tr.length, 3);
  const total = tr.reduce((a, t) => a + t.total, 0);
  assert.equal(total, DEMO.tasks.length);
  const ids = tr.flatMap((t) => t.items.map((i) => i.id));
  assert.equal(new Set(ids).size, ids.length);
});

test("a track with a Now task is at risk; its next decision is its top task", () => {
  const build = tracks(m, DEMO).find((t) => t.id === "build");
  assert.equal(build.status, "risk");
  assert.equal(build.next.id, build.items[0].id);
});

test("finishing every task in a track marks it done", () => {
  const stores = ["T6", "T12"];
  const m2 = buildModel(DEMO, Object.assign(emptyState(), { done: stores }));
  assert.equal(tracks(m2, DEMO).find((t) => t.id === "stores").status, "done");
});

const R2 = require("../js/rules.js");
test("20 people in 8 teams, every team lists at least one person", () => {
  assert.equal(DEMO.people.length, 20);
  assert.equal(Object.keys(m.teams).length, 8);
  Object.values(m.teams).forEach((t) => assert.ok(DEMO.people.some((p) => p.team === t.name), t.name));
});

test("job titles: CEO, business analyst, designer, AI developer, social media, marketing", () => {
  const title = (id) => DEMO.people.find((p) => p.id === id).title;
  assert.equal(title("varunk"), "Head & CEO");
  assert.equal(title("varun"), "Business Analyst");
  assert.equal(title("pooja"), "Product Designer");
  assert.equal(title("dhruvshree"), "AI Developer");
  assert.equal(title("anagha"), "Social Media Manager");
  assert.equal(title("mohit"), "Marketing Manager");
});

test("every email is unique and the two Varuns do not clash", () => {
  const email = (p) => p.email || p.name.split(" ")[0].toLowerCase() + "@skillnavora.in";
  const all = DEMO.people.map(email);
  assert.equal(new Set(all).size, all.length);
  assert.equal(email(DEMO.people.find((p) => p.id === "varun")), "varun@skillnavora.in");
});

test("people status: blocked, holding others up, away, or free", () => {
  const st = (id) => R2.peopleStatus(m, id).state;
  assert.equal(st("rohan"), "blocked");        // T3 waits on T1
  assert.equal(st("neha"), "holding");         // T2 holds up the launch checklist
  assert.equal(st("pooja"), "blocked");        // her T7 waits on T2, even though T1 holds up four tasks
  assert.equal(st("anagha"), "away");
  assert.equal(st("kabir"), "free");
});

test("a handoff is received by the first teammate who is not away", () => {
  assert.equal(R2.receiverOf(m, "Design").id, "meera");   // Anagha is away
  assert.equal(R2.receiverOf(m, "Sales").id, "karan");
});

test("insights: each has what, evidence, affected, why, next; the biggest knot is named", () => {
  const list = R2.insights(m, DEMO);
  assert.ok(list.length >= 3);
  list.forEach((i) => ["title", "what", "evidence", "affected", "why", "next"].forEach((k) => assert.ok(i[k], i.id + " " + k)));
  assert.ok(list.some((i) => i.kind === "fact" && /Approve the bundle price/.test(i.title)));
});

test("delivery figures add up with the model", () => {
  const d = R2.delivery(m, DEMO);
  assert.equal(d.kpis.length, 4);
  assert.match(d.kpis[0].value, /^\d of 3$/);
  assert.equal(d.knot.id, "T1");
  assert.ok(d.longest && d.longest.handoff);
});

test("sources: Slack, Jira, GitHub, Email counts cover their tasks", () => {
  const s = R2.sourcesSummary(m);
  assert.deepEqual(s.main.map((x) => x.name), ["Slack", "Jira", "GitHub", "Email"]);
  const open = s.main.concat(s.more).reduce((a, x) => a + x.open, 0);
  assert.equal(open, m.items.length);
  assert.equal(s.main.find((x) => x.name === "Email").key, "Gmail");
});

test("needs you: managers see unowned and handoff work; members only their own", () => {
  const v = R2.needsYou(m, "varun").map((i) => i.id);
  assert.ok(v.includes("T5"));              // unowned
  assert.ok(R2.needsYou(m, "rohan").every((i) => i.owner === "rohan"));
});

test("game layer: 10 points a change, 100 a level", () => {
  assert.deepEqual([R2.xpInfo(0).title, R2.xpInfo(0).level], ["Rookie", 1]);
  assert.equal(R2.xpInfo(10).level, 2);
  assert.equal(R2.xpInfo(10).title, "Operator");
  assert.equal(R2.xpInfo(3).toNext, 70);
});
