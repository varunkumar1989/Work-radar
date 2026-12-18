/* Rules for Brightwater Work Radar v2. Pure functions: no screen code, no storage.
   Every point is listed on screen so a manager can check it. */
var RULES = {
  points: {
    critical: { pts: 25, label: "Marked critical" },
    customer: { pts: 20, label: "Customers affected" },
    overdue: { pts: 25, label: "Overdue" },
    dueToday: { pts: 20, label: "Due today" },
    dueTomorrow: { pts: 10, label: "Due tomorrow" },
    blocked: { pts: 15, label: "Waiting on another task" },
    blockingEach: { pts: 5, max: 15, label: "Holds up other work" },
    noOwner: { pts: 15, label: "No owner" },
    handoff: { pts: 10, label: "Handoff not accepted" },
    changes: { pts: 10, label: "Changes requested" },
    escalated: { pts: 10, label: "Escalated to a lead" },
    flagged: { pts: 10, label: "Blocker flagged" },
    ownerAway: { pts: 10, label: "Owner is away" }
  },
  bands: [
    { id: "now", label: "Now", min: 50, hint: "Act this morning" },
    { id: "next", label: "Next", min: 25, hint: "Plan for today or tomorrow" },
    { id: "later", label: "Later", min: -Infinity, hint: "Keep an eye on it" }
  ],
  health: { start: 100, overdue: 10, blocked: 5, noOwner: 5, handoff: 5, away: 5 }
};

function dayDiff(a, b) {
  return Math.round((Date.parse(a) - Date.parse(b)) / 86400000);
}

function addDays(iso, n) {
  var d = new Date(Date.parse(iso) + n * 86400000);
  return d.toISOString().slice(0, 10);
}

function emptyState() {
  return { done: [], owners: {}, accepted: [], due: {}, escalated: [], flagged: [], resolved: [],
    hand: {}, status: {}, snoozed: [], todos: null, created: [], updates: [], away: {}, sources: {}, people: [], undo: null };
}

/* Seed data plus what the person has changed on screen. Never changes DEMO itself. */
function withState(data, state) {
  state = Object.assign(emptyState(), state || {});
  var people = data.people.concat(state.people || []).map(function (p) {
    var c = Object.assign({}, p);
    if (state.away[p.id] !== undefined) c.away = state.away[p.id];
    return c;
  });
  var tasks = data.tasks.concat(state.created).map(function (t) {
    var c = Object.assign({}, t);
    if (state.status && state.status[t.id]) c.status = state.status[t.id];
    if (state.done.indexOf(t.id) >= 0) c.status = "done";
    if (t.id in state.owners) c.owner = state.owners[t.id] || null;
    if (t.id in state.due) c.due = state.due[t.id];
    if (state.resolved.indexOf(t.id) >= 0) c.blockedBy = null;
    if (c.handoff) {
      if (state.accepted.indexOf(t.id) >= 0) c.handoff = null;
      else if (state.hand[t.id]) c.handoff = Object.assign({}, c.handoff, { status: state.hand[t.id] });
    }
    c.escalated = state.escalated.indexOf(t.id) >= 0;
    c.flagged = state.flagged.indexOf(t.id) >= 0;
    c.snoozed = state.snoozed.indexOf(t.id) >= 0;
    return c;
  });
  return { people: people, tasks: tasks, state: state };
}

function buildModel(data, state) {
  var s = withState(data, state);
  var today = data.today;
  var people = {};
  s.people.forEach(function (p) { people[p.id] = p; });
  var byId = {};
  s.tasks.forEach(function (t) { byId[t.id] = t; });
  var open = s.tasks.filter(function (t) { return t.status !== "done"; });
  var active = open.filter(function (t) { return !t.snoozed; });

  /* Every open task that waits on this one, directly or through a chain. */
  function downstream(id, seen) {
    seen = seen || {};
    open.forEach(function (t) {
      if (t.blockedBy === id && !seen[t.id]) { seen[t.id] = true; downstream(t.id, seen); }
    });
    return Object.keys(seen);
  }
  /* Open tasks this one waits on, nearest first. */
  function upstream(id) {
    var out = [];
    var at = byId[id] && byId[id].blockedBy;
    while (at && byId[at] && byId[at].status !== "done" && out.indexOf(byId[at]) < 0) {
      out.push(byId[at]);
      at = byId[at].blockedBy;
    }
    return out;
  }

  var P = RULES.points;
  var items = active.map(function (t) {
    var reasons = [];
    var score = 0;
    function add(pts, label) { score += pts; reasons.push({ label: label, pts: pts }); }
    var blocker = t.blockedBy && byId[t.blockedBy] && byId[t.blockedBy].status !== "done" ? byId[t.blockedBy] : null;
    var diff = dayDiff(t.due, today);

    if (t.critical) add(P.critical.pts, P.critical.label);
    if (t.customer) add(P.customer.pts, P.customer.label);
    if (diff < 0) add(P.overdue.pts, "Overdue by " + (-diff) + (diff === -1 ? " day" : " days"));
    else if (diff === 0) add(P.dueToday.pts, P.dueToday.label);
    else if (diff === 1) add(P.dueTomorrow.pts, P.dueTomorrow.label);
    if (blocker) add(P.blocked.pts, "Waiting on " + blocker.id + " (" + blocker.title + ")");
    var below = downstream(t.id);
    if (below.length) add(Math.min(P.blockingEach.max, below.length * P.blockingEach.pts), "Holds up " + below.length + " other " + (below.length === 1 ? "task" : "tasks"));
    if (!t.owner) add(P.noOwner.pts, P.noOwner.label);
    if (t.handoff && t.handoff.status !== "accepted") {
      if (t.handoff.status === "changes") add(P.changes.pts, "Changes requested by " + t.handoff.to);
      else add(P.handoff.pts, "Handoff to " + t.handoff.to + " not accepted");
    }
    if (t.escalated) add(P.escalated.pts, P.escalated.label);
    if (t.flagged) add(P.flagged.pts, P.flagged.label);
    if (t.owner && people[t.owner] && people[t.owner].away) add(P.ownerAway.pts, people[t.owner].name + " is away");

    var band = RULES.bands.find(function (b) { return score >= b.min; });
    return {
      id: t.id, track: t.track || "build", title: t.title, team: t.team, owner: t.owner, due: t.due, status: t.status,
      critical: !!t.critical, customer: !!t.customer, handoff: t.handoff || null,
      blocker: blocker ? blocker.id : null, acceptance: t.acceptance || "", evidence: t.evidence || "confirmed",
      source: t.source || "", escalated: t.escalated, flagged: t.flagged,
      score: score, band: band.id, reasons: reasons, below: below,
      overdue: diff < 0, dueToday: diff === 0
    };
  });
  items.sort(function (a, b) { return b.score - a.score || a.id.localeCompare(b.id); });

  var bands = {};
  RULES.bands.forEach(function (b) { bands[b.id] = items.filter(function (i) { return i.band === b.id; }); });

  var overdue = items.filter(function (i) { return i.overdue; }).length;
  var blockedN = items.filter(function (i) { return i.blocker; }).length;
  var noOwner = items.filter(function (i) { return !i.owner; }).length;
  var handoffs = items.filter(function (i) { return i.handoff; });
  var awayN = items.filter(function (i) { return i.owner && people[i.owner] && people[i.owner].away; }).length;
  var H = RULES.health;
  var health = Math.max(0, H.start - H.overdue * overdue - H.blocked * blockedN - H.noOwner * noOwner - H.handoff * handoffs.length - H.away * awayN);

  var teams = {};
  s.tasks.forEach(function (t) {
    var tm = teams[t.team] || (teams[t.team] = { name: t.team, open: 0, late: 0, stuck: 0, done: 0 });
    if (t.status === "done") { tm.done++; return; }
    tm.open++;
    if (t.due < today) tm.late++;
    if (t.blockedBy && byId[t.blockedBy] && byId[t.blockedBy].status !== "done") tm.stuck++;
  });

  s.people.forEach(function (pp) { if (!teams[pp.team]) teams[pp.team] = { name: pp.team, open: 0, late: 0, stuck: 0, done: 0 }; });
  var model = {
    today: today, people: people, byId: byId, items: items, bands: bands, downstream: downstream, upstream: upstream,
    health: health, teams: teams, handoffs: handoffs, state: s.state,
    snoozed: open.filter(function (t) { return t.snoozed; }).map(function (t) { return t.id; }),
    done: s.tasks.filter(function (t) { return t.status === "done"; }),
    counts: { open: items.length, now: bands.now.length, overdue: overdue, blocked: blockedN, noOwner: noOwner,
      handoffs: handoffs.length, away: awayN, done: s.tasks.length - open.length }
  };
  return model;
}

/* One summary per launch track: how much is done, whether it is at risk, and the next decision. */
function tracks(model, data) {
  var all = model.items.concat([]);
  return data.tracks.map(function (tr) {
    var mine = all.filter(function (i) { return i.track === tr.id; });
    var done = model.done.filter(function (t) { return (t.track || "build") === tr.id; }).length;
    var total = mine.length + done + model.snoozed.filter(function (id) { return (model.byId[id].track || "build") === tr.id; }).length;
    var atRisk = mine.some(function (i) { return i.band === "now"; });
    var daysLeft = dayDiff(tr.goes_live, model.today);
    return { id: tr.id, name: tr.name, goes_live: tr.goes_live, daysLeft: daysLeft, owner: tr.owner, items: mine, done: done, total: total,
      status: !mine.length ? "done" : atRisk ? "risk" : "track", next: mine[0] || null };
  });
}

/* Who can see an item. Managers see everything; leads see their team; members see their own work. */
function sees(model, viewerId, item) {
  var v = model.people[viewerId];
  if (!v || v.role === "manager") return true;
  if (v.role === "lead") return item.team === v.team || item.owner === viewerId;
  return item.owner === viewerId;
}

function freeInTeam(model, team, exceptId) {
  var ids = Object.keys(model.people).filter(function (k) {
    var p = model.people[k];
    return p.team === team && !p.away && p.id !== exceptId;
  });
  return ids.length ? ids[0] : null;
}

/* Up to three moves that would most improve the morning. Each one is a change to the state. */
function recoveryPlan(model) {
  var moves = [];
  var top = model.items.filter(function (i) { return i.band === "now"; });
  top.forEach(function (i) {
    if (moves.length >= 3) return;
    if (!i.owner) {
      var p = freeInTeam(model, i.team);
      if (p) moves.push({ id: "assign-" + i.id, label: "Give " + i.id + " to " + model.people[p].name, detail: i.title, change: { owners: (function () { var o = {}; o[i.id] = p; return o; })() } });
      return;
    }
  });
  model.items.forEach(function (i) {
    if (moves.length >= 3) return;
    if (i.overdue && i.band !== "later") {
      var nd = addDays(model.today, 1);
      moves.push({ id: "due-" + i.id, label: "Move " + i.id + " to tomorrow", detail: i.title, change: { due: (function () { var o = {}; o[i.id] = nd; return o; })() } });
    }
  });
  model.items.forEach(function (i) {
    if (moves.length >= 3) return;
    if (i.blocker && !i.escalated && i.critical) {
      moves.push({ id: "esc-" + i.id, label: "Escalate " + i.blocker + " to its lead", detail: "It holds up " + i.id, change: { escalated: i.blocker } });
    }
  });
  return moves.slice(0, 3);
}

/* Merge recovery-move changes into a state copy. */
function applyMoves(state, moves) {
  var next = JSON.parse(JSON.stringify(state));
  moves.forEach(function (m) {
    var c = m.change;
    if (c.owners) Object.keys(c.owners).forEach(function (k) { next.owners[k] = c.owners[k]; });
    if (c.due) Object.keys(c.due).forEach(function (k) { next.due[k] = c.due[k]; });
    if (c.escalated && next.escalated.indexOf(c.escalated) < 0) next.escalated.push(c.escalated);
  });
  return next;
}

/* What happens to launch health if a person is away this week. */
function whatIf(data, state, personId) {
  var before = buildModel(data, state);
  var next = JSON.parse(JSON.stringify(state || emptyState()));
  next.away[personId] = true;
  var after = buildModel(data, next);
  return {
    person: before.people[personId],
    healthBefore: before.health, healthAfter: after.health,
    nowBefore: before.counts.now, nowAfter: after.counts.now,
    blockedBefore: before.counts.blocked, blockedAfter: after.counts.blocked,
    affected: after.items.filter(function (i) { return i.owner === personId; }).map(function (i) { return i.id; })
  };
}


/* ---------- Everything below only reads the model; it never changes anything ---------- */

/* What a person is dealing with: blocked, holding others up, away, or free. */
function peopleStatus(model, pid) {
  var p = model.people[pid];
  var mine = model.items.filter(function (i) { return i.owner === pid; });
  var blocked = mine.filter(function (i) { return i.blocker || i.flagged; })[0] || null;
  var holding = mine.filter(function (i) { return i.below.length > 0; })[0] || null;
  var state = p && p.away ? "away" : blocked ? "blocked" : holding ? "holding" : "free";
  var task = blocked || holding || null;
  var on = blocked && blocked.blocker && model.byId[blocked.blocker] ? model.byId[blocked.blocker].owner : null;
  return { open: mine.length, state: state, task: task, waitingOn: on };
}

/* The receiving person of a handoff: the first teammate who is not away. */
function receiverOf(model, team) {
  var ppl = Object.keys(model.people).map(function (k) { return model.people[k]; }).filter(function (p) { return p.team === team; });
  return ppl.filter(function (p) { return !p.away; })[0] || ppl[0] || null;
}

/* Insight cards for the AI brief page: confirmed facts and inferred risks, each with its evidence. */
function insights(model, data) {
  var out = [];
  tracks(model, data).forEach(function (t) {
    if (t.status !== "risk") return;
    var urgent = t.items.filter(function (i) { return i.band === "now"; });
    var late = t.items.filter(function (i) { return i.overdue; });
    var cust = t.items.filter(function (i) { return i.customer; }).length;
    out.push({ id: "risk-" + t.id, kind: "risk", title: t.name + " may slip",
      what: "It goes live in " + t.daysLeft + (t.daysLeft === 1 ? " day" : " days") + " with " + urgent.length + " urgent " + (urgent.length === 1 ? "task" : "tasks") + (late.length ? ", " + late.length + " already overdue" : "") + ".",
      evidence: t.items.length + " open " + (t.items.length === 1 ? "task" : "tasks") + " scored by the rules; top task " + (t.next ? t.next.id : "none") + " scores " + (t.next ? t.next.score : 0) + ".",
      affected: t.name, why: cust ? cust + " of its tasks affect customers." : "It holds up the launch date.",
      next: t.next ? "Start with " + t.next.title + "." : "Nothing open.", owner: t.next ? t.next.owner : t.owner, taskId: t.next ? t.next.id : null });
  });
  var chain = model.items.slice().sort(function (a, b) { return b.below.length - a.below.length; })[0];
  if (chain && chain.below.length >= 2) {
    out.push({ id: "fact-chain", kind: "fact", title: chain.title + " holds up " + chain.below.length + " tasks",
      what: "These tasks wait on it, directly or through a chain: " + chain.below.join(", ") + ".", evidence: "Dependency links on " + chain.id + " in the task records.",
      affected: chain.below.length + " tasks across " + new Set(chain.below.map(function (id) { return model.byId[id].team; })).size + " teams", why: "Finishing it frees every task behind it.",
      next: "Chase " + (chain.owner && model.people[chain.owner] ? model.people[chain.owner].name : "the owner") + " today.", owner: chain.owner, taskId: chain.id });
  }
  if (model.handoffs.length) {
    var h = model.handoffs.slice().sort(function (a, b) { return String(a.handoff.since).localeCompare(String(b.handoff.since)); })[0];
    out.push({ id: "fact-handoffs", kind: "fact", title: model.handoffs.length + (model.handoffs.length === 1 ? " handoff is" : " handoffs are") + " waiting for a reply",
      what: "The oldest is " + h.title + ", sent to " + h.handoff.to + " on " + h.handoff.since + ".", evidence: "Handoff status recorded as " + h.handoff.status + ".",
      affected: model.handoffs.map(function (i) { return i.handoff.to; }).filter(function (v, k, a) { return a.indexOf(v) === k; }).join(", "), why: "Work does not start until the receiving team accepts it.",
      next: "Open Handoffs and accept or return each one.", owner: h.owner, taskId: h.id });
  }
  if (model.counts.noOwner) {
    var u = model.items.filter(function (i) { return !i.owner; })[0];
    out.push({ id: "risk-owner", kind: "risk", title: model.counts.noOwner + (model.counts.noOwner === 1 ? " task has" : " tasks have") + " no owner",
      what: u.title + " is due " + u.due + " and nobody owns it.", evidence: "Owner field empty on " + u.id + ".", affected: u.team,
      why: "Work with no owner is the one most likely to be missed.", next: "Give it to " + (freeInTeam(model, u.team) ? model.people[freeInTeam(model, u.team)].name : "someone free") + ".", owner: null, taskId: u.id });
  }
  return out;
}

/* Numbers and answers for the Reports page. */
function delivery(model, data) {
  var tr = tracks(model, data);
  var onTrack = tr.filter(function (t) { return t.status !== "risk"; }).length;
  var waits = model.handoffs.map(function (i) { return Math.max(0, dayDiff(model.today, i.handoff.since || model.today)); });
  var avg = waits.length ? Math.round((waits.reduce(function (a, b) { return a + b; }, 0) / waits.length) * 10) / 10 : 0;
  var blocked = model.items.filter(function (i) { return i.blocker; });
  var late = model.items.filter(function (i) { return i.overdue; });
  var lateDays = late.reduce(function (a, i) { return a + Math.max(0, -dayDiff(i.due, model.today)); }, 0);
  var longest = model.handoffs.slice().sort(function (a, b) { return String(a.handoff.since).localeCompare(String(b.handoff.since)); })[0] || null;
  var knot = model.items.slice().sort(function (a, b) { return b.below.length - a.below.length; })[0] || null;
  var busiest = Object.keys(model.people).map(function (k) { return { id: k, n: model.items.filter(function (i) { return i.owner === k; }).length }; }).sort(function (a, b) { return b.n - a.n; })[0];
  return {
    kpis: [
      { label: "Launch tracks on track", value: onTrack + " of " + tr.length, sub: (tr.length - onTrack) + " at risk" },
      { label: "Average handoff wait", value: avg + (avg === 1 ? " day" : " days"), sub: model.handoffs.length + " handoffs still open" },
      { label: "Tasks waiting on another task", value: String(blocked.length), sub: "holding up " + (knot ? knot.below.length : 0) + " at the biggest knot" },
      { label: "Days of delay so far", value: String(lateDays), sub: "across " + late.length + " overdue " + (late.length === 1 ? "task" : "tasks") }
    ],
    tracks: tr, longest: longest, knot: knot, busiest: busiest, handoffWaits: model.handoffs.map(function (i, k) { return { id: i.id, title: i.title, days: waits[k], to: i.handoff.to }; })
  };
}

/* Where work comes from: a count per tool. "Email" is shown as Gmail in the connected list. */
var SOURCE_MAIN = ["Slack", "Jira", "GitHub", "Email"];
var SOURCE_MORE = ["Figma", "Google Sheets", "Drive", "Calendar"];
function sourceKey(name) { return name === "Email" ? "Gmail" : name; }
function sourcesSummary(model) {
  function one(name) {
    var open = model.items.filter(function (i) { return i.source === name; });
    var done = model.done.filter(function (t) { return t.source === name; }).length;
    return { name: name, key: sourceKey(name), open: open.length, now: open.filter(function (i) { return i.band === "now"; }).length, done: done, top: open[0] || null };
  }
  return { main: SOURCE_MAIN.map(one), more: SOURCE_MORE.map(one) };
}

/* Who needs a decision from this person: their own work, handoffs to their team, and unowned work if they lead. */
function needsYou(model, viewerId) {
  var v = model.people[viewerId];
  if (!v) return [];
  var seen = {}, out = [];
  function add(i) { if (!seen[i.id] && sees(model, viewerId, i)) { seen[i.id] = true; out.push(i); } }
  model.items.forEach(function (i) { if (i.owner === viewerId) add(i); });
  model.items.forEach(function (i) { if (i.handoff && (v.role === "manager" || v.team === i.handoff.to)) add(i); });
  if (v.role !== "member") model.items.forEach(function (i) { if (!i.owner) add(i); });
  return out.sort(function (a, b) { return b.score - a.score; });
}

/* A light game layer: every change you make earns 10 points; 100 points is a level. */
var LEVELS = ["Rookie", "Operator", "Navigator", "Strategist", "Commander"];
function xpInfo(changes) {
  var xp = (changes || 0) * 10, level = 1 + Math.floor(xp / 100);
  return { xp: xp, level: level, title: LEVELS[Math.min(level - 1, LEVELS.length - 1)], into: xp % 100, toNext: 100 - (xp % 100) };
}

if (typeof module !== "undefined") module.exports = {
  RULES: RULES, dayDiff: dayDiff, addDays: addDays, emptyState: emptyState, withState: withState,
  buildModel: buildModel, tracks: tracks, peopleStatus: peopleStatus, receiverOf: receiverOf, insights: insights, delivery: delivery, sourcesSummary: sourcesSummary, sourceKey: sourceKey, needsYou: needsYou, xpInfo: xpInfo, sees: sees, recoveryPlan: recoveryPlan, applyMoves: applyMoves, whatIf: whatIf
};
