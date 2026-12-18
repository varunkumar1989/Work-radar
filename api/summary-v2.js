/*
  Online helper for the morning brief in Skillnavora Work Radar (work-radar-v2). Runs on Vercel, uses Google Gemini's free tier.
  The key is read only from the GEMINI_API_KEY setting on the host. It is never written in a file.
  Fixed rules rank the work. This helper rebuilds the ranking from the demo data plus a cleaned list of the
  manager's changes, so nobody can use this address to send their own text to the AI.
  Every answer passes the check in work-radar-v2/js/summary.js before it is returned; a failed check is an error,
  and the app then shows the brief written by the rules.
*/
const D = require("../work-radar-v2/js/data.js");
const R = require("../work-radar-v2/js/rules.js");
const S = require("../work-radar-v2/js/summary.js");

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const HAND = new Set(["waiting", "submitted", "changes"]);

function cleanState(input) {
  const s = R.emptyState();
  const ids = new Set(D.tasks.map((t) => t.id));
  const people = new Set(D.people.map((p) => p.id));
  const x = input && typeof input === "object" ? input : {};
  const list = (a) => (Array.isArray(a) ? a.filter((id) => ids.has(id)).slice(0, 50) : []);
  ["done", "accepted", "resolved", "escalated", "flagged", "snoozed"].forEach((k) => { s[k] = list(x[k]); });
  Object.entries(x.owners && typeof x.owners === "object" ? x.owners : {}).forEach(([id, p]) => {
    if (ids.has(id) && (p === null || p === "" || people.has(p))) s.owners[id] = p || null;
  });
  Object.entries(x.due && typeof x.due === "object" ? x.due : {}).forEach(([id, d]) => {
    if (ids.has(id) && typeof d === "string" && DATE.test(d)) s.due[id] = d;
  });
  Object.entries(x.hand && typeof x.hand === "object" ? x.hand : {}).forEach(([id, h]) => {
    if (ids.has(id) && HAND.has(h)) s.hand[id] = h;
  });
  Object.entries(x.away && typeof x.away === "object" ? x.away : {}).forEach(([id, v]) => {
    if (people.has(id)) s.away[id] = v === true;
  });
  return s;
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST" });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(503).json({ error: "AI is not set up" });

  let body = req.body;
  try { if (typeof body === "string") body = JSON.parse(body); } catch (e) { return res.status(400).json({ error: "Bad request" }); }
  const m = R.buildModel(D, cleanState(body && body.state));
  const ctx = S.context(m, D);
  const prompt = S.buildPrompt(m, D);

  // Same approach as the first app: the quick model twice, then the bigger one, with low "thinking" so it answers in time.
  const lite = process.env.GEMINI_MODEL || "gemini-flash-lite-latest";
  const tries = [
    { model: lite, thinking: { thinkingLevel: "minimal" } },
    { model: lite, thinking: { thinkingLevel: "minimal" } },
    { model: "gemini-flash-latest", thinking: { thinkingLevel: "low" } }
  ];
  const started = Date.now();
  const notes = [];
  for (const t of tries) {
    const left = 25000 - (Date.now() - started);
    if (left < 3000) break;
    try {
      const config = { responseMimeType: "application/json", temperature: 0.3, maxOutputTokens: 800, thinkingConfig: t.thinking };
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(t.model)}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: config }),
        signal: AbortSignal.timeout(Math.min(10000, left))
      });
      if (!r.ok) {
        let msg = "";
        try { msg = String(((await r.json()).error || {}).message || "").replace(/AIza[\w-]+/g, "[key]").slice(0, 140); } catch (e) {}
        throw new Error("Gemini answered " + r.status + (msg ? " (" + msg + ")" : ""));
      }
      const data = await r.json();
      const answer = JSON.parse(data.candidates[0].content.parts.map((p) => p.text || "").join(""));
      const lines = S.checkSummary(answer, ctx);
      if (!lines) throw new Error("Answer failed the checks");
      return res.status(200).json({ lines, model: t.model });
    } catch (e) {
      console.error(t.model + ": " + e.message);
      const why = e.name === "TimeoutError" ? "took too long" : /^(Gemini answered|Answer failed the checks)/.test(e.message) ? e.message : "unreadable answer";
      notes.push(t.model + ": " + why);
    }
  }
  return res.status(502).json({ error: "AI summary unavailable", reason: notes.join("; ") || "no time left" });
};

module.exports.cleanState = cleanState;
