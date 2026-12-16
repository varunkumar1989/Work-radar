/*
  Online helper for the AI summary (runs on Vercel; uses Google Gemini's free tier).
  The key is read from the GEMINI_API_KEY setting on the host. It is never written in a file.
  The browser sends only what the manager changed. The text sent to the AI is rebuilt here
  from the demo data, so nobody can use this address to send their own text to the AI.
*/
const D = require("../js/data.js");
const E = require("../js/engine.js");

function cleanChanges(input) {
  const out = {};
  const ids = new Set(D.items.map((i) => i.id));
  const people = new Set(D.people.map((p) => p.id));
  Object.entries(input && typeof input === "object" ? input : {}).forEach(([id, c]) => {
    if (!ids.has(id) || !c) return;
    const safe = {};
    if (people.has(c.owner)) safe.owner = c.owner;
    if (c.status === "done" || c.status === "todo") safe.status = c.status;
    if (Number.isFinite(c.snoozeUntil)) safe.snoozeUntil = c.snoozeUntil;
    out[id] = safe;
  });
  return out;
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST" });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(503).json({ error: "AI is not set up" });

  let body = req.body;
  try { if (typeof body === "string") body = JSON.parse(body); } catch (e) { return res.status(400).json({ error: "Bad request" }); }
  const m = E.build(D, cleanChanges(body && body.changes), Date.now());
  const items = m.active.slice(0, 10).map((i) => ({
    id: i.id, title: i.title, detail: i.summary, source: i.source, status: i.status, band: i.band,
    owner: m.people[i.owner] ? m.people[i.owner].name : "nobody", why: i.reason,
    lastMessage: i.thread.length ? i.thread[i.thread.length - 1].text : null
  }));
  const prompt = [
    "You write the morning summary for Priya, an engineering manager. Today is Thursday 17 December 2026.",
    "The launch of One-tap Checkout is on Monday 21 December.",
    "Write 3 or 4 short sentences in plain English, most urgent first. Say what is at risk and what Priya should do.",
    "Use only the facts below. Each sentence lists the 1 to 4 item ids it is based on. Do not write ids inside the sentence.",
    'Answer with JSON only: {"lines":[{"text":"...","ids":["..."]}]}',
    "Items, already ranked by rules (do not re-rank):",
    JSON.stringify(items)
  ].join("\n");

  // The light model is quicker and less often busy. The bigger one is the backup.
  const models = [process.env.GEMINI_MODEL || "gemini-flash-lite-latest", "gemini-flash-latest"];
  const ids = items.map((i) => i.id);
  let failure;
  for (const model of models) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json" } }),
        signal: AbortSignal.timeout(12000)
      });
      if (!r.ok) throw new Error("Gemini answered " + r.status);
      const data = await r.json();
      const answer = JSON.parse(data.candidates[0].content.parts.map((p) => p.text || "").join(""));
      const lines = E.checkSummary(answer, ids);
      if (!lines) throw new Error("Answer failed the checks");
      return res.status(200).json({ lines });
    } catch (e) {
      console.error(model + ": " + e.message);
      failure = e;
    }
  }
  // A short, safe reason to help fix set-up problems. It never includes the key or the AI's text.
  const reason = failure.name === "TimeoutError" ? "Gemini took too long" : /^(Gemini answered \d+|Answer failed the checks)$/.test(failure.message) ? failure.message : "Unreadable answer";
  return res.status(502).json({ error: "AI summary unavailable", reason });
};
