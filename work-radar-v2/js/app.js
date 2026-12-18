/* Screens and saving for Skillnavora Work Radar (v2). Ranking lives in rules.js. */
(function () {
  var KEY = "brightwater-radar-v2";
  var main = document.getElementById("main");
  var toastEl = document.getElementById("toast");
  var layer = document.getElementById("layer");

  var view = "today";
  var selected = null;
  var chainPick = null;
  var filter = { status: "all", team: "all", owner: "all", q: "" };
  var ui = { lastRec: null, toast: "" };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function load() {
    try { var x = JSON.parse(localStorage.getItem(KEY)); if (x) return x; } catch (e) {}
    return Object.assign(emptyState(), { log: [], signedIn: false, viewer: DEMO.viewer, people: [], todos: DEMO.todos.slice(), sources: { Gmail: true, "Google Sheets": true, Calendar: true, Drive: true } });
  }
  var state = load();
  if (!state.log) state.log = [];
  if (!state.viewer) state.viewer = DEMO.viewer;
  if (!state.todos) state.todos = DEMO.todos.slice();
  if (!state.sources) state.sources = { Gmail: true, "Google Sheets": true, Calendar: true, Drive: true };

  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function model() { return buildModel(DEMO, state); }
  function nice(d) {
    return new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  }
  function who(m, id) { return id && m.people[id] ? m.people[id].name : "Unassigned"; }
  function me(m) { return m.people[state.viewer] || m.people[DEMO.viewer]; }
  function toast(msg) {
    ui.toast = msg;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toast.t);
    toast.t = setTimeout(function () { toastEl.classList.remove("show"); }, 3200);
  }
  function logIt(text) {
    state.log.unshift({ at: DEMO.today + " 09:" + String(15 + state.log.length % 40).padStart(2, "0"), text: text });
    if (state.log.length > 60) state.log.length = 60;
  }
  function mutate(fn, msg) {
    fn(state);
    if (msg) logIt(msg);
    save();
    render();
  }
  function visible(m, list) {
    return list.filter(function (i) { return sees(m, state.viewer, i); });
  }

  /* ---------- pieces ---------- */
  /* Radar in the hero style: morning sun, rings, and one avatar per person.
     Each person sits by their most urgent open task: closer to the centre means more urgent. */
  function initials(name) {
    return name.split(" ").map(function (w) { return w.charAt(0); }).join("").slice(0, 2).toUpperCase();
  }
  function radar(m, opts) {
    opts = opts || {};
    var C = { x: 250, y: 230, r: 150 };
    var COL = { now: "#C2410C", next: "#8A6A12", later: "#1D5C4F" };
    var byPerson = {};
    m.items.forEach(function (i) {
      if (!i.owner || !m.people[i.owner]) return;
      if (!byPerson[i.owner] || byPerson[i.owner].score < i.score) byPerson[i.owner] = i;
    });
    var ids = Object.keys(byPerson);
    var dots = ids.map(function (pid, k) {
      var i = byPerson[pid];
      var ang = (k / Math.max(1, ids.length)) * Math.PI * 2 - Math.PI / 2 + 0.35;
      var r = Math.max(30, C.r * (1 - Math.min(i.score, 110) / 125));
      var x = C.x + Math.cos(ang) * r, y = C.y + Math.sin(ang) * r;
      var size = i.band === "now" ? 17 : i.band === "next" ? 15 : 13;
      var p = m.people[pid];
      var fill = COL[i.band];
      return "<g class='dot'><circle cx='" + x.toFixed(1) + "' cy='" + y.toFixed(1) + "' r='" + size + "' fill='" + fill + "'" + (p.away ? " fill-opacity='0.55'" : "") + "/>" +
        "<text x='" + x.toFixed(1) + "' y='" + (y + 4.5).toFixed(1) + "' font-size='" + (size > 15 ? 13 : 11) + "' fill='#fff' text-anchor='middle' font-weight='700'>" + esc(initials(p.name)) + "</text>" +
        "<title>" + esc(p.name + ": " + i.title + " (score " + i.score + ")") + "</title></g>";
    }).join("");
    var hand = m.handoffs.length ? "<path d='M100 360 C 160 318, 205 322, 228 300' fill='none' stroke='#C2410C' stroke-width='3' stroke-dasharray='2 8' stroke-linecap='round'/>" : "";
    return "<svg class='hero-art' viewBox='0 0 640 420' role='img' aria-label='" + esc(opts.label || "Radar of the team: closer to the centre means more urgent") + "'>" +
      "<defs><linearGradient id='sky' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#E9F3EF'/><stop offset='0.7' stop-color='#F7F2E8'/><stop offset='1' stop-color='#F7F2E8'/></linearGradient>" +
      "<radialGradient id='sun' cx='0.5' cy='0.5' r='0.5'><stop offset='0' stop-color='#F6C86A'/><stop offset='1' stop-color='#F6C86A' stop-opacity='0'/></radialGradient></defs>" +
      "<rect width='640' height='420' rx='28' fill='url(#sky)'/>" +
      "<circle cx='520' cy='92' r='110' fill='url(#sun)'/><circle cx='520' cy='92' r='34' fill='#F3B94A'/>" +
      "<circle cx='" + C.x + "' cy='" + C.y + "' r='" + C.r + "' fill='#FFFFFF' fill-opacity='0.72' stroke='#CFDFD9' stroke-width='2'/>" +
      "<circle cx='" + C.x + "' cy='" + C.y + "' r='100' fill='none' stroke='#CFDFD9' stroke-width='1.5' stroke-dasharray='4 6'/>" +
      "<circle cx='" + C.x + "' cy='" + C.y + "' r='50' fill='none' stroke='#CFDFD9' stroke-width='1.5' stroke-dasharray='4 6'/>" +
      "<path d='M" + C.x + " " + C.y + " L" + C.x + " " + (C.y - C.r) + " A" + C.r + " " + C.r + " 0 0 1 " + (C.x + 106) + " " + (C.y - 106) + " Z' fill='#1D5C4F' fill-opacity='0.12'/>" +
      "<line x1='" + C.x + "' y1='" + C.y + "' x2='" + (C.x + 106) + "' y2='" + (C.y - 106) + "' stroke='#1D5C4F' stroke-width='2'/>" +
      hand + dots +
      "<circle cx='" + C.x + "' cy='" + C.y + "' r='6' fill='#1D5C4F'/>" +
      "<g font-size='14' fill='#1B2A26'><circle cx='446' cy='214' r='8' fill='#C2410C'/><text x='462' y='219'>Act now</text>" +
      "<circle cx='446' cy='244' r='8' fill='#8A6A12'/><text x='462' y='249'>Plan next</text>" +
      "<circle cx='446' cy='274' r='8' fill='#1D5C4F'/><text x='462' y='279'>Later</text></g></svg>";
  }

  function rowHtml(i, m) {
    var why = i.reasons.slice(0, 2).map(function (r) { return esc(r.label); }).join(" · ");
    var tag = i.overdue ? "Overdue" : i.dueToday ? "Due today" : i.blocker ? "Blocked" : i.handoff ? "Handoff" : esc(i.team);
    return "<button class='row " + i.band + "' data-act='select' data-id='" + i.id + "' aria-pressed='" + (selected === i.id) + "'>" +
      "<span class='score' aria-label='Score " + i.score + "'>" + i.score + "</span>" +
      "<span><b>" + esc(i.title) + "</b><small>" + esc(i.team) + " · " + esc(who(m, i.owner)) + " · due " + nice(i.due) + "</small>" +
      "<span class='why'>" + why + "</span></span>" +
      "<span class='pill" + (i.overdue ? " warn" : "") + "'>" + tag + "</span></button>";
  }

  function detailHtml(m) {
    var i = selected && m.items.find(function (x) { return x.id === selected; });
    var snoozed = selected && m.snoozed.indexOf(selected) >= 0 ? m.byId[selected] : null;
    if (!i && snoozed) {
      return "<div class='card panel'><span class='eyebrow'>Snoozed</span><h3>" + esc(snoozed.title) + "</h3>" +
        "<p class='sub'>Hidden from the feed until you bring it back.</p><div class='actions'><button class='btn primary' data-act='unsnooze' data-id='" + snoozed.id + "'>Bring back</button></div></div>";
    }
    if (!i) return "<div class='card panel'><p class='empty'>Pick a task to see why it ranks where it does.</p></div>";
    var total = i.reasons.reduce(function (a, r) { return a + r.pts; }, 0);
    var people = Object.keys(m.people).map(function (k) { return m.people[k]; });
    var opts = "<option value=''>Nobody</option>" + people.map(function (p) {
      return "<option value='" + p.id + "'" + (p.id === i.owner ? " selected" : "") + ">" + esc(p.name) + (p.away ? " (away)" : "") + "</option>";
    }).join("");
    var holds = i.below.length ? "<p class='sub'>Holds up " + i.below.map(function (x) { return esc(x); }).join(", ") + ".</p>" : "";
    var hand = "";
    if (i.handoff) hand = "<p class='sub'>Handoff to " + esc(i.handoff.to) + ": <b>" + esc(handStatus(i.handoff.status)) + "</b>" + (i.handoff.note ? " — " + esc(i.handoff.note) : "") + "</p>";
    var flags = "";
    if (i.blocker) flags += "<button class='btn' data-act='resolve' data-id='" + i.id + "'>Resolve the blocker</button>";
    if (i.blocker && !i.escalated) flags += "<button class='btn' data-act='escalate' data-id='" + i.id + "'>Escalate</button>";
    if (!i.blocker && !i.flagged) flags += "<button class='btn' data-act='flag' data-id='" + i.id + "'>Flag a blocker</button>";
    return "<div class='card panel'>" +
      "<span class='eyebrow'>" + esc(i.band === "now" ? "Act now" : i.band === "next" ? "Plan next" : "Later") + " · score " + i.score + "</span>" +
      "<h3>" + esc(i.title) + "</h3><p class='sub'>" + esc(i.id) + " · " + esc(i.team) + " · from " + esc(i.source || "manual") + " · " + esc(i.evidence === "inferred" ? "Inferred risk" : "Confirmed fact") + "</p>" +
      (i.acceptance ? "<p class='sub'><b>Done when:</b> " + esc(i.acceptance) + "</p>" : "") +
      hand +
      "<ul class='reasons'>" + i.reasons.map(function (r) { return "<li><span>" + esc(r.label) + "</span><b>+" + r.pts + "</b></li>"; }).join("") + "</ul>" +
      "<div class='total'><span>Score</span><span>" + total + "</span></div>" + holds +
      "<label class='field'>Owner<select data-change='owner' data-id='" + i.id + "'>" + opts + "</select></label>" +
      "<label class='field'>Due date<input type='date' data-change='due' data-id='" + i.id + "' value='" + esc(i.due) + "'></label>" +
      "<div class='actions'>" + flags +
      "<button class='btn primary' data-act='done' data-id='" + i.id + "'>Mark done</button>" +
      "<button class='btn' data-act='snooze' data-id='" + i.id + "'>Snooze</button>" +
      "<button class='btn' data-act='update' data-id='" + i.id + "'>Request an update</button>" +
      "<button class='btn' data-act='copy' data-id='" + i.id + "'>Copy message</button>" +
      "<button class='btn' data-act='chain' data-id='" + i.id + "'>See the chain</button>" +
      "<button class='btn' data-act='open-item' data-id='" + i.id + "'>Open full page</button></div></div>";
  }

  function handStatus(s) {
    return { waiting: "Waiting for acceptance", submitted: "Submitted, waiting for review", changes: "Changes requested", accepted: "Accepted" }[s] || s;
  }

  /* ---------- Item details: one task on its own page ---------- */
  function itemPage(m) {
    var i = m.items.find(function (x) { return x.id === selected; });
    var t = selected ? m.byId[selected] : null;
    if (!t) return "<section class='card'><h2>Item details</h2><p class='empty'>This task no longer exists. Pick another from the priority feed.</p><button class='btn' data-view='feed'>Open priority feed</button></section>";
    var hist = state.log.filter(function (l) { return new RegExp("\\b" + t.id + "\\b").test(l.text); });
    var timeline = ["Seen in " + (t.source || "a manual entry") + (t.handoff && t.handoff.since ? " · handed to " + t.handoff.to + " on " + nice(t.handoff.since) : "")]
      .concat(hist.slice().reverse().map(function (l) { return l.text; }));
    var up = m.upstream(t.id), down = m.downstream(t.id);
    return "<section class='card'><button class='link-btn' data-view='feed'>← Back to the priority feed</button>" +
      "<div class='ph' style='margin-top:10px'><div><span class='eyebrow'>" + esc(t.id) + " · " + esc(t.team) + (t.status === "done" ? " · Done" : i ? " · " + (i.band === "now" ? "Act now" : i.band === "next" ? "Plan next" : "Later") : " · Snoozed") + "</span>" +
      "<h1 class='page-title'>" + esc(t.title) + "</h1><p class='sub'>Owner: " + esc(who(m, t.owner)) + " · Due " + nice(t.due) + " · " + esc(t.evidence === "inferred" ? "Inferred risk" : "Confirmed fact") + "</p></div>" +
      (i ? "<div class='score big'>" + i.score + "</div>" : "") + "</div>" +
      (t.acceptance ? "<p><b>Done when:</b> " + esc(t.acceptance) + "</p>" : "") +
      "<div class='grid2'><div><h2>Why it ranks here</h2>" + (i ? "<ul class='reasons'>" + i.reasons.map(function (r) { return "<li><span>" + esc(r.label) + "</span><b>+" + r.pts + "</b></li>"; }).join("") + "</ul>" : "<p class='empty'>Not ranked while done or snoozed.</p>") + "</div>" +
      "<div><h2>What it touches</h2><p class='sub'>Waits on: " + (up.length ? up.map(function (u) { return esc(u.id + " " + u.title); }).join(", ") : "nothing") + "</p>" +
      "<p class='sub'>Holds up: " + (down.length ? down.map(function (d) { return esc(d + " " + m.byId[d].title); }).join(", ") : "nothing") + "</p></div></div>" +
      "<h2>History</h2><ol class='timeline'>" + timeline.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol>" +
      (i ? "<div class='actions'><button class='btn primary' data-act='done' data-id='" + t.id + "'>Mark done</button><button class='btn' data-act='snooze' data-id='" + t.id + "'>Snooze</button><button class='btn' data-act='update' data-id='" + t.id + "'>Request an update</button><button class='btn' data-act='chain' data-id='" + t.id + "'>See the chain</button></div>" : "") +
      "</section>";
  }

  /* ---------- Morning brief: AI-written and checked, or written by the rules ---------- */
  function briefSig() {
    var k = ["done", "owners", "due", "accepted", "resolved", "escalated", "flagged", "snoozed", "hand", "away"];
    var o = {}; k.forEach(function (x) { o[x] = state[x]; });
    return JSON.stringify(o);
  }
  function briefPayload() { return JSON.parse(briefSig()); }

  function askBrief(force) {
    if (ui.briefBusy) return;
    if (!force && state.brief && state.brief.day === DEMO.today) return;
    var m = model();
    var sig = briefSig();
    function rules(why) {
      state.brief = { day: DEMO.today, sig: sig, source: "rules", lines: WR_BRIEF.ruleSummary(m), why: why };
      ui.briefBusy = false; save(); if (view === "today" && state.signedIn) render();
    }
    if (location.protocol === "file:") return rules("Opened from a file, so the AI is off. Open the website to use it.");
    ui.briefBusy = true;
    if (view === "today") render();
    var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 28000);
    fetch("/api/summary-v2", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ state: briefPayload() }), signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (b) { return { ok: r.ok, status: r.status, body: b }; }); })
      .then(function (res) {
        clearTimeout(timer);
        if (!res.ok) return rules(res.status === 503 ? "The AI key is not set up, so the rules wrote this." : res.status === 404 || res.status === 501 ? "The AI helper is not running here, so the rules wrote this." : "The AI could not write a brief that passed the checks, so the rules wrote this.");
        var lines = WR_BRIEF.checkSummary(res.body, WR_BRIEF.context(m, DEMO));
        if (!lines) return rules("The AI answer failed the checks in this browser, so the rules wrote this.");
        state.brief = { day: DEMO.today, sig: sig, source: "ai", lines: lines, model: res.body.model };
        ui.briefBusy = false; logIt("Morning brief written by AI and checked"); save();
        if (view === "today" && state.signedIn) render();
      })
      .catch(function () { clearTimeout(timer); rules("The AI did not answer in time, so the rules wrote this."); });
  }

  function briefHtml(m) {
    var b = state.brief;
    var busy = ui.briefBusy;
    var ai = b && b.source === "ai";
    var lines = b ? b.lines : WR_BRIEF.ruleSummary(m);
    var label = busy ? "Writing…" : ai ? "AI-written · checked" : "Written by rules";
    var stale = b && b.sig !== briefSig();
    var list = busy ? "<li class='skel'></li><li class='skel'></li><li class='skel'></li>" : lines.map(function (l) {
      return "<li>" + esc(l.text) + " <span class='idchips'>" + l.ids.map(function (id) {
        return m.byId[id] ? "<button class='idchip' data-act='select' data-id='" + esc(id) + "' title='" + esc(m.byId[id].title) + "'>" + esc(id) + "</button>" : "";
      }).join("") + "</span></li>";
    }).join("");
    return "<div class='ph'><h2>Morning brief <span class='chip-ai" + (ai ? " on" : "") + "'>" + label + "</span></h2>" +
      "<button class='btn' data-act='brief-refresh'" + (busy ? " disabled" : "") + ">Refresh</button></div>" +
      "<p class='sub'>The rules rank the work. The AI only writes these sentences about the top 10 tasks, and code checks every task and date before you see them.</p>" +
      "<ul class='brief' aria-busy='" + !!busy + "'>" + list + "</ul>" +
      (b && b.why && !ai ? "<p class='note'>" + esc(b.why) + "</p>" : "") +
      (stale && !busy ? "<p class='note'>You changed things since this was written. Press Refresh for an up-to-date brief.</p>" : "");
  }

  /* ---------- Today ---------- */
  function today(m) {
    var p = me(m);
    var scoped = p && p.role !== "manager";
    var mine = visible(m, m.items);
    /* Managers see the whole project; leads and members see counts for the work they can act on. */
    var c = scoped ? { open: mine.length, now: mine.filter(function (i) { return i.band === "now"; }).length,
      overdue: mine.filter(function (i) { return i.overdue; }).length, blocked: mine.filter(function (i) { return i.blocker; }).length,
      noOwner: mine.filter(function (i) { return !i.owner; }).length } : m.counts;
    var scopeLabel = !scoped ? esc(DEMO.project.name) : p.role === "lead" ? "Your team's work on " + esc(DEMO.project.name) : "Your work on " + esc(DEMO.project.name);
    var plan = recoveryPlan(m);
    var applied = state.undo ? "" : "";
    var ahead = null;
    if (plan.length) {
      var next = buildModel(DEMO, applyMoves(state, plan));
      ahead = next.health;
    }
    var planHtml = plan.length ? plan.map(function (mv, k) {
      return "<li><span class='num'>" + (k + 1) + "</span><span><b>" + esc(mv.label) + "</b><small>" + esc(mv.detail) + "</small></span></li>";
    }).join("") : "<li><span>Nothing to suggest. The plan is clear.</span></li>";
    var planCard = "<section class='card'><div class='ph'><div><h2>Recovery plan</h2><p class='sub'>" + (plan.length ? "Up to three moves that improve the morning, picked by the rules." : "Nothing to suggest right now.") + " Nothing changes until you press apply.</p></div>" +
      "<div class='delta' aria-label='Launch health from " + m.health + " to " + (ahead == null ? m.health : ahead) + "'><span>" + m.health + "</span><i>→</i><b>" + (ahead == null ? m.health : ahead) + "</b><small>launch health</small></div></div>" +
      "<ol class='plan'>" + planHtml + "</ol>" +
      "<div class='actions'>" +
      (plan.length ? "<button class='btn primary' data-act='apply-plan'>Apply all " + plan.length + " moves</button>" : "") +
      (state.undo ? "<button class='btn' data-act='undo-plan'>Undo last change</button>" : "") +
      "</div></section>";

    var sections = ["now", "next", "later"].map(function (b) {
      var list = visible(m, m.bands[b]);
      var label = RULES.bands.find(function (x) { return x.id === b; });
      var rows = list.length ? list.map(function (i) { return rowHtml(i, m); }).join("") : "<p class='empty'>Nothing here for you.</p>";
      return "<div class='band " + b + "'><span>" + label.label + " · " + esc(label.hint) + "</span><span>" + list.length + "</span></div>" + rows;
    }).join("");

    var wi = state.whatIfPerson || "";
    var people = Object.keys(m.people).map(function (k) { return m.people[k]; });
    var whatIfCard = "";
    if (wi && m.people[wi]) {
      var r = whatIf(DEMO, state, wi);
      whatIfCard = "<section class='card'><h2>What if " + esc(r.person.name) + " is away?</h2>" +
        "<div class='metrics'><div><span>Launch health</span><b>" + r.healthAfter + "</b><small>was " + r.healthBefore + "</small></div>" +
        "<div><span>Urgent items</span><b>" + r.nowAfter + "</b><small>was " + r.nowBefore + "</small></div>" +
        "<div><span>Waiting on tasks</span><b>" + r.blockedAfter + "</b><small>was " + r.blockedBefore + "</small></div></div>" +
        "<p class='sub'>Affected: " + (r.affected.length ? r.affected.map(esc).join(", ") : "none") + ". This is only a preview; nothing changes.</p>" +
        "<div class='actions'><button class='btn' data-act='whatif-clear'>Back to today</button></div></section>";
    }
    var whatIfPick = "<label class='field'>What if someone is away<select data-change='whatif'><option value=''>Nobody</option>" +
      people.map(function (x) { return "<option value='" + x.id + "'" + (x.id === wi ? " selected" : "") + ">" + esc(x.name) + "</option>"; }).join("") + "</select></label>";

    var todos = state.todos.map(function (t) {
      return "<li><label><input type='checkbox' data-change='todo' data-id='" + t.id + "'" + (t.done ? " checked" : "") + "> <span class='" + (t.done ? "struck" : "") + "'>" + esc(t.text) + "</span></label></li>";
    }).join("");

    var src = Object.keys(state.sources).map(function (k) {
      return "<li><span>" + esc(k) + "</span><button class='btn' data-act='source' data-id='" + esc(k) + "'>" + (state.sources[k] ? "Disconnect" : "Connect") + "</button></li>";
    }).join("");

    var off = Object.keys(state.sources).filter(function (k) { return !state.sources[k]; });
    var banner = off.length ? "<div class='banner warn' role='status'><b>Sync problem:</b> " + esc(off.join(", ")) + (off.length === 1 ? " is" : " are") + " not connected, so work from " + (off.length === 1 ? "it" : "them") + " may be missing. <button class='link-btn' data-act='source' data-id='" + esc(off[0]) + "'>Reconnect " + esc(off[0]) + "</button></div>" : "";
    var clear = !c.open ? "<section class='card calm'><h2>All clear</h2><p class='sub'>Nothing is open. Every task is done or snoozed. Enjoy a quiet morning, or press Reset demo to start the story again.</p></section>" : "";
    return banner + clear + "<section class='hero'><div><span class='eyebrow'>" + esc(DEMO.company) + " · " + nice(m.today) + "</span>" +
      "<p class='greet'>Good morning, " + esc(p ? p.name.split(" ")[0] : "Varun") + ".</p>" +
      "<h1>" + scopeLabel + " is <span class='" + (c.now ? "hl-clay" : "hl-ok") + "'>" + (c.now ? "at risk" : "on track") + "</span>: " + c.now + " urgent " + (c.now === 1 ? "task" : "tasks") + ", " +
      c.noOwner + " without an owner, " + c.blocked + " waiting on another task.</h1>" +
      "<p>Ranked by fixed rules, so every order is easy to check. Launch health: <b>" + m.health + "/100</b>.</p>" +
      "<div class='actions'><button class='btn primary' data-act='new-task'>New task</button>" +
      "<button class='btn' data-act='view' data-id='feed'>Open priority feed</button></div></div>" +
      radar(m) + "</section>" +
      "<section class='counts'>" +
      "<div class='stat'><b>" + c.now + "</b><span>Need action now</span></div>" +
      "<div class='stat'><b>" + c.overdue + "</b><span>Overdue</span></div>" +
      "<div class='stat'><b>" + c.blocked + "</b><span>Waiting on another task</span></div>" +
      "<div class='stat'><b>" + c.noOwner + "</b><span>No owner</span></div></section>" +
      "<section class='card brief-card'>" + briefHtml(m) + "</section>" +
      planCard +
      "<section class='grid'><div class='card'><h2>What to do first</h2><p class='sub'>Highest score first. Each score lists its points.</p>" + sections + "</div>" +
      "<div>" + detailHtml(m) + "</div></section>" +
      "<section class='grid2'>" +
      
      "<div class='card'><h2>Personal to-dos</h2><ul class='todos'>" + todos + "</ul></div>" +
      "<div class='card'><h2>Connected sources</h2><p class='sub'>Demo only: connections are simulated and nothing is read from your accounts.</p><ul class='todos'>" + src + "</ul></div>" +
      "<div class='card'><h2>What-if</h2>" + whatIfPick + "</div>" +
      "</section>" + whatIfCard;
  }

  /* ---------- Priority feed ---------- */
  function feed(m) {
    var list = visible(m, m.items).filter(function (i) {
      if (filter.status === "now" && i.band !== "now") return false;
      if (filter.status === "blocked" && !i.blocker) return false;
      if (filter.status === "overdue" && !i.overdue) return false;
      if (filter.status === "handoffs" && !i.handoff) return false;
      if (filter.team !== "all" && i.team !== filter.team) return false;
      if (filter.owner !== "all" && (i.owner || "") !== filter.owner) return false;
      return true;
    });
    var teams = Object.keys(m.teams);
    var owners = Object.keys(m.people);
    var chips = [["all", "All"], ["now", "Now"], ["blocked", "Blocked"], ["overdue", "Overdue"], ["handoffs", "Handoffs"]].map(function (c) {
      return "<button class='chip' aria-pressed='" + (filter.status === c[0]) + "' data-act='filter' data-id='" + c[0] + "'>" + c[1] + "</button>";
    }).join("");
    return "<section class='card'><h2>Priority feed</h2><p class='sub'>Every open task, ranked. Pick one to see its points.</p>" +
      "<div class='chips'>" + chips + "</div>" +
      "<div class='filters'><label class='field'>Team<select data-change='team'><option value='all'>All teams</option>" + teams.map(function (t) { return "<option" + (filter.team === t ? " selected" : "") + ">" + esc(t) + "</option>"; }).join("") + "</select></label>" +
      "<label class='field'>Owner<select data-change='ownerf'><option value='all'>Everyone</option><option value=''" + (filter.owner === "" ? " selected" : "") + ">No owner</option>" + owners.map(function (k) { return "<option value='" + k + "'" + (filter.owner === k ? " selected" : "") + ">" + esc(m.people[k].name) + "</option>"; }).join("") + "</select></label></div>" +
      (list.length ? list.map(function (i) { return rowHtml(i, m); }).join("") : "<p class='empty'>No items match these filters.</p>") +
      "</section>" +
      "<section class='card'><h2>Snoozed</h2><p class='sub'>Hidden from the ranking until you bring them back.</p>" +
      (m.snoozed.length ? "<ul class='todos'>" + m.snoozed.map(function (id) {
        var t = m.byId[id];
        return "<li><span><b>" + esc(t.title) + "</b><br><small>" + esc(id) + " · " + esc(t.team) + "</small></span><button class='btn' data-act='unsnooze' data-id='" + id + "'>Bring back</button></li>";
      }).join("") + "</ul>" : "<p class='empty'>Nothing is snoozed.</p>") + "</section>";
  }

  /* ---------- Handoffs ---------- */
  function handoffs(m) {
    var v = me(m);
    var rows = m.handoffs.filter(function (i) { return sees(m, state.viewer, i) || v.role === "manager"; }).map(function (i) {
      var waiting = Math.max(0, dayDiff(m.today, i.handoff.since || m.today));
      var receiver = v.role === "manager" || v.team === i.handoff.to;
      var s = i.handoff.status;
      var acts = "";
      if (s === "waiting" || s === "submitted") {
        acts += "<button class='btn primary' data-act='accept' data-id='" + i.id + "'" + (receiver ? "" : " disabled") + ">Accept</button>";
        acts += "<button class='btn' data-act='changes' data-id='" + i.id + "'" + (receiver ? "" : " disabled") + ">Request changes</button>";
      }
      if (s === "changes") acts += "<button class='btn primary' data-act='resubmit' data-id='" + i.id + "'>Resubmit</button>";
      return "<tr><td><b>" + esc(i.title) + "</b><br><small>" + esc(i.id) + "</small></td>" +
        "<td>" + esc(i.team) + " → " + esc(i.handoff.to) + "</td>" +
        "<td><span class='pill'>" + esc(handStatus(s)) + "</span>" + (i.handoff.note ? "<br><small>" + esc(i.handoff.note) + "</small>" : "") + "</td>" +
        "<td>" + waiting + " " + (waiting === 1 ? "day" : "days") + "</td>" +
        "<td>" + esc(who(m, i.owner)) + "</td><td class='acts'>" + acts + "</td></tr>";
    }).join("");
    return "<section class='card'><h2>Handoffs</h2><p class='sub'>Work sent to another team stays here until the receiving team accepts it. Only the receiving team can accept or ask for changes.</p>" +
      (rows ? "<table class='table'><thead><tr><th>Task</th><th>From → to</th><th>Status</th><th>Waiting</th><th>Owner</th><th></th></tr></thead><tbody>" + rows + "</tbody></table>"
        : "<p class='empty'>No handoff is waiting.</p>") + "</section>";
  }

  /* ---------- Dependencies ---------- */
  function chain(m) {
    var all = m.items.concat(m.snoozed.map(function (id) { return m.byId[id]; }).filter(Boolean));
    if (!chainPick || !m.byId[chainPick]) chainPick = (m.items[0] && m.items[0].id) || null;
    var pick = all.map(function (i) {
      var id = i.id || i;
      return "<button aria-pressed='" + (chainPick === id) + "' data-act='pick' data-id='" + id + "'>" + esc(id) + " " + esc(m.byId[id].title) + "</button>";
    }).join("");
    var t = chainPick ? m.byId[chainPick] : null;
    var up = t ? m.upstream(t.id).slice().reverse() : [];
    var upHtml = up.map(function (u) {
      return "<div class='link'><b>" + esc(u.id) + " " + esc(u.title) + "</b><br><small>" + esc(u.team) + " · " + esc(who(m, u.owner)) + " · due " + nice(u.due) + "</small></div><div class='arrow'>↓</div>";
    }).join("");
    var curHtml = t ? "<div class='link'><b>" + esc(t.id) + " " + esc(t.title) + "</b><br><small>" + esc(t.team) + " · " + esc(who(m, t.owner)) + " · due " + nice(t.due) + "</small></div>" : "<p class='empty'>No task.</p>";
    var downs = t ? m.downstream(t.id) : [];
    var downHtml = downs.length ? downs.map(function (id) {
      var d = m.byId[id];
      return "<div class='arrow'>↓</div><div class='link'><b>" + esc(d.id) + " " + esc(d.title) + "</b><br><small>" + esc(d.team) + " · " + esc(who(m, d.owner)) + "</small></div>";
    }).join("") : "<div class='arrow'>Nothing waits on this task.</div>";
    return "<section class='card'><h2>Dependencies</h2><p class='sub'>Pick a task to see what it waits on, and what waits on it.</p>" +
      "<div class='picker'>" + pick + "</div><div class='chain'>" + upHtml + curHtml + downHtml + "</div></section>";
  }

  /* ---------- Team ---------- */
  function team(m) {
    var rows = Object.keys(m.teams).map(function (k) {
      var t = m.teams[k];
      var total = t.open + t.done;
      var pct = total ? Math.round((t.done / total) * 100) : 0;
      var leads = Object.keys(m.people).filter(function (x) { return m.people[x].team === t.name && m.people[x].role === "lead"; }).map(function (x) { return m.people[x].name; });
      return "<tr><td><b>" + esc(t.name) + "</b><br><small>Lead: " + esc(leads.join(", ") || "none") + "</small></td><td>" + t.open + " open</td><td>" + t.late + " late</td><td>" + t.stuck + " waiting</td>" +
        "<td><div class='bar' aria-label='" + pct + " percent done'><i style='width:" + pct + "%'></i></div></td><td>" + pct + "%</td></tr>";
    }).join("");
    var people = Object.keys(m.people).map(function (k) {
      var p = m.people[k];
      var n = m.items.filter(function (i) { return i.owner === k; }).length;
      return "<li><div><b>" + esc(p.name) + "</b><br><small>" + esc(p.team) + " · " + esc(p.role) + " · " + n + " open</small></div>" +
        "<button class='btn' data-act='away' data-id='" + k + "'>" + (p.away ? "Back at work" : "Mark away") + "</button></li>";
    }).join("");
    return "<section class='card'><h2>Teams</h2><p class='sub'>Where each team stands today.</p>" +
      "<table class='table'><thead><tr><th>Team</th><th>Open</th><th>Late</th><th>Waiting</th><th>Progress</th><th></th></tr></thead><tbody>" + rows + "</tbody></table></section>" +
      "<section class='card'><h2>People</h2><p class='sub'>Marking someone away changes the ranking, so you can see the effect.</p><ul class='todos'>" + people + "</ul></section>";
  }

  /* ---------- Search ---------- */
  function search(m) {
    var q = filter.q.trim().toLowerCase();
    var all = m.items.concat(m.done.map(function (t) { return m.byId[t.id]; })).filter(Boolean);
    var hits = visible(m, all).filter(function (i) {
      var text = (i.id + " " + i.title + " " + i.team + " " + who(m, i.owner)).toLowerCase();
      return (!q || text.indexOf(q) >= 0) && (filter.team === "all" || i.team === filter.team);
    });
    return "<section class='card'><h2>Search</h2>" +
      "<label class='field'>Find a task<input id='q' type='search' value='" + esc(filter.q) + "' placeholder='Try: Pooja, banner, Design'></label>" +
      "<p class='sub'>" + hits.length + " " + (hits.length === 1 ? "result" : "results") + (q ? " for “" + esc(q) + "”" : "") + "</p>" +
      (hits.length ? "<table class='table'><thead><tr><th>Task</th><th>Team</th><th>Owner</th><th>Status</th></tr></thead><tbody>" + hits.map(function (i) {
        return "<tr><td><b>" + esc(i.title) + "</b><br><small>" + esc(i.id) + "</small></td><td>" + esc(i.team) + "</td><td>" + esc(who(m, i.owner)) + "</td><td>" + (i.status === "done" ? "Done" : "Open") + "</td></tr>";
      }).join("") + "</tbody></table>" : "<p class='empty'>No matches. Try a shorter word.</p>") + "</section>";
  }

  /* ---------- Projects ---------- */
  function projects(m) {
    var p = DEMO.project;
    var tasks = m.items.concat(m.done.map(function (t) { return m.byId[t.id]; }));
    var done = tasks.filter(function (t) { return t && t.status === "done"; }).length;
    var days = dayDiff(p.goes_live, m.today);
    return "<section class='card'><h2>Projects</h2><p class='sub'>One launch is tracked in this demo.</p>" +
      "<div class='proj'><div><span class='eyebrow'>" + esc(DEMO.company) + "</span><h3>" + esc(p.name) + "</h3>" +
      "<p class='sub'>Goes live " + nice(p.goes_live) + " · " + (days >= 0 ? days + " days to go" : "already live") + " · Owner: " + esc(who(m, p.owner)) + "</p></div>" +
      "<div class='gauge' style='--p:" + m.health + "' role='img' aria-label='Launch health " + m.health + " out of 100'><b>" + m.health + "</b></div></div>" +
      "<p class='sub'>" + done + " of " + tasks.length + " tasks done. " + m.counts.now + " need action now.</p></section>";
  }

  /* ---------- Activity ---------- */
  function activity() {
    var rows = state.log.length ? state.log.map(function (l) { return "<li><small>" + esc(l.at) + "</small> " + esc(l.text) + "</li>"; }).join("") : "<li class='empty'>No changes yet. Changes you make show up here.</li>";
    return "<section class='card'><h2>Activity</h2><p class='sub'>Every change you made. Nothing is sent to anyone.</p>" +
      "<div class='actions'><button class='btn' data-act='reset'>Reset demo</button></div><ul class='log'>" + rows + "</ul></section>";
  }

  /* ---------- Reports ---------- */
  function reports(m) {
    var me2 = me(m);
    var yesterday = m.done.slice(0, 3).map(function (t) { return "- " + t.title; }).join("\n") || "- Nothing finished yet";
    var today2 = m.items.slice(0, 3).map(function (i) { return "- " + i.title + " (" + who(m, i.owner) + ")"; }).join("\n") || "- Nothing planned";
    var blockers = m.items.filter(function (i) { return i.blocker; }).map(function (i) { return "- " + i.title + " waits on " + i.blocker; }).join("\n") || "- None";
    var text = "Stand-up for " + (me2 ? me2.name : "Varun") + " · " + nice(m.today) + "\n\nDone:\n" + yesterday + "\n\nNext:\n" + today2 + "\n\nBlocked:\n" + blockers;
    return "<section class='card'><h2>Stand-up update</h2><p class='sub'>Ready to paste into chat. Built from the ranking, so it matches the screen.</p>" +
      "<textarea id='standup' rows='12' readonly>" + esc(text) + "</textarea>" +
      "<div class='actions'><button class='btn primary' data-act='copy-standup'>Copy update</button><button class='btn' data-act='export-csv'>Download all tasks (CSV)</button></div></section>";
  }

  /* ---------- Views ---------- */
  /* ---------- Sign in ---------- */
  function thumb(kind) {
    /* Small illustrations drawn in code (no stock photos). */
    var bg = "<rect width='160' height='100' rx='14' fill='#F7F2E8'/>";
    if (kind === "handoff") return "<svg viewBox='0 0 160 100' class='thumb' role='img' aria-label='Handoff between two teams'>" + bg +
      "<circle cx='42' cy='50' r='18' fill='#1D5C4F'/><circle cx='118' cy='50' r='18' fill='#FFFFFF' stroke='#1D5C4F' stroke-width='3'/>" +
      "<path d='M62 50 H96' stroke='#C2410C' stroke-width='3' stroke-dasharray='3 6' stroke-linecap='round'/><path d='M92 44 L100 50 L92 56' fill='none' stroke='#C2410C' stroke-width='3' stroke-linecap='round'/></svg>";
    if (kind === "chain") return "<svg viewBox='0 0 160 100' class='thumb' role='img' aria-label='A chain of tasks waiting on each other'>" + bg +
      "<rect x='18' y='38' width='34' height='24' rx='7' fill='#C2410C'/><rect x='63' y='38' width='34' height='24' rx='7' fill='#8A6A12'/><rect x='108' y='38' width='34' height='24' rx='7' fill='#1D5C4F'/>" +
      "<path d='M52 50 H63 M97 50 H108' stroke='#6F7F7A' stroke-width='3'/></svg>";
    return "<svg viewBox='0 0 160 100' class='thumb' role='img' aria-label='Team health gauge'>" + bg +
      "<path d='M40 72 A40 40 0 0 1 120 72' fill='none' stroke='#E3EFEB' stroke-width='12' stroke-linecap='round'/>" +
      "<path d='M40 72 A40 40 0 0 1 104 40' fill='none' stroke='#1D5C4F' stroke-width='12' stroke-linecap='round'/><circle cx='80' cy='72' r='6' fill='#1B2A26'/></svg>";
  }
  function login(m) {
    var mode = ui.auth || "signin";
    var people = Object.keys(m.people).map(function (k) { return m.people[k]; });
    var teams = Object.keys(m.teams);
    var chips = people.slice(0, 4).map(function (p) {
      return "<button type='button' class='chip person-chip' data-act='signin' data-id='" + esc(p.id) + "'><span class='avatar sm'>" + esc(initials(p.name)) + "</span>" + esc(p.name.split(" ")[0]) + "</button>";
    }).join("");
    var form = mode === "signin" ?
      "<h1>Sign in to Work Radar</h1><p class='sub'>Welcome back. Pick up where your team left off.</p>" +
      "<button type='button' class='btn wide' data-act='google'>Continue with Google Workspace <small>(demo)</small></button>" +
      "<div class='or'><span>or use your work email</span></div>" +
      "<form id='signin' novalidate><label class='field'>Work email<input name='email' type='email' autocomplete='email' required placeholder='varun@skillnavora.in' value='" + esc(ui.email || "") + "'></label>" +
      "<p class='err' id='signin-err' role='alert'></p>" +
      "<button class='btn primary wide' type='submit'>Continue</button></form>" +
      "<p class='swap'>New to Work Radar? <button type='button' class='link-btn' data-act='auth' data-id='signup'>Create an account</button></p>" +
      "<div class='quick'><span>Or try a demo profile:</span><div class='chips'>" + chips + "</div></div>"
      :
      "<h1>Create your account</h1><p class='sub'>Tell us who you are, and the radar shows the work you can act on.</p>" +
      "<form id='signup' novalidate>" +
      "<label class='field'>Full name<input name='name' required maxlength='40' autocomplete='name' placeholder='e.g. Varun Jindal'></label>" +
      "<label class='field'>Work email<input name='email' type='email' required autocomplete='email' placeholder='you@skillnavora.in' value='" + esc(ui.email || "") + "'></label>" +
      "<label class='field'>Team<select name='team'>" + teams.map(function (t) { return "<option>" + esc(t) + "</option>"; }).join("") + "</select></label>" +
      "<label class='field'>Role<select name='role'><option value='manager'>Manager: sees every team</option><option value='lead'>Team lead: sees their team</option><option value='member'>Member: sees own work</option></select></label>" +
      "<p class='err' id='signup-err' role='alert'></p>" +
      "<button class='btn primary wide' type='submit'>Create account and enter</button></form>" +
      "<p class='swap'>Already have an account? <button type='button' class='link-btn' data-act='auth' data-id='signin'>Sign in</button></p>";
    return "<section class='login'>" +
      "<div class='login-left'><div class='login-brand'><span class='mark' aria-hidden='true'></span>Skillnavora</div>" +
      radar(m, { label: "Team radar preview: closer to the centre means more urgent" }) +
      "<h2>Know what needs your decision before the day begins</h2>" +
      "<p>Work Radar ranks the work across your teams with fixed rules you can check, so you act on the right thing first.</p>" +
      "<div class='thumbs'>" + thumb("handoff") + thumb("chain") + thumb("gauge") + "</div></div>" +
      "<div class='login-right'><div class='login-card'><span class='eyebrow'>Skillnavora · Work Radar</span>" + form +
      "<p class='fine'>Prototype sign-in: no password is asked for or stored, and nothing leaves this browser.</p></div></div></section>";
  }

  function svgI(d) { return "<svg viewBox='0 0 24 24' width='18' height='18' fill='none' stroke='currentColor' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'>" + d + "</svg>"; }
  var ICON = {
    today: svgI("<circle cx='12' cy='12' r='8'/><circle cx='12' cy='12' r='3'/>"),
    feed: svgI("<path d='M5 7h14M5 12h10M5 17h6'/>"),
    handoffs: svgI("<path d='M4 12h12M12 7l5 5-5 5'/>"),
    chain: svgI("<rect x='3' y='9' width='6' height='6' rx='2'/><rect x='15' y='9' width='6' height='6' rx='2'/><path d='M9 12h6'/>"),
    team: svgI("<circle cx='9' cy='9' r='3'/><circle cx='17' cy='10' r='2.5'/><path d='M3 19c1-3.5 4-5 6-5s5 1.5 6 5M15 15c2 0 4.5 1 5 4'/>"),
    search: svgI("<circle cx='11' cy='11' r='6'/><path d='M20 20l-4.5-4.5'/>"),
    projects: svgI("<rect x='4' y='5' width='16' height='14' rx='2'/><path d='M4 10h16'/>"),
    reports: svgI("<path d='M6 19V11M12 19V6M18 19v-5'/>"),
    activity: svgI("<path d='M3 12h4l3-7 4 14 3-7h4'/>"),
    more: svgI("<circle cx='6' cy='12' r='1.5'/><circle cx='12' cy='12' r='1.5'/><circle cx='18' cy='12' r='1.5'/>"),
    moon: svgI("<path d='M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z'/>"),
    sun: svgI("<circle cx='12' cy='12' r='4'/><path d='M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4'/>")
  };

  var VIEWS = [["today", "Today"], ["feed", "Priority feed"], ["handoffs", "Handoffs"], ["chain", "Dependencies"], ["team", "Team"], ["search", "Search"], ["projects", "Projects"], ["reports", "Reports"], ["activity", "Activity"]];

  function render() {
    var m = model();
    document.getElementById("company").textContent = DEMO.company + " · " + DEMO.project.name;
    var label = function (v) { var n = v[0] === "handoffs" && m.counts.handoffs ? " <span class='count'>" + m.counts.handoffs + "</span>" : ""; return esc(v[1]) + n; };
    document.getElementById("nav-list").innerHTML = VIEWS.map(function (v) {
      return "<button data-view='" + v[0] + "'><span class='ico' aria-hidden='true'>" + ICON[v[0]] + "</span>" + label(v) + "</button>";
    }).join("");
    var main4 = ["today", "feed", "handoffs", "search"];
    document.getElementById("tabbar").innerHTML = VIEWS.filter(function (v) { return main4.indexOf(v[0]) >= 0; }).map(function (v) {
      return "<button data-view='" + v[0] + "'><span class='ico' aria-hidden='true'>" + ICON[v[0]] + "</span><span>" + label(v) + "</span></button>";
    }).join("") + "<button data-act='more' aria-haspopup='dialog'><span class='ico' aria-hidden='true'>" + ICON.more + "</span><span>More</span></button>";
    var vt = VIEWS.find(function (v) { return v[0] === view; });
    document.getElementById("crumb").textContent = view === "item" ? "Item details" : vt ? vt[1] : "Today";
    document.getElementById("side-project").innerHTML = "<small>Project</small><b>" + esc(DEMO.project.name) + "</b><span>Goes live " + nice(DEMO.project.goes_live) + "</span>" +
      "<div class='bar' aria-label='Launch health " + m.health + " out of 100'><i style='width:" + m.health + "%'></i></div><span>Launch health " + m.health + "/100</span>";
    var dark = document.documentElement.dataset.theme === "dark";
    var tb = document.getElementById("theme");
    tb.innerHTML = dark ? ICON.sun : ICON.moon;
    tb.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    if (!state.signedIn) {
      document.body.classList.add("out");
      main.innerHTML = login(m);
      return;
    }
    document.body.classList.remove("out");
    var u = me(m);
    document.getElementById("who").innerHTML = "<span class='avatar' aria-hidden='true'>" + esc(initials(u.name)) + "</span><span><b>" + esc(u.name) + "</b><small>" + esc(u.team) + " · " + esc(u.role) + "</small></span>";
    var html = {
      today: function () { return today(m); }, feed: function () { return feed(m); }, handoffs: function () { return handoffs(m); },
      chain: function () { return chain(m); }, team: function () { return team(m); }, search: function () { return search(m); },
      projects: function () { return projects(m); }, item: function () { return itemPage(m); }, reports: function () { return reports(m); }, activity: function () { return activity(); }
    }[view]();
    main.innerHTML = html;
    if (view === "today" && !ui.briefBusy && (!state.brief || state.brief.day !== DEMO.today)) setTimeout(function () { askBrief(false); }, 0);
    document.querySelectorAll("[data-view]").forEach(function (b) { b.classList.toggle("on", b.dataset.view === view); b.setAttribute("aria-current", b.dataset.view === view ? "page" : "false"); });
    if (view === "search") {
      var box = document.getElementById("q");
      box.addEventListener("input", function () { filter.q = box.value; render(); });
      box.focus(); box.setSelectionRange(box.value.length, box.value.length);
    }
  }

  /* ---------- Actions ---------- */
  function setView(v) { view = v; main.focus(); render(); }

  function newTaskForm() {
    var m = model();
    var teams = Object.keys(m.teams);
    layer.innerHTML = "<div class='modal' role='dialog' aria-modal='true' aria-labelledby='nt'><form class='mbox' id='ntform'>" +
      "<h2 id='nt'>New task</h2>" +
      "<label class='field'>What needs doing?<input name='title' required maxlength='80' placeholder='Short title'></label>" +
      "<label class='field'>Team<select name='team'>" + teams.map(function (t) { return "<option>" + esc(t) + "</option>"; }).join("") + "</select></label>" +
      "<label class='field'>Due<input name='due' type='date' value='" + DEMO.today + "' required></label>" +
      "<label class='field'>Done when<input name='acceptance' maxlength='120' placeholder='Optional'></label>" +
      "<label class='check'><input type='checkbox' name='critical'> Critical</label>" +
      "<label class='check'><input type='checkbox' name='customer'> Customers affected</label>" +
      "<div class='actions'><button type='button' class='btn' data-act='close-modal'>Cancel</button><button class='btn primary' type='submit'>Create task</button></div></form></div>";
    var f = document.getElementById("ntform");
    f.querySelector("input[name=title]").focus();
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var d = new FormData(f);
      var n = "N" + (state.created.length + 1);
      var title = String(d.get("title") || "").trim();
      if (!title) return;
      state.created.push({ id: n, title: title, team: d.get("team"), owner: null, due: d.get("due"), status: "todo",
        critical: !!d.get("critical"), customer: !!d.get("customer"), acceptance: String(d.get("acceptance") || ""), source: "Manual", evidence: "confirmed" });
      logIt("Created " + n + ": " + title);
      layer.innerHTML = "";
      selected = n;
      save(); toast("Task " + n + " created. It has no owner yet."); render();
    });
  }

  function copyText(text, done) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done); });
    } else fallbackCopy(text, done);
  }
  function fallbackCopy(text, done) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.left = "-9999px";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); done(); } catch (e) { toast("Copy is blocked here. Select the text and copy it by hand."); }
    document.body.removeChild(ta);
  }

  document.addEventListener("click", function (e) {
    var nav = e.target.closest("button[data-view]");
    if (nav) { layer.innerHTML = ""; setView(nav.dataset.view); return; }
    var act = e.target.closest("[data-act]");
    if (!act || act.disabled) return;
    var a = act.dataset.act, id = act.dataset.id;
    var m = model();
    var t = id ? m.byId[id] : null;
    switch (a) {
      case "select": selected = id; render(); return;
      case "view": setView(id); return;
      case "pick": chainPick = id; render(); return;
      case "filter": filter.status = id; render(); return;
      case "new-task": newTaskForm(); return;
      case "close-modal": if (act.classList.contains("sheet-wrap") && e.target !== act) return; layer.innerHTML = ""; return;
      case "done": mutate(function (s) { if (s.done.indexOf(id) < 0) s.done.push(id); selected = null; }, "Marked " + id + " done"); toast(t.title + " marked done."); return;
      case "snooze": mutate(function (s) { if (s.snoozed.indexOf(id) < 0) s.snoozed.push(id); selected = null; }, "Snoozed " + id); toast("Snoozed. Bring it back from the Priority feed."); return;
      case "unsnooze": mutate(function (s) { s.snoozed = s.snoozed.filter(function (x) { return x !== id; }); }, "Brought back " + id); return;
      case "flag": mutate(function (s) { if (s.flagged.indexOf(id) < 0) s.flagged.push(id); }, "Flagged a blocker on " + id); return;
      case "resolve": mutate(function (s) { if (s.resolved.indexOf(id) < 0) s.resolved.push(id); }, "Resolved the blocker on " + id); toast("Blocker resolved. " + id + " can move now."); return;
      case "escalate": mutate(function (s) { var b = m.byId[id].blockedBy; if (b && s.escalated.indexOf(b) < 0) s.escalated.push(b); }, "Escalated the blocker on " + id); toast("Escalated to the lead."); return;
      case "accept": mutate(function (s) { if (s.accepted.indexOf(id) < 0) s.accepted.push(id); }, "Accepted the handoff " + id); toast("Handoff accepted."); return;
      case "changes": mutate(function (s) { s.hand[id] = "changes"; }, "Requested changes on " + id); toast("Changes requested. The sender will see it."); return;
      case "resubmit": mutate(function (s) { s.hand[id] = "submitted"; }, "Resubmitted " + id); toast("Handoff sent back for review."); return;
      case "update": mutate(function (s) { s.updates.push(id); }, "Requested an update on " + id); toast("Update requested from " + who(m, t.owner) + "."); return;
      case "copy": {
        var msg = "Hi " + (t.owner ? m.people[t.owner].name.split(" ")[0] : "there") + ", can you update me on “" + t.title + "” (" + id + ")? It's due " + nice(t.due) + ".";
        copyText(msg, function () { toast("Message copied."); }); return;
      }
      case "chain": chainPick = id; setView("chain"); return;
      case "apply-plan": {
        var plan = recoveryPlan(m);
        if (!plan.length) return;
        var before = JSON.parse(JSON.stringify(state));
        state = applyMoves(state, plan);
        state.undo = before;
        logIt("Applied the recovery plan (" + plan.length + " moves)");
        save(); toast("Applied " + plan.length + " moves. Undo is one click away."); render(); return;
      }
      case "undo-plan": if (state.undo) { state = state.undo; state.undo = null; logIt("Undid the last change"); save(); toast("Undone."); render(); } return;
      case "whatif-clear": state.whatIfPerson = ""; save(); render(); return;
      case "source": {
        var key = id;
        state.sources[key] = !state.sources[key];
        logIt((state.sources[key] ? "Connected " : "Disconnected ") + key + " (demo)");
        save(); render(); return;
      }
      case "away": mutate(function (s) { s.away[id] = !(s.away[id] === true || (s.away[id] === undefined && DEMO.people.find(function (p) { return p.id === id; }).away)); }, "Changed availability for " + m.people[id].name); return;
      case "copy-standup": copyText(document.getElementById("standup").value, function () { toast("Stand-up copied."); }); return;
      case "reset": state = Object.assign(emptyState(), { log: [], signedIn: state.signedIn, viewer: state.viewer || DEMO.viewer, people: state.people || [], todos: DEMO.todos.slice(), sources: { Gmail: true, "Google Sheets": true, Calendar: true, Drive: true } }); selected = null; chainPick = null; filter = { status: "all", team: "all", owner: "all", q: "" }; save(); toast("Demo reset."); render(); return;
      case "signin": signIn(id); return;
      case "google": signIn(DEMO.viewer); return;
      case "auth": ui.auth = id; render(); var f = document.querySelector("#signin input, #signup input"); if (f) f.focus(); return;
      case "more": moreSheet(); return;
      case "brief-refresh": askBrief(true); return;
      case "open-item": selected = id; setView("item"); return;
      case "theme": layer.innerHTML = ""; toggleTheme(); return;
      case "tour": layer.innerHTML = ""; tourStep = 0; tourShow(); return;
      case "signout": layer.innerHTML = ""; document.getElementById("signout").click(); return;
      case "export-csv": exportCsv(m); return;
      case "tour-next": tourStep++; tourShow(); return;
      case "tour-end": localStorage.setItem(KEY + "-tour", "1"); layer.innerHTML = ""; return;
    }
  });

  document.addEventListener("change", function (e) {
    var el = e.target;
    var c = el.dataset.change;
    if (!c) return;
    var id = el.dataset.id;
    if (c === "owner") mutate(function (s) { s.owners[id] = el.value || null; }, "Set owner of " + id + " to " + (el.value ? DEMO.people.find(function (p) { return p.id === el.value; }).name : "nobody"));
    if (c === "due") mutate(function (s) { s.due[id] = el.value; }, "Changed due date of " + id + " to " + el.value);
    if (c === "todo") mutate(function (s) { s.todos = s.todos.map(function (t) { return t.id === id ? { id: t.id, text: t.text, done: !t.done } : t; }); }, null);
    if (c === "whatif") { state.whatIfPerson = el.value; save(); render(); }
    if (c === "team") { filter.team = el.value; render(); }
    if (c === "ownerf") { filter.owner = el.value; render(); }
  });

  var tourStep = 0;
  var TOUR = [
    ["Start on Today", "The morning brief, the recovery plan and the radar all live here. Closer to the centre means more urgent."],
    ["Every score has reasons", "Click any task to see the points behind its score. Nothing is hidden."],
    ["Changes are yours to undo", "Apply a recovery move and the Undo button brings everything back. Demo changes stay in this browser."]
  ];
  function tourShow() {
    if (tourStep >= TOUR.length) { layer.innerHTML = ""; localStorage.setItem(KEY + "-tour", "1"); return; }
    var s = TOUR[tourStep];
    layer.innerHTML = "<div class='modal' role='dialog' aria-modal='true' aria-labelledby='tt'><div class='mbox'><span class='eyebrow'>Find your way around · " + (tourStep + 1) + " of " + TOUR.length + "</span>" +
      "<h2 id='tt'>" + esc(s[0]) + "</h2><p>" + esc(s[1]) + "</p><div class='actions'><button class='btn' data-act='tour-end'>Skip</button>" +
      "<button class='btn primary' data-act='tour-next'>" + (tourStep === TOUR.length - 1 ? "Done" : "Next") + "</button></div></div></div>";
  }

  document.getElementById("reset").addEventListener("click", function () {
    state = Object.assign(emptyState(), { log: [], signedIn: state.signedIn, viewer: state.viewer || DEMO.viewer, people: state.people || [], todos: DEMO.todos.slice(), sources: { Gmail: true, "Google Sheets": true, Calendar: true, Drive: true } });
    selected = null; chainPick = null; filter = { status: "all", team: "all", owner: "all", q: "" };
    save(); toast("Demo reset."); render();
  });
  function signIn(id) {
    state.signedIn = true;
    state.viewer = id;
    view = "today"; selected = null;
    var p = model().people[id];
    logIt("Signed in as " + (p ? p.name : id));
    save(); render();
    toast("Signed in as " + (p ? p.name : id) + ".");
    if (!localStorage.getItem(KEY + "-tour")) { tourStep = 0; tourShow(); }
  }
  document.getElementById("signout").addEventListener("click", function () {
    var p = model().people[state.viewer];
    logIt("Signed out" + (p ? " (" + p.name + ")" : ""));
    state.signedIn = false; layer.innerHTML = "";
    save(); render(); toast("Signed out. See you tomorrow.");
  });
  function emailOf(p) { return p.email || (p.name.split(" ")[0].toLowerCase() + "@skillnavora.in"); }
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  document.addEventListener("submit", function (e) {
    var f = e.target;
    if (f.id === "signin") {
      e.preventDefault();
      var email = String(new FormData(f).get("email") || "").trim().toLowerCase();
      var err = document.getElementById("signin-err");
      if (!EMAIL_RE.test(email)) { err.textContent = "Enter a work email, like varun@skillnavora.in."; f.email.focus(); return; }
      var m = model();
      var hit = Object.keys(m.people).map(function (k) { return m.people[k]; }).find(function (p) { return emailOf(p) === email; });
      if (hit) { signIn(hit.id); return; }
      ui.auth = "signup"; ui.email = email; render();
      toast("No account for " + email + " yet. Create one in a few seconds.");
      var n = document.querySelector("#signup input[name=name]"); if (n) n.focus();
      return;
    }
    if (f.id === "signup") {
      e.preventDefault();
      var d = new FormData(f);
      var name = String(d.get("name") || "").trim().replace(/\s+/g, " ");
      var mail = String(d.get("email") || "").trim().toLowerCase();
      var er = document.getElementById("signup-err");
      if (!name) { er.textContent = "Enter your name."; f.name.focus(); return; }
      if (!EMAIL_RE.test(mail)) { er.textContent = "Enter a work email, like you@skillnavora.in."; f.email.focus(); return; }
      state.people = state.people || [];
      var id = "u" + (state.people.length + 1);
      state.people.push({ id: id, name: name, email: mail, team: String(d.get("team")), role: String(d.get("role")), away: false });
      ui.auth = "signin"; ui.email = "";
      signIn(id);
    }
  });

  /* Phone: the rest of the menu in a bottom sheet. */
  function moreSheet() {
    var rest = VIEWS.filter(function (v) { return ["today", "feed", "handoffs", "search"].indexOf(v[0]) < 0; });
    layer.innerHTML = "<div class='modal sheet-wrap' data-act='close-modal'><div class='sheet' role='dialog' aria-modal='true' aria-label='More'>" +
      rest.map(function (v) { return "<button data-view='" + v[0] + "'><span class='ico' aria-hidden='true'>" + ICON[v[0]] + "</span>" + esc(v[1]) + "</button>"; }).join("") +
      "<button data-act='theme'><span class='ico' aria-hidden='true'>" + ICON.moon + "</span>Light / dark</button>" +
      "<button data-act='tour'><span class='ico' aria-hidden='true'>" + ICON.today + "</span>Quick tour</button>" +
      "<button data-act='signout'><span class='ico' aria-hidden='true'>" + ICON.handoffs + "</span>Sign out</button></div></div>";
  }

  /* Reports: download every task as a spreadsheet file. */
  function exportCsv(m) {
    var rows = [["ID", "Task", "Team", "Owner", "Due", "Status", "Band", "Score", "Why"]];
    m.items.forEach(function (i) { rows.push([i.id, i.title, i.team, who(m, i.owner), i.due, "Open", i.band, i.score, i.reasons.map(function (r) { return r.label + " +" + r.pts; }).join("; ")]); });
    m.done.forEach(function (t) { rows.push([t.id, t.title, t.team, who(m, t.owner), t.due, "Done", "", "", ""]); });
    var csv = rows.map(function (r) { return r.map(function (c) { c = String(c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(","); }).join("\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "work-radar-" + m.today + ".csv";
    document.body.appendChild(a); a.click(); a.remove();
    logIt("Exported " + (rows.length - 1) + " tasks to a spreadsheet");
    save(); toast("Downloaded " + (rows.length - 1) + " tasks as a spreadsheet.");
  }

  function toggleTheme() {
    var next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("skillnavora-theme", next); } catch (e) {}
    toast(next === "dark" ? "Dark theme on." : "Light theme on.");
    render();
  }
  document.getElementById("theme").addEventListener("click", toggleTheme);

  /* Keyboard: / search, N new task, T theme, ? tour, Esc closes dialogs. */
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && layer.innerHTML) { layer.innerHTML = ""; return; }
    var tag = (e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select" || e.ctrlKey || e.metaKey || e.altKey || !state.signedIn) return;
    if (e.key === "/") { e.preventDefault(); setView("search"); }
    else if (e.key === "n" || e.key === "N") { e.preventDefault(); newTaskForm(); }
    else if (e.key === "t" || e.key === "T") { toggleTheme(); }
    else if (e.key === "?") { tourStep = 0; tourShow(); }
  });
  render();
  if (state.signedIn && !localStorage.getItem(KEY + "-tour")) { tourStep = 0; tourShow(); }
})();
