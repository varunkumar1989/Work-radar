/*
  Online helper for the AI morning summary (runs on Vercel; uses Google Gemini's free tier).
  The key is read only from the GEMINI_API_KEY setting on the host. It is never written in a file.
  Fixed rules rank the work. This helper rebuilds the top 10 from the demo data, so the browser can
  only send what the manager changed; nobody can use this address to send their own text to the AI.
  Every answer passes the check in js/summary.js before it is returned. A failed check is an error,
  and the app then shows the summary written by the rules.
*/
const D = require("../js/data.js");
const E = require("../js/engine.js");
const S = require("../js/summary.js");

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
  const ctx = S.context(m, D);
  const prompt = S.buildPrompt(m, D);

  // The light model is quicker and less often busy; the bigger one is the backup.
  // Each model is asked first with the least "thinking" (slow thinking pushed answers past the time limit).
  // If a model refuses that setting, it is asked again without it.
  const models = [process.env.GEMINI_MODEL || "gemini-flash-lite-latest", "gemini-flash-latest"];
  const tries = [];
  models.forEach((model) => { tries.push({ model, thinking: { thinkingLevel: "minimal" } }, { model, thinking: null }); });
  const started = Date.now();
  const notes = [];
  for (const t of tries) {
    const left = 25000 - (Date.now() - started); // the browser gives up after 28 seconds
    if (left < 3000) break;
    if (!t.thinking && notes.length && !notes[notes.length - 1].refusedSetting) continue; // only retry when the setting was refused
    try {
      const config = { responseMimeType: "application/json", temperature: 0.3, maxOutputTokens: 800 };
      if (t.thinking) config.thinkingConfig = t.thinking;
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(t.model)}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: config }),
        signal: AbortSignal.timeout(Math.min(10000, left))
      });
      if (!r.ok) {
        // Google's own short error text helps fix set-up problems. It never contains the key.
        let msg = "";
        try { msg = String(((await r.json()).error || {}).message || "").replace(/AIza[\w-]+/g, "[key]").slice(0, 140); } catch (e) {}
        const err = new Error("Gemini answered " + r.status + (msg ? " (" + msg + ")" : ""));
        err.status = r.status;
        throw err;
      }
      const data = await r.json();
      const answer = JSON.parse(data.candidates[0].content.parts.map((p) => p.text || "").join(""));
      const lines = S.checkSummary(answer, ctx);
      if (!lines) throw new Error("Answer failed the checks");
      return res.status(200).json({ lines, model: t.model });
    } catch (e) {
      console.error(t.model + ": " + e.message);
      const why = e.name === "TimeoutError" ? "took too long" : /^(Gemini answered|Answer failed the checks)/.test(e.message) ? e.message : "unreadable answer";
      notes.push({ text: t.model + (t.thinking ? "" : " (plain)") + ": " + why, refusedSetting: !!t.thinking && e.status === 400 });
    }
  }
  const reason = notes.map((n) => n.text).join("; ") || "no time left";
  return res.status(502).json({ error: "AI summary unavailable", reason });
};
