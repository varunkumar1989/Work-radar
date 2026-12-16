/*
  The rules. Pure functions only (no screen, no storage), so they can be tested.
  Rules decide the order. AI never does; it only writes the summary.
*/
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.WR_ENGINE = factory();
})(typeof self !== "undefined" ? self : this, function () {
  const DAY = 86400000;

  // Change a number here to change what matters. The "How ranking works" screen reads this list.
  const RULES = {
    critical: { points: 40, label: "Critical" },
    high: { points: 20, label: "High severity" },
    medium: { points: 8, label: "Medium severity" },
    customer: { points: 35, label: "Customers affected" },
    overdue: { points: 30, label: "Overdue" },
    today: { points: 25, label: "Due today" },
    tomorrow: { points: 12, label: "Due tomorrow" },
    blocked: { points: 15, label: "Blocked (plus 5 per day, up to 3 days)" },
    awayBlocker: { points: 10, label: "Waiting on someone who is away" },
    holds: { points: 15, label: "Each person waiting on this (up to 2)" },
    asks: { points: 25, label: "Needs your decision" },
    review: { points: 15, label: "Review waiting over a day" },
    noOwner: { points: 12, label: "No owner" }
  };
  const BANDS = [
    { id: "now", label: "Now", min: 60, hint: "Act this morning" },
    { id: "next", label: "Next", min: 30, hint: "Plan for today or tomorrow" },
    { id: "later", label: "Later", min: 0, hint: "Safe to leave" }
  ];

  const dayOf = (text) => Math.floor(Date.parse(text.slice(0, 10) + "T00:00:00Z") / DAY);
  const bandFor = (score) => BANDS.find((b) => score >= b.min).id;

  // Put the manager's changes on top of the demo data.
  // change = { owner, status, snoozeUntil (real clock), doneAt }
  function applyChanges(data, changes, clock) {
    const items = data.items.map((original) => {
      const it = Object.assign({}, original);
      const c = (changes && changes[it.id]) || {};
      if ("owner" in c) {
        it.reassigned = c.owner !== original.owner; // the written next step may no longer fit
        it.owner = c.owner;
      }
      if (c.status) it.status = c.status;
      if (c.doneAt) it.doneAt = c.doneAt;
      it.snoozed = !!(c.snoozeUntil && c.snoozeUntil > clock && it.status !== "done");
      it.snoozeUntil = it.snoozed ? c.snoozeUntil : null;
      return it;
    });
    const byId = Object.fromEntries(items.map((i) => [i.id, i]));
    // Finishing a blocker frees the items that waited on it.
    items.forEach((it) => {
      if (it.status === "blocked" && it.blockedBy && byId[it.blockedBy] && byId[it.blockedBy].status === "done") {
        it.status = "doing";
        it.freedBy = it.blockedBy;
        it.blockedBy = null;
      }
    });
    return items;
  }

  function score(item, ctx) {
    const why = [];
    const add = (rule, points, text) => why.push({ rule, points: points, text: text || RULES[rule].label });
    if (item.status === "done") return { score: 0, why };

    if (RULES[item.severity]) add(item.severity, RULES[item.severity].points);
    if (item.customer) add("customer", RULES.customer.points);
    if (item.due) {
      const left = dayOf(item.due) - dayOf(ctx.now);
      if (left < 0) add("overdue", RULES.overdue.points);
      else if (left === 0) add("today", RULES.today.points);
      else if (left === 1) add("tomorrow", RULES.tomorrow.points);
    }
    if (item.status === "blocked") {
      const days = Math.max(0, Math.floor((Date.parse(ctx.now) - Date.parse(item.blockedSince)) / DAY));
      add("blocked", RULES.blocked.points + 5 * Math.min(days, 3), days ? `Blocked ${days} day${days > 1 ? "s" : ""}` : "Blocked today");
      const blocker = ctx.byId[item.blockedBy];
      const person = ctx.people[blocker ? blocker.owner : item.blockedBy];
      if (person && person.away) add("awayBlocker", RULES.awayBlocker.points, `${person.name.split(" ")[0]} is away`);
    }
    const waiting = ctx.waiting[item.id] || [];
    if (waiting.length) {
      const names = waiting.map((w) => (ctx.people[w.owner] ? ctx.people[w.owner].name.split(" ")[0] : w.id));
      add("holds", RULES.holds.points * Math.min(waiting.length, 2), `${names.join(" and ")} waiting on this`);
    }
    if (item.asksManager) add("asks", RULES.asks.points);
    if (item.status === "review" && item.reviewSince && Date.parse(ctx.now) - Date.parse(item.reviewSince) > DAY) add("review", RULES.review.points);
    if (!item.owner && item.severity !== "low") add("noOwner", RULES.noOwner.points);

    return { score: why.reduce((sum, w) => sum + w.points, 0), why };
  }

  // Everything the screens need, worked out in one place.
  function build(data, changes, clock) {
    const all = applyChanges(data, changes, clock || Date.now());
    const people = Object.fromEntries(data.people.map((p) => [p.id, p]));
    const byId = Object.fromEntries(all.map((i) => [i.id, i]));
    const waiting = {};
    all.forEach((it) => {
      if (it.status === "blocked" && it.blockedBy) (waiting[it.blockedBy] = waiting[it.blockedBy] || []).push(it);
    });
    const ctx = { now: data.now, people, byId, waiting };
    all.forEach((it) => {
      const s = score(it, ctx);
      it.score = s.score;
      it.why = s.why.slice().sort((a, b) => b.points - a.points);
      it.band = bandFor(s.score);
      it.reason = it.why.filter((w) => w.rule !== "medium").slice(0, 3).map((w) => w.text).join(" · ") || "Routine work";
    });

    const noise = all.filter((i) => i.fyi);
    const active = all.filter((i) => i.status !== "done" && !i.snoozed && !i.fyi)
      .sort((a, b) => b.score - a.score || Date.parse(b.created) - Date.parse(a.created));
    const done = all.filter((i) => i.status === "done" && !i.fyi).sort((a, b) => Date.parse(b.doneAt) - Date.parse(a.doneAt));
    const snoozed = all.filter((i) => i.snoozed).sort((a, b) => a.snoozeUntil - b.snoozeUntil);
    const bands = Object.fromEntries(BANDS.map((b) => [b.id, active.filter((i) => i.band === b.id)]));
    const blocked = active.filter((i) => i.status === "blocked");
    const noOwner = active.filter((i) => !i.owner);
    const decisions = active.filter((i) => i.asksManager);

    const team = data.people.map((p) => {
      const open = active.filter((i) => i.owner === p.id);
      const holds = open.reduce((n, i) => n + (waiting[i.id] || []).length, 0);
      const stuck = open.filter((i) => i.status === "blocked");
      let state = "ok", label = "On track";
      if (p.away) { state = "away"; label = p.away; }
      else if (stuck.length) { state = "now"; label = "Blocked"; }
      else if (holds) { state = "next"; label = "Others waiting"; }
      else if (!open.length) { state = "later"; label = "Has room"; }
      else if (open.length >= 4) { state = "next"; label = "Busy"; }
      return Object.assign({}, p, { open, holds, state, label });
    });

    const launch = all.filter((i) => i.launch);
    const launchDone = launch.filter((i) => i.status === "done").length;
    const launchBlocked = launch.filter((i) => i.status === "blocked" && !i.snoozed).length;
    const risk = launchBlocked >= 2 ? "At risk" : launchBlocked === 1 ? "Watch" : "On track";

    const m = { all, byId, people, waiting, active, done, snoozed, noise, bands, blocked, noOwner, decisions, team,
      launch: { total: launch.length, done: launchDone, blocked: launchBlocked, risk } };
    m.health = health(m);
    return m;
  }

  // Launch health: 100 minus a penalty for each thing that threatens the date. Every penalty is shown on screen.
  function health(m) {
    const urgent = m.bands.now;
    const parts = [
      ["Urgent items with no owner", 12, urgent.filter((i) => !i.owner).length],
      ["Launch tasks blocked", 12, m.launch.blocked],
      ["Blockers held by someone away", 10, Object.keys(m.waiting).filter((id) => { const b = m.byId[id]; return b && m.people[b.owner] && m.people[b.owner].away; }).length],
      ["Urgent launch work still open", 4, urgent.filter((i) => i.launch && i.status !== "blocked").length]
    ].filter((p) => p[2]).map(([label, each, count]) => ({ label, count, points: each * count }));
    return { score: Math.max(0, 100 - parts.reduce((n, p) => n + p.points, 0)), parts };
  }

  // "What if" questions. They only preview: nothing is saved or changed.
  const SCENARIOS = {
    back: { label: "Nisha is back today", away: { nisha: null }, says: "Her migration can move again, so Sana is no longer waiting on someone who is away." },
    review: { label: "The review is finished today", done: "PR-207", says: "Vikram can start the launch test straight away." },
    sick: { label: "Arjun is off sick", away: { arjun: "Off sick" }, says: "The review Vikram is waiting for now has nobody to do it. Plan a second reviewer." }
  };
  function whatIf(data, changes, id, clock) {
    const s = SCENARIOS[id];
    const people = data.people.map((p) => (s.away && p.id in s.away ? Object.assign({}, p, { away: s.away[p.id] }) : p));
    const next = Object.assign({}, changes);
    if (s.done) next[s.done] = Object.assign({}, next[s.done], { status: "done", doneAt: data.now });
    return build(Object.assign({}, data, { people }), next, clock);
  }

  // Who should take this? Right skill, not away, not blocked, lightest load.
  function suggest(m, item, extra) {
    const load = (p) => p.open.reduce((n, i) => n + i.score, 0) + ((extra && extra[p.id]) || 0);
    const free = m.team.filter((p) => !p.away && !p.manager && p.id !== item.owner && !p.open.some((i) => i.status === "blocked"));
    const fit = free.filter((p) => !item.skill || p.skill.split(" ").includes(item.skill));
    return (fit.length ? fit : free).sort((a, b) => load(a) - load(b))[0] || null;
  }

  // The recovery plan: move blockers off people who are away, then give urgent orphans an owner.
  function plan(m) {
    const away = m.active.filter((i) => m.waiting[i.id] && m.people[i.owner] && m.people[i.owner].away);
    const orphans = m.active.filter((i) => !i.owner && i.band !== "later");
    const extra = {}, steps = [];
    away.concat(orphans).forEach((item) => {
      const p = suggest(m, item, extra);
      if (!p) return;
      extra[p.id] = (extra[p.id] || 0) + item.score;
      const why = item.owner ? `${m.people[item.owner].name.split(" ")[0]} is away and others are waiting` : "Nobody owns it";
      steps.push({ id: item.id, owner: p.id, why });
    });
    return steps.slice(0, 3);
  }

  // The summary shown when the AI is not available. Built from the same facts, so it stays true after actions.
  function ruleSummary(m) {
    const lines = [];
    const top = m.active[0];
    if (!top) return [{ text: "Nothing is open. A good moment to plan next week.", ids: [] }];
    lines.push({ text: `Start with "${top.title}": ${top.reason.toLowerCase().replace(/ · /g, ", ")}.`, ids: [top.id] });
    if (m.blocked.length) {
      const names = m.blocked.map((i) => (m.people[i.owner] ? m.people[i.owner].name.split(" ")[0] : "someone"));
      lines.push({ text: `${[...new Set(names)].join(" and ")} ${names.length > 1 ? "are" : "is"} blocked. Clearing the blocker protects the ${m.launch.risk === "On track" ? "schedule" : "Monday launch"}.`, ids: m.blocked.slice(0, 3).map((i) => i.id) });
    }
    const asks = m.decisions.filter((i) => i.id !== top.id);
    if (asks.length) lines.push({ text: `${asks.length} thing${asks.length > 1 ? "s need" : " needs"} your decision, starting with "${asks[0].title}".`, ids: asks.slice(0, 3).map((i) => i.id) });
    const orphan = m.noOwner.filter((i) => i.id !== top.id && i.band !== "later");
    if (orphan.length) lines.push({ text: `${orphan.length} more item${orphan.length > 1 ? "s have" : " has"} no owner yet.`, ids: orphan.slice(0, 3).map((i) => i.id) });
    return lines;
  }

  // Check an AI answer before anyone sees it: right shape, short, and only real item ids.
  function checkSummary(answer, allowedIds) {
    const allowed = new Set(allowedIds);
    if (!answer || !Array.isArray(answer.lines) || !answer.lines.length || answer.lines.length > 5) return null;
    const ok = answer.lines.every((l) =>
      l && typeof l.text === "string" && l.text.trim() && l.text.length <= 260 &&
      Array.isArray(l.ids) && l.ids.length >= 1 && l.ids.length <= 4 && l.ids.every((id) => allowed.has(id)) &&
      (l.text.match(/\b(?:PAY|PR|SL|MAIL)-\d+\b/g) || []).every((id) => allowed.has(id)));
    return ok ? answer.lines.map((l) => ({ text: l.text.trim(), ids: l.ids })) : null;
  }

  function standupText(m) {
    const name = (i) => (m.people[i.owner] ? m.people[i.owner].name.split(" ")[0] : "no owner");
    const list = (items) => items.map((i) => `- ${i.id} ${i.title} (${name(i)})`).join("\n") || "- Nothing";
    return [
      "Checkout team update",
      "",
      "Done recently:", list(m.done.slice(0, 3)),
      "",
      "Focus now:", list(m.bands.now),
      "",
      "Blocked:", list(m.blocked),
      "",
      `Launch: ${m.launch.done} of ${m.launch.total} tasks done, ${m.launch.risk.toLowerCase()}.`
    ].join("\n");
  }

  return { RULES, BANDS, bandFor, build, score, SCENARIOS, whatIf, suggest, plan, ruleSummary, checkSummary, standupText };
});
