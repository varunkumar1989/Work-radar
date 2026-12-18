/*
  Morning brief for Skillnavora Work Radar: the prompt, and the check that runs before any AI text is shown.
  Pure functions (no screen, no network, no storage), so they can be tested.
  Fixed rules decide the order. The AI only writes up to three sentences about the top 10 ranked tasks;
  it never ranks, assigns or closes anything.
*/
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.WR_BRIEF = factory();
})(typeof self !== "undefined" ? self : this, function () {
  var MAX_ITEMS = 10, MAX_LINES = 3, MAX_CHARS = 240;
  var DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  var MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  var MON = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
  var WD = "(?:(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\\s*,?\\s*)?";
  var LAUNCH_WORDS = /\b(launch|launches|launching|release|releases|go-live|go live|goes live|live)\b/i;
  var ID_IN_TEXT = /\b[TN]\d{1,3}\b/g;

  function utc(iso) { return Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)); }
  function addDays(iso, n) { return new Date(utc(iso) + n * 864e5).toISOString().slice(0, 10); }
  function weekday(iso) { return new Date(utc(iso)).getUTCDay(); }
  function pad(n) { return String(n).padStart(2, "0"); }

  /* Every day the text names, as a real date. `bad` marks one that cannot be right ("Tuesday 21 December"). */
  function mentionedDates(text, today) {
    var year = +today.slice(0, 4), found = [];
    var rest = String(text).toLowerCase();
    function take(re, read) { rest = rest.replace(re, function () { found.push(read(arguments)); return " "; }); }
    function explicit(day, mon, wd) {
      var iso = year + "-" + pad(MONTHS.indexOf(mon.slice(0, 3)) + 1) + "-" + pad(+day);
      var real = !isNaN(utc(iso)) && new Date(utc(iso)).getUTCDate() === +day;
      return { iso: iso, bad: !real || (wd ? DAYS.indexOf(wd) !== weekday(iso) : false) };
    }
    take(new RegExp("\\b" + WD + "(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?" + MON + "\\b", "g"), function (a) { return explicit(a[2], a[3], a[1]); });
    take(new RegExp("\\b" + WD + MON + "\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b", "g"), function (a) { return explicit(a[3], a[2], a[1]); });
    take(/\b(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/g, function (a) {
      return { iso: addDays(today, (DAYS.indexOf(a[1]) - weekday(today) + 7) % 7), bad: false };
    });
    take(/\b(today|tonight)\b/g, function () { return { iso: today, bad: false }; });
    take(/\btomorrow\b/g, function () { return { iso: addDays(today, 1), bad: false }; });
    take(/\byesterday\b/g, function () { return { iso: addDays(today, -1), bad: false }; });
    return found;
  }

  function topItems(m) { return m.items.slice(0, MAX_ITEMS); }

  function context(m, D) {
    var items = topItems(m);
    var due = {};
    items.forEach(function (i) { due[i.id] = i.due; });
    return { ids: items.map(function (i) { return i.id; }), due: due, today: D.today, launch: D.project.goes_live };
  }

  /* Split a sentence into clauses so a date is judged next to the words it belongs to. */
  function clauses(text) {
    return String(text).split(/[,;:\u2014\u2013]| - |\b(?:but|while|because|so)\b/i).map(function (c) { return c.trim(); }).filter(Boolean);
  }

  /* Returns the clean lines, or null if anything is wrong. */
  function checkSummary(answer, ctx) {
    var lines = answer && Array.isArray(answer.lines) ? answer.lines : null;
    if (!lines || lines.length < 1 || lines.length > MAX_LINES) return null;
    var out = [];
    for (var k = 0; k < lines.length; k++) {
      var l = lines[k] || {};
      var text = typeof l.text === "string" ? l.text.trim() : "";
      var ids = Array.isArray(l.ids) ? l.ids.map(String) : [];
      if (!text || text.length > MAX_CHARS || ids.length < 1 || ids.length > 4) return null;
      if (ids.some(function (id) { return ctx.ids.indexOf(id) < 0; })) return null;
      var inText = text.match(ID_IN_TEXT) || [];
      if (inText.some(function (id) { return ids.indexOf(id) < 0; })) return null;
      var cs = clauses(text);
      for (var c = 0; c < cs.length; c++) {
        var dates = mentionedDates(cs[c], ctx.today);
        if (dates.some(function (d) { return d.bad; })) return null;
        if (LAUNCH_WORDS.test(cs[c])) {
          if (dates.some(function (d) { return d.iso !== ctx.launch; })) return null;
        } else {
          var allowed = ids.map(function (id) { return ctx.due[id]; }).concat([ctx.launch]);
          if (dates.some(function (d) { return allowed.indexOf(d.iso) < 0; })) return null;
        }
      }
      out.push({ text: text, ids: ids });
    }
    return out;
  }

  /* The summary written by the rules: used when the AI is off, slow or fails the check. */
  function ruleSummary(m) {
    var lines = [];
    var top = m.items[0];
    if (top) lines.push({ text: "Start with “" + top.title + "”: " + top.reasons.slice(0, 3).map(function (r) { return r.label.toLowerCase(); }).join(", ") + ".", ids: [top.id] });
    var blocked = m.items.filter(function (i) { return i.blocker; });
    if (blocked.length) {
      var knot = blocked[0].blocker;
      var inTop = topItems(m).some(function (i) { return i.id === knot; });
      lines.push({ text: blocked.length + " " + (blocked.length === 1 ? "task is" : "tasks are") + " waiting on another task" + (inTop ? "; the biggest knot is " + knot : "") + ".",
        ids: inTop && knot !== blocked[0].id ? [blocked[0].id, knot] : [blocked[0].id] });
    }
    if (m.handoffs.length) lines.push({ text: m.handoffs.length + " " + (m.handoffs.length === 1 ? "handoff needs" : "handoffs need") + " a reply from the receiving team.", ids: [m.handoffs[0].id] });
    return lines.slice(0, MAX_LINES);
  }

  function buildPrompt(m, D) {
    var facts = topItems(m).map(function (i) {
      return { id: i.id, title: i.title, team: i.team, owner: i.owner ? m.people[i.owner].name : null, due: i.due, band: i.band, score: i.score,
        reasons: i.reasons.map(function (r) { return r.label; }) };
    });
    return [
      "You write a short morning brief for a manager at " + D.company + ". Today is " + D.today + " (a " + DAYS[weekday(D.today)] + ").",
      "The project \"" + D.project.name + "\" goes live on " + D.project.goes_live + " (a " + DAYS[weekday(D.project.goes_live)] + ").",
      "Below are the top tasks, already ranked by fixed rules, most urgent first. Do not re-rank them and do not invent tasks.",
      "Write exactly 3 short sentences (under 30 words each), most urgent first. Use plain words. Use only the facts below.",
      "Do not mention any day or date, except the go-live day. Name task ids only inside the ids list.",
      "Answer as JSON: {\"lines\":[{\"text\":\"...\",\"ids\":[\"T1\"]}]} with 1 to 4 ids per line, taken from the list.",
      JSON.stringify(facts)
    ].join("\n");
  }

  return { MAX_ITEMS: MAX_ITEMS, MAX_LINES: MAX_LINES, mentionedDates: mentionedDates, topItems: topItems, context: context,
    checkSummary: checkSummary, ruleSummary: ruleSummary, buildPrompt: buildPrompt };
});
