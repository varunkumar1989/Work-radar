/*
  The morning summary: what to show, and the check that runs before any AI text is shown.
  Pure functions only (no screen, no network, no storage), so they can be tested.
  Fixed rules decide the order of work. The AI only writes sentences about the top 10 items;
  it never ranks, assigns or closes anything.
*/
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.WR_SUMMARY = factory();
})(typeof self !== "undefined" ? self : this, function () {
  const MAX_ITEMS = 10, MAX_LINES = 3, MAX_CHARS = 240;
  const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  const MON = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
  const WD = "(?:(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\\s*,?\\s*)?";
  const LAUNCH_WORDS = /\b(launch|launches|launching|release|releases|releasing|ship|ships|shipping|shipped|go-live|go live)\b/i;
  const ID_IN_TEXT = /\b[A-Z]{2,5}-\d+\b/g;

  /* ---------- Plain date helpers (days as "2026-12-17"; no time zones involved) ---------- */
  const utc = (iso) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
  const addDays = (iso, n) => new Date(utc(iso) + n * 864e5).toISOString().slice(0, 10);
  const weekday = (iso) => new Date(utc(iso)).getUTCDay();
  const pad = (n) => String(n).padStart(2, "0");

  // Every day the text names, turned into a real date. `bad` marks a date that cannot be right
  // (such as "Tuesday 21 December" when the 21st is a Monday).
  function mentionedDates(text, today) {
    const year = +today.slice(0, 4), found = [];
    let rest = String(text).toLowerCase();
    const take = (re, read) => { rest = rest.replace(re, (...a) => { found.push(read(a)); return " "; }); };
    const explicit = (day, mon, wd) => {
      const iso = `${year}-${pad(MONTHS.indexOf(mon.slice(0, 3)) + 1)}-${pad(+day)}`;
      const real = !Number.isNaN(utc(iso)) && new Date(utc(iso)).getUTCDate() === +day;
      return { iso, bad: !real || (wd ? DAYS.indexOf(wd) !== weekday(iso) : false) };
    };
    take(new RegExp(`\\b${WD}(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MON}\\b`, "g"), (a) => explicit(a[2], a[3], a[1]));
    take(new RegExp(`\\b${WD}${MON}\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b`, "g"), (a) => explicit(a[3], a[2], a[1]));
    take(/\b(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/g, (a) =>
      ({ iso: addDays(today, (DAYS.indexOf(a[1]) - weekday(today) + 7) % 7), bad: false }));
    take(/\b(today|tonight)\b/g, () => ({ iso: today, bad: false }));
    take(/\btomorrow\b/g, () => ({ iso: addDays(today, 1), bad: false }));
    take(/\byesterday\b/g, () => ({ iso: addDays(today, -1), bad: false }));
    return found;
  }

  /* ---------- What the AI is allowed to know ---------- */
  // The top 10 items, already ranked by the rules.
  function topItems(m) { return m.active.slice(0, MAX_ITEMS); }

  function context(m, D) {
    const items = topItems(m);
    return {
      ids: items.map((i) => i.id),
      due: Object.fromEntries(items.map((i) => [i.id, i.due ? String(i.due).slice(0, 10) : null])),
      today: String(D.now).slice(0, 10),
      launch: D.launch.date
    };
  }

  /* ---------- The check ---------- */
  // Returns the cleaned lines if the answer is safe to show, otherwise null.
  // ctx = { ids: [top 10 ids], due: { id: "yyyy-mm-dd" | null }, today: "yyyy-mm-dd", launch: "yyyy-mm-dd" }
  function checkSummary(answer, ctx) {
    const allowed = new Set(ctx.ids);
    if (!answer || !Array.isArray(answer.lines) || !answer.lines.length || answer.lines.length > MAX_LINES) return null;
    const lines = [];
    for (const l of answer.lines) {
      if (!l || typeof l.text !== "string" || !l.text.trim() || l.text.length > MAX_CHARS) return null;
      if (!Array.isArray(l.ids) || l.ids.length < 1 || l.ids.length > 4) return null;
      if (!l.ids.every((id) => allowed.has(id))) return null;                       // 1. only the items we sent
      if (!(l.text.match(ID_IN_TEXT) || []).every((id) => allowed.has(id))) return null;
      const dueDays = new Set(l.ids.map((id) => ctx.due[id]).filter(Boolean));       // 2. days must match the facts
      const clauses = l.text.split(/[,;:—–]|\s-\s|\s(?:but|while|because|so)\s/i);
      for (const clause of clauses) {
        const launchTalk = LAUNCH_WORDS.test(clause);
        for (const d of mentionedDates(clause, ctx.today)) {
          if (d.bad) return null;
          if (launchTalk ? d.iso !== ctx.launch : !(dueDays.has(d.iso) || d.iso === ctx.launch)) return null;
        }
      }
      lines.push({ text: l.text.trim(), ids: l.ids.slice() });
    }
    return lines;
  }

  /* ---------- The summary written by the rules (used when the AI is off, down or fails the check) ---------- */
  function ruleSummary(m) {
    const top = m.active[0];
    if (!top) return [{ text: "Nothing is open. A good moment to plan next week.", ids: [] }];
    const lines = [{ text: `Start with “${top.title}”: ${top.reason.toLowerCase().replace(/ · /g, ", ")}.`, ids: [top.id] }];
    if (m.blocked.length) {
      const names = [...new Set(m.blocked.map((i) => (m.people[i.owner] ? m.people[i.owner].name.split(" ")[0] : "someone")))];
      lines.push({ text: `${names.join(" and ")} ${names.length > 1 ? "are" : "is"} blocked. Clearing the blocker protects the ${m.launch.risk === "On track" ? "schedule" : "Monday launch"}.`, ids: m.blocked.slice(0, 3).map((i) => i.id) });
    }
    const asks = m.decisions.filter((i) => i.id !== top.id);
    if (asks.length) lines.push({ text: `${asks.length} thing${asks.length > 1 ? "s need" : " needs"} your decision, starting with “${asks[0].title}”.`, ids: asks.slice(0, 3).map((i) => i.id) });
    const orphan = m.noOwner.filter((i) => i.id !== top.id && i.band !== "later");
    if (lines.length < MAX_LINES && orphan.length) lines.push({ text: `${orphan.length} more item${orphan.length > 1 ? "s have" : " has"} no owner yet.`, ids: orphan.slice(0, 3).map((i) => i.id) });
    return lines.slice(0, MAX_LINES);
  }

  // The instructions sent to the AI. Kept here so the rules and the request cannot drift apart.
  function buildPrompt(m, D) {
    const items = topItems(m).map((i) => ({
      id: i.id, title: i.title, detail: i.summary, source: i.source, band: i.band, status: i.status,
      owner: m.people[i.owner] ? m.people[i.owner].name : "nobody", due: i.due ? String(i.due).slice(0, 10) : "none", why: i.reason,
      lastMessage: i.thread && i.thread.length ? i.thread[i.thread.length - 1].text : null
    }));
    return [
      `You write the morning summary for Priya, an engineering manager. Today is Thursday ${D.now.slice(0, 10)} (17 December 2026).`,
      `The launch of ${D.launch.name} is on Monday 21 December 2026 (${D.launch.date}).`,
      "Write exactly 3 short sentences in plain English, most urgent first. Say what is at risk and what Priya should do.",
      "Use only the facts below. Do not re-rank or reorder anything: the items are already ranked by fixed rules.",
      "Each sentence is under 180 characters.",
      "Do not mention any day or date (no 'today', 'tomorrow' or weekday names), except that you may call the launch 'Monday's launch'.",
      "Each sentence lists the 1 to 4 item ids it is based on, taken only from the list. Do not write ids inside the sentence.",
      'Answer with JSON only: {"lines":[{"text":"...","ids":["..."]}]}',
      "Items, already ranked by rules:",
      JSON.stringify(items)
    ].join("\n");
  }

  return { MAX_ITEMS, MAX_LINES, mentionedDates, topItems, context, checkSummary, ruleSummary, buildPrompt };
});
