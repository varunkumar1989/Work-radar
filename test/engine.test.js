const test = require("node:test");
const assert = require("node:assert");
const D = require("../js/data.js");
const E = require("../js/engine.js");
const api = require("../api/summary.js");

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

test("an AI answer that names an unknown item is rejected", () => {
  assert.equal(E.checkSummary({ lines: [{ text: "Fix it", ids: ["PAY-999"] }] }, ["PAY-412"]), null);
  assert.equal(E.checkSummary({ lines: [{ text: "Fix PAY-999", ids: ["PAY-412"] }] }, ["PAY-412"]), null);
  assert.equal(E.checkSummary({ lines: [{ text: "Fix it", ids: ["PAY-412"] }] }, ["PAY-412"]).length, 1);
});

test("the helper calls the AI with rebuilt data only, and fails safely", async () => {
  const run = async (body) => {
    const res = { status(c) { this.code = c; return this; }, json(j) { this.body = j; return this; } };
    await api({ method: "POST", body }, res);
    return res;
  };
  const realFetch = global.fetch, realKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  assert.equal((await run({})).code, 503);
  process.env.GEMINI_API_KEY = "test-only";
  let sent = "";
  global.fetch = async (url, opts) => {
    sent = opts.body;
    return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: '{"lines":[{"text":"Act now.","ids":["MAIL-31"]}]}' }] } }] }) };
  };
  const good = await run({ changes: { "MAIL-31": { owner: "INJECTED TEXT" } } });
  assert.equal(good.code, 200);
  assert.ok(!sent.includes("INJECTED"));
  global.fetch = async () => ({ ok: false, status: 429 });
  assert.equal((await run({})).code, 502);
  global.fetch = realFetch;
  if (realKey) process.env.GEMINI_API_KEY = realKey; else delete process.env.GEMINI_API_KEY;
});
