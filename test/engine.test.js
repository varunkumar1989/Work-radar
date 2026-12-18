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

/* ---------- Morning summary: the check that runs before any AI text is shown ---------- */
const S = require("../js/summary.js");
const ctx = () => S.context(build(), D);
const say = (text, ids) => ({ lines: [{ text, ids }] });

test("an AI sentence that cites an unknown item is rejected", () => {
  assert.equal(S.checkSummary(say("Fix the payment page first.", ["PAY-999"]), ctx()), null);       // id not sent to the AI
  assert.equal(S.checkSummary(say("Fix PAY-999 first.", ["MAIL-31"]), ctx()), null);                // unknown id written in the text
  assert.equal(S.checkSummary(say("Fix the retry errors.", ["PAY-409"]), ctx()), null);              // real item, but not in the top 10
});

test("'the release is today' is rejected because the launch is Monday 21 December", () => {
  assert.equal(D.launch.date, "2026-12-21");
  assert.equal(S.checkSummary(say("The release is today.", ["MAIL-31"]), ctx()), null);
  assert.equal(S.checkSummary(say("The launch is on Friday.", ["MAIL-31"]), ctx()), null);
  assert.equal(S.checkSummary(say("The launch is on 20 December.", ["MAIL-31"]), ctx()), null);
  assert.equal(S.checkSummary(say("The launch is on Tuesday 21 December.", ["MAIL-31"]), ctx()), null); // 21 December is a Monday
});

test("a correct answer passes", () => {
  const good = { lines: [
    { text: "The payment page fails for saved cards and nobody owns it, so assign a backend owner today.", ids: ["MAIL-31"] },
    { text: "Monday's launch is at risk while the double-charge review is due today.", ids: ["PR-207"] },
    { text: "The security checklist is due tomorrow and needs your decision.", ids: ["MAIL-35"] }
  ] };
  const out = S.checkSummary(good, ctx());
  assert.equal(out.length, 3);
  assert.deepEqual(out[0].ids, ["MAIL-31"]);
  assert.equal(S.checkSummary(say("The launch is on Monday 21 December.", ["MAIL-31"]), ctx()).length, 1);
});

test("a day that does not match the item's due date is rejected", () => {
  assert.equal(S.checkSummary(say("The security checklist is due today.", ["MAIL-35"]), ctx()), null);   // it is due tomorrow
  assert.equal(S.checkSummary({ lines: [1, 2, 3, 4].map((n) => ({ text: "Go.", ids: ["MAIL-31"] })) }, ctx()), null); // more than 3 sentences
});

test("the summary written by the rules names the top item and passes its own check", () => {
  const m = build(), lines = S.ruleSummary(m);
  assert.equal(m.active[0].id, "MAIL-31");
  assert.ok(lines[0].ids.includes("MAIL-31"));
  assert.ok(lines[0].text.includes("Payment page fails for saved cards"));
  assert.ok(S.checkSummary({ lines }, S.context(m, D)));
});

test("the AI request only holds the top 10 ranked items and never asks for a re-rank", () => {
  const m = build(), prompt = S.buildPrompt(m, D);
  assert.equal(S.topItems(m).length, 10);
  assert.ok(prompt.includes("MAIL-31") && !prompt.includes(m.active[10].id));
  assert.match(prompt, /Do not re-rank/);
});

test("the helper calls the AI with rebuilt data only, and fails safely", async () => {
  const api = require("../api/summary.js");
  const run = async (body) => {
    const res = { status(c) { this.code = c; return this; }, json(j) { this.body = j; return this; } };
    await api({ method: "POST", body }, res);
    return res;
  };
  const realFetch = global.fetch, realKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  assert.equal((await run({})).code, 503);                      // no key: the app falls back to the rules
  process.env.GEMINI_API_KEY = "test-only";
  let sent = "";
  const reply = (text) => async (url, opts) => { sent = opts.body; return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) }; };
  global.fetch = reply('{"lines":[{"text":"Assign an owner to the payment page today.","ids":["MAIL-31"]}]}');
  const good = await run({ changes: { "MAIL-31": { owner: "INJECTED TEXT" } } });
  assert.equal(good.code, 200);
  assert.ok(!sent.includes("INJECTED"));
  global.fetch = reply('{"lines":[{"text":"The release is today.","ids":["MAIL-31"]}]}');   // fails the date check
  assert.equal((await run({})).code, 502);
  global.fetch = async () => ({ ok: false, status: 429 });
  assert.equal((await run({})).code, 502);
  global.fetch = realFetch;
  if (realKey) process.env.GEMINI_API_KEY = realKey; else delete process.env.GEMINI_API_KEY;
});
