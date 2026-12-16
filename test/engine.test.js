const test = require("node:test");
const assert = require("node:assert");
const D = require("../js/data.js");
const E = require("../js/engine.js");

const build = (changes) => E.build(D, changes, Date.parse(D.now));

test("the unowned customer problem ranks first and says why", () => {
  const top = build().active[0];
  assert.equal(top.id, "MAIL-31");
  assert.equal(top.band, "now");
  assert.match(top.reason, /Customers affected/);
});

test("the score is the sum of the reasons shown", () => {
  build().active.forEach((i) => assert.equal(i.score, i.why.reduce((n, w) => n + w.points, 0), i.id));
});

test("finishing a blocker unblocks the item waiting on it", () => {
  assert.equal(build().byId["PAY-421"].status, "blocked");
  assert.equal(build({ "PR-207": { status: "done", doneAt: D.now } }).byId["PAY-421"].status, "doing");
});

test("snoozed items leave the feed and come back when the time passes", () => {
  const until = Date.parse(D.now) + 1000;
  assert.ok(!build({ "SL-88": { snoozeUntil: until } }).active.some((i) => i.id === "SL-88"));
  assert.ok(E.build(D, { "SL-88": { snoozeUntil: until } }, until + 1).active.some((i) => i.id === "SL-88"));
});

test("applying the recovery plan raises launch health", () => {
  const changes = Object.fromEntries(E.plan(build()).map((s) => [s.id, { owner: s.owner }]));
  assert.ok(build(changes).health.score > build().health.score);
});

test("a what-if only previews", () => {
  assert.ok(E.whatIf(D, {}, "sick", Date.parse(D.now)).health.score < build().health.score);
  assert.ok(!D.people.find((p) => p.id === "arjun").away);
});


test("the ready-written message goes to whoever can unblock", () => {
  const m = build();
  const msg = E.nudge(m, m.byId["PAY-421"]);
  assert.equal(msg.to, "Arjun");
  assert.match(msg.text, /PR-207/);
  assert.notEqual(E.nudge(m, m.byId["PAY-412"]).to, "Nisha");
});
