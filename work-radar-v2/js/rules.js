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
    hand: {}, snoozed: [], todos: null, created: [], updates: [], away: {}, sources: {}, people: [], undo: null };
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
      id: t.id, title: t.title, team: t.team, owner: t.owner, due: t.due, status: t.status,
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

if (typeof module !== "undefined") module.exports = {
  RULES: RULES, dayDiff: dayDiff, addDays: addDays, emptyState: emptyState, withState: withState,
  buildModel: buildModel, sees: sees, recoveryPlan: recoveryPlan, applyMoves: applyMoves, whatIf: whatIf
};
