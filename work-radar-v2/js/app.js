/* Screens and saving for Skillnavora Work Radar (v2). Ranking lives in rules.js. */
(function () {
  var KEY = "brightwater-radar-v2";
  var main = document.getElementById("main");
  var toastEl = document.getElementById("toast");
  var layer = document.getElementById("layer");

  var view = "today";
  var selected = null;
  var chainPick = null;
  var filter = { status: "all", team: "all", owner: "all", q: "", hs: "all", hf: "all", ht: "all" };
  var ui = { lastRec: null, toast: "" };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function defaultSources() { return { Slack: true, Jira: true, GitHub: true, Gmail: true, Calendar: true, Docs: true, Figma: true, "Google Sheets": true, Drive: true }; }
  function load() {
    try { var x = JSON.parse(localStorage.getItem(KEY)); if (x) return x; } catch (e) {}
    return Object.assign(emptyState(), { log: [], signedIn: false, viewer: DEMO.viewer, people: [], todos: DEMO.todos.slice(), sources: defaultSources() });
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
    state.logN = (state.logN || 0) + 1;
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
  /* ---------- People pictures: illustrated avatars drawn in code (no photos) ---------- */
  var LOOKS = {
    varun: { skin: "#E0AC82", hair: "#17171C", style: "short", shirt: "#2563EB", bg: "#DCE8FF" },
    pooja: { skin: "#C98F67", hair: "#2A1A14", style: "long", shirt: "#DC2F45", bg: "#FDE4E8" },
    rohan: { skin: "#E8B994", hair: "#2B1D17", style: "short", shirt: "#0E8FB8", bg: "#DDF1F7", glasses: true },
    archit: { skin: "#D49A70", hair: "#15151A", style: "curly", shirt: "#12925A", bg: "#DDF3E7" },
    anagha: { skin: "#BE8359", hair: "#1D1410", style: "bun", shirt: "#C26A00", bg: "#FBEBD2" },
    dhruvshree: { skin: "#D9A27A", hair: "#241812", style: "long", shirt: "#6D5BD0", bg: "#E8E4FA" },
    karan: { skin: "#C58E66", hair: "#1A1A1A", style: "short", shirt: "#445B85", bg: "#E1E8F5", beard: true },
    aarav: { skin: "#D9A27A", hair: "#17171C", style: "short", shirt: "#0EA5E9", bg: "#DDF1F7" },
    ishita: { skin: "#E3B08A", hair: "#2A1A14", style: "long", shirt: "#12925A", bg: "#DDF3E7" },
    kabir: { skin: "#C98F67", hair: "#15151A", style: "curly", shirt: "#2563EB", bg: "#DCE8FF", beard: true },
    meera: { skin: "#E8B994", hair: "#3A2418", style: "bun", shirt: "#D6457A", bg: "#FCE3EE", glasses: true },
    tanvi: { skin: "#D49A70", hair: "#1D1410", style: "bob", shirt: "#F59E0B", bg: "#FBEBD2" },
    sana: { skin: "#C58E66", hair: "#241812", style: "long", shirt: "#6D5BD0", bg: "#E8E4FA" },
    vikram: { skin: "#D8A47A", hair: "#1A1A1A", style: "short", shirt: "#445B85", bg: "#E1E8F5", glasses: true },
    divya: { skin: "#E0AC82", hair: "#2B1D17", style: "bob", shirt: "#DC2F45", bg: "#FDE4E8" },
    rahul: { skin: "#BE8359", hair: "#15151A", style: "short", shirt: "#0E8FB8", bg: "#DDF1F7", beard: true, glasses: true },
    ananya: { skin: "#E3B08A", hair: "#3A2418", style: "long", shirt: "#C26A00", bg: "#FBEBD2" },
    mohit: { skin: "#D8A47A", hair: "#16161A", style: "short", shirt: "#7C3AED", bg: "#EADFFD", glasses: true, beard: true },
    neha: { skin: "#E3B08A", hair: "#3A2418", style: "bob", shirt: "#D6457A", bg: "#FCE3EE" }
  };
  var SKINS = ["#E8B994", "#D49A70", "#C58E66", "#BE8359", "#E0AC82", "#D9A27A"];
  var HAIRS = ["#17171C", "#2A1A14", "#3A2418", "#1D1410"];
  var SHIRTS = ["#2563EB", "#0E8FB8", "#12925A", "#C26A00", "#6D5BD0", "#DC2F45", "#445B85"];
  var BGS = ["#DCE8FF", "#DDF1F7", "#DDF3E7", "#FBEBD2", "#E8E4FA", "#FDE4E8"];
  var STYLES = ["short", "long", "bun", "curly", "bob", "short"];
  function hash(str) { var h = 7; for (var k = 0; k < str.length; k++) h = (h * 31 + str.charCodeAt(k)) >>> 0; return h; }
  function lookFor(p) {
    if (LOOKS[p.id]) return LOOKS[p.id];
    var h = hash(p.id + p.name);
    return { skin: SKINS[h % 6], hair: HAIRS[(h >> 3) % 4], style: STYLES[(h >> 5) % 6], shirt: SHIRTS[(h >> 7) % 7], bg: BGS[(h >> 9) % 6], glasses: (h >> 11) % 4 === 0 };
  }
  /* When real pictures are shared, add their ids here and drop the files in assets/people/<id>.jpg. */
  var PHOTOS = { varunk: "jpg", varun: "jpg", pooja: "jpg", anagha: "jpg", dhruvshree: "jpg", rohan: "png", mohit: "png", archit: "png", karan: "png", neha: "png", aarav: "png", ishita: "png", kabir: "png", meera: "png", tanvi: "png", sana: "png", vikram: "png", divya: "png", rahul: "png", ananya: "png" };
  function avatar(p, size) {
    size = size || 36;
    if (p && PHOTOS[p.id]) return "<img class='av" + (p.away ? " away" : "") + "' src='assets/people/" + esc(p.id) + "." + PHOTOS[p.id] + "' width='" + size + "' height='" + size + "' alt='" + esc(p.name) + "' title='" + esc(p.name) + (p.away ? " (away)" : "") + "' loading='lazy'>";
    return avatarSvg(p, size);
  }
  function avatarSvg(p, size) {
    size = size || 36;
    if (!p) return "<span class='av ghostav' style='width:" + size + "px;height:" + size + "px;font-size:" + Math.round(size * 0.45) + "px' role='img' aria-label='Unassigned' title='Unassigned'>?</span>";
    var L = lookFor(p), hair = L.hair, skin = L.skin;
    var back = L.style === "long" ? "<path d='M13 60 L13 30 C13 8 51 8 51 30 L51 60 Z' fill='" + hair + "'/>" :
      L.style === "bob" ? "<path d='M14 45 L14 30 C14 9 50 9 50 30 L50 45 Z' fill='" + hair + "'/>" : "";
    var top = L.style === "curly" ?
      "<g fill='" + hair + "'><circle cx='22' cy='20' r='5'/><circle cx='28' cy='15.5' r='5.5'/><circle cx='36' cy='15.5' r='5.5'/><circle cx='42' cy='20' r='5'/><circle cx='32' cy='14' r='5'/></g>" :
      "<path d='M20.5 26 C19 11 45 11 43.5 26 C41 20.5 37 18.5 32 18.5 C27 18.5 23 20.5 20.5 26 Z' fill='" + hair + "'/>" + (L.style === "bun" ? "<circle cx='32' cy='10.5' r='5.5' fill='" + hair + "'/>" : "");
    var glasses = L.glasses ? "<g fill='none' stroke='#1B2233' stroke-width='1.2'><circle cx='27.5' cy='27.5' r='3.6'/><circle cx='36.5' cy='27.5' r='3.6'/><path d='M31.1 27.5h1.8'/></g>" : "";
    var beard = L.beard ? "<path d='M21 30.5 C22 41.5 42 41.5 43 30.5 C40 36 24 36 21 30.5 Z' fill='" + hair + "' opacity='.92'/>" : "";
    return "<svg class='av" + (p.away ? " away" : "") + "' viewBox='0 0 64 64' width='" + size + "' height='" + size + "' role='img' aria-label='" + esc(p.name) + "'><title>" + esc(p.name) + (p.away ? " (away)" : "") + "</title>" +
      "<defs><radialGradient id='g" + esc(p.id) + "' cx='.5' cy='.35' r='.8'><stop offset='0' stop-color='#fff' stop-opacity='.55'/><stop offset='1' stop-color='#fff' stop-opacity='0'/></radialGradient></defs>" +
      "<rect width='64' height='64' fill='" + L.bg + "'/><rect width='64' height='64' fill='url(#g" + esc(p.id) + ")'/>" + back +
      "<path d='M5 66 C5 51 19 46.5 32 46.5 C45 46.5 59 51 59 66 Z' fill='" + L.shirt + "'/>" +
      "<path d='M24.5 47 L32 57 L39.5 47 Z' fill='#FFFFFF' opacity='.95'/><path d='M28 46.5 L32 52 L36 46.5' fill='none' stroke='" + L.shirt + "' stroke-width='1' opacity='.4'/>" +
      "<rect x='27' y='38' width='10' height='11' rx='4' fill='" + skin + "'/><path d='M27 44 Q32 47 37 44 L37 47 L27 47 Z' fill='#000' opacity='.08'/>" +
      "<ellipse cx='20.6' cy='28' rx='2.2' ry='3.2' fill='" + skin + "'/><ellipse cx='43.4' cy='28' rx='2.2' ry='3.2' fill='" + skin + "'/>" +
      "<ellipse cx='32' cy='27' rx='11' ry='12.5' fill='" + skin + "'/>" + top + beard +
      "<circle cx='24.8' cy='31.5' r='2.4' fill='#E58A8A' opacity='.28'/><circle cx='39.2' cy='31.5' r='2.4' fill='#E58A8A' opacity='.28'/>" +
      "<path d='M24.3 23.6 Q27.5 21.8 30.5 23.2 M33.5 23.2 Q36.5 21.8 39.7 23.6' fill='none' stroke='" + hair + "' stroke-width='1.3' stroke-linecap='round'/>" +
      "<ellipse cx='27.5' cy='27.6' rx='1.5' ry='1.7' fill='#1B2233'/><ellipse cx='36.5' cy='27.6' rx='1.5' ry='1.7' fill='#1B2233'/>" +
      "<circle cx='28' cy='27' r='.5' fill='#fff'/><circle cx='37' cy='27' r='.5' fill='#fff'/>" +
      "<path d='M32 28.5 Q33.2 31.2 31.4 31.6' fill='none' stroke='#000' stroke-opacity='.18' stroke-width='1' stroke-linecap='round'/>" +
      "<path d='M28.2 34 Q32 37.2 35.8 34' fill='none' stroke='#8A3E32' stroke-width='1.5' stroke-linecap='round'/>" + glasses + "</svg>";
  }
  window.WR_AVATAR_SVG = function (p, size) { return avatarSvg(p, size); };
  function pav(m, id, size) { return avatar(id ? m.people[id] : null, size); }

  /* Radar in the hero style: morning sun, rings, and one avatar per person.
     Each person sits by their most urgent open task: closer to the centre means more urgent. */
  function initials(name) {
    return name.split(" ").map(function (w) { return w.charAt(0); }).join("").slice(0, 2).toUpperCase();
  }
  function radar(m, opts) {
    opts = opts || {};
    var C = { x: 250, y: 230, r: 150 };
    var COL = { now: "#DC2F45", next: "#C26A00", later: "#0E8FB8" };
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
    var hand = m.handoffs.length ? "<path d='M100 360 C 160 318, 205 322, 228 300' fill='none' stroke='#DC2F45' stroke-width='3' stroke-dasharray='2 8' stroke-linecap='round'/>" : "";
    return "<svg class='hero-art' viewBox='0 0 640 420' role='img' aria-label='" + esc(opts.label || "Radar of the team: closer to the centre means more urgent") + "'>" +
      "<defs><linearGradient id='sky' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#EAF1FF'/><stop offset='0.7' stop-color='#F5F8FF'/><stop offset='1' stop-color='#F5F8FF'/></linearGradient>" +
      "<radialGradient id='sun' cx='0.5' cy='0.5' r='0.5'><stop offset='0' stop-color='#F6C86A'/><stop offset='1' stop-color='#F6C86A' stop-opacity='0'/></radialGradient></defs>" +
      "<rect width='640' height='420' rx='28' fill='url(#sky)'/>" +
      "<circle cx='520' cy='92' r='110' fill='url(#sun)'/><circle cx='520' cy='92' r='34' fill='#F3B94A'/>" +
      "<circle cx='" + C.x + "' cy='" + C.y + "' r='" + C.r + "' fill='#FFFFFF' fill-opacity='0.72' stroke='#CFDCF3' stroke-width='2'/>" +
      "<circle cx='" + C.x + "' cy='" + C.y + "' r='100' fill='none' stroke='#CFDCF3' stroke-width='1.5' stroke-dasharray='4 6'/>" +
      "<circle cx='" + C.x + "' cy='" + C.y + "' r='50' fill='none' stroke='#CFDCF3' stroke-width='1.5' stroke-dasharray='4 6'/>" +
      "<path d='M" + C.x + " " + C.y + " L" + C.x + " " + (C.y - C.r) + " A" + C.r + " " + C.r + " 0 0 1 " + (C.x + 106) + " " + (C.y - 106) + " Z' fill='#2563EB' fill-opacity='0.12'/>" +
      "<line x1='" + C.x + "' y1='" + C.y + "' x2='" + (C.x + 106) + "' y2='" + (C.y - 106) + "' stroke='#2563EB' stroke-width='2'/>" +
      hand + dots +
      "<circle cx='" + C.x + "' cy='" + C.y + "' r='6' fill='#2563EB'/>" +
      "<g font-size='14' fill='#0F1B33'><circle cx='446' cy='214' r='8' fill='#DC2F45'/><text x='462' y='219'>Act now</text>" +
      "<circle cx='446' cy='244' r='8' fill='#C26A00'/><text x='462' y='249'>Plan next</text>" +
      "<circle cx='446' cy='274' r='8' fill='#0E8FB8'/><text x='462' y='279'>Later</text></g></svg>";
  }

  function rowHtml(i, m) {
    var why = i.reasons.slice(0, 2).map(function (r) { return esc(r.label); }).join(" · ");
    var tag = i.overdue ? "Overdue" : i.dueToday ? "Due today" : i.blocker ? "Blocked" : i.handoff ? "Handoff" : esc(i.team);
    return "<button class='row " + i.band + "' data-act='select' data-id='" + i.id + "' aria-pressed='" + (selected === i.id) + "'>" +
      "<span class='score' aria-label='Score " + i.score + "'>" + i.score + "</span>" +
      "<span><b>" + esc(i.title) + "</b><small>" + pav(m, i.owner, 20) + esc(i.team) + " · " + esc(who(m, i.owner)) + " · due " + nice(i.due) + "</small>" +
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
      "<div class='person-line'>" + pav(m, i.owner, 36) + "<span>" + esc(who(m, i.owner)) + "</span></div>" +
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
      "<h1 class='page-title'>" + esc(t.title) + "</h1><div class='person-line'>" + pav(m, t.owner, 34) + "<span>" + esc(who(m, t.owner)) + "</span></div><p class='sub'>Due " + nice(t.due) + " · " + esc(t.evidence === "inferred" ? "Inferred risk" : "Confirmed fact") + "</p></div>" +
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
      ui.briefBusy = false; save(); if ((view === "today" || view === "brief") && state.signedIn) render();
    }
    if (location.protocol === "file:") return rules("Opened from a file, so the AI is off. Open the website to use it.");
    ui.briefBusy = true;
    if (view === "today" || view === "brief") render();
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
        if ((view === "today" || view === "brief") && state.signedIn) render();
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

  /* ---------- Launch tracks (project cards on Today) ---------- */
  function taskState(i) {
    if (i.overdue) return ["Overdue", "now"];
    if (i.below.length) return ["Blocking", "now"];
    if (i.blocker) return ["Waiting", "next"];
    if (i.handoff) return ["Handoff", "next"];
    if (i.status === "doing") return ["In progress", "later"];
    return ["Not started", ""];
  }
  function tracksHtml(m) {
    var list = tracks(m, DEMO);
    var cards = list.map(function (t) {
      var pct = t.total ? Math.round((t.done / t.total) * 100) : 0;
      var pill = t.status === "risk" ? ["At risk", "now"] : t.status === "done" ? ["All done", "ok"] : ["On track", "ok"];
      var rows = t.items.slice(0, 4).map(function (i) {
        var st = taskState(i);
        return "<button class='trow " + i.band + "' data-act='open-item' data-id='" + esc(i.id) + "'>" + pav(m, i.owner, 34) +
          "<span class='t'><b>" + esc(i.title) + "</b><small>" + esc(who(m, i.owner)) + (i.overdue ? " · overdue" : " · due " + nice(i.due)) + "</small></span>" +
          "<span class='pill " + st[1] + "'>" + st[0] + "</span></button>";
      }).join("");
      var n = t.next, decide;
      if (!n) decide = "<div class='decide'><div><span>Next decision</span><b>Nothing open in this track</b></div></div>";
      else {
        var act = (n.blocker || n.overdue) ? ["update", "Chase"] : !n.owner ? ["assign-free", "Assign"] : ["open-item", "Open"];
        decide = "<div class='decide'><div><span>Next decision</span><b>Start with “" + esc(n.title) + "”</b></div><button class='btn sm primary' data-act='" + act[0] + "' data-id='" + esc(n.id) + "'>" + act[1] + "</button></div>";
      }
      return "<article class='card track'><div><div class='meta'>" + esc(DEMO.project.name) + " · led by " + esc(who(m, t.owner)) + "</div><h3>" + esc(t.name) + "</h3>" +
        "<div class='meta'>" + (t.daysLeft >= 0 ? "Goes live in " + t.daysLeft + (t.daysLeft === 1 ? " day" : " days") : "Already live") + " · " + nice(t.goes_live) + "</div></div>" +
        "<div class='prog'><span class='pill " + pill[1] + "'>" + pill[0] + "</span><span>" + t.done + " of " + t.total + " tasks complete</span></div>" +
        "<div class='bar' aria-label='" + pct + " percent done'><i style='width:" + pct + "%'></i></div>" + rows + decide + "</article>";
    }).join("");
    return "<div class='sect-head'><h2>Launch tracks</h2><span class='sub'>Where each part of the launch stands</span></div><div class='tracks'>" + cards + "</div>";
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
    var ahead = null;
    if (plan.length) ahead = buildModel(DEMO, applyMoves(state, plan)).health;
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
      return "<li><span>" + esc(k) + "</span><button class='btn sm' data-act='source' data-id='" + esc(k) + "'>" + (state.sources[k] ? "Disconnect" : "Connect") + "</button></li>";
    }).join("");
    var off = Object.keys(state.sources).filter(function (k) { return !state.sources[k]; });
    var banner = off.length ? "<div class='banner warn' role='status'><b>Sync problem:</b> " + esc(off.join(", ")) + (off.length === 1 ? " is" : " are") + " not connected, so work from " + (off.length === 1 ? "it" : "them") + " may be missing. <button class='link-btn' data-act='source' data-id='" + esc(off[0]) + "'>Reconnect " + esc(off[0]) + "</button></div>" : "";
    var clear = !c.open ? "<section class='card calm'><h2>All clear</h2><p class='sub'>Nothing is open. Every task is done or snoozed. Enjoy a quiet morning, or press Reset demo to start the story again.</p></section>" : "";
    var tn = tracks(m, DEMO).length;
    return banner + clear + "<section class='card hero'><div><span class='eyebrow'>" + esc(DEMO.company) + " · " + nice(m.today) + "</span>" +
      "<h1 class='greet'>Good morning, <span class='name'>" + esc(p ? p.name : "Varun Jindal") + "</span></h1>" +
      "<p class='lead'>" + scopeLabel + " is <span class='" + (c.now ? "hl-clay" : "hl-ok") + "'>" + (c.now ? "at risk" : "on track") + "</span>: " + c.now + " urgent " + (c.now === 1 ? "task" : "tasks") + ", " +
      c.noOwner + " without an owner, " + c.blocked + " waiting on another task.</p>" +
      "<p>" + tn + " launch tracks · launch health <b>" + m.health + "/100</b> · " + (state.logN || 0) + " " + ((state.logN || 0) === 1 ? "update" : "updates") + " today</p>" +
      "<div class='actions'><button class='btn primary' data-act='new-task'>New task</button>" +
      "<button class='btn' data-act='view' data-id='feed'>Open priority feed</button></div></div>" +
      "<div class='arttop'>" + radar(m) + "<span class='capt'>" + Object.keys(m.people).length + " people · " + Object.keys(m.teams).length + " teams</span></div></section>" +
      todayStats(m, c) +
      tracksHtml(m) +
      "<section class='grid2 today2'><div class='card brief-card'>" + briefHtml(m) + ratingHtml() + "</div>" + dayCard(m) + "</section>" +
      asksHtml(m) +
      planCard +
      "<section class='grid'><div class='card'><h2>What to do first</h2><p class='sub'>Highest score first. Each score lists its points.</p>" + sections + "</div>" +
      "<div>" + detailHtml(m) + "</div></section>" +
      "<section class='grid2'>" +
      "<div class='card'><h2>Personal to-dos</h2><ul class='todos'>" + todos + "</ul></div>" +
      "<div class='card'><h2>Connected sources</h2><p class='sub'>Demo only: connections are simulated and nothing is read from your accounts.</p><ul class='todos'>" + src + "</ul></div>" +
      "<div class='card'><h2>What-if</h2>" + whatIfPick + "</div>" +
      "</section>" + whatIfCard;
  }

  /* ---------- Page banner (title, line and a small drawn picture), like the reference ---------- */
  var BANNERS = { feed: "Two colleagues going through the ranked list on a laptop", handoff: "Two teams shaking hands on a handover", team: "A group portrait of the team", brief: "Colleagues reviewing a chart", reports: "A team celebrating a launch" };
  var BANNER_FILE = { feed: "feed", handoff: "handoffs", team: "team", brief: "brief", reports: "reports" };
  function pageHero(title, line, kind, extra) {
    var art = BANNER_FILE[kind] ? "<img class='banner' src='assets/banners/" + BANNER_FILE[kind] + ".jpg' alt='" + esc(BANNERS[kind]) + "'>" : thumb(kind);
    return "<section class='card pagehero'><div><h1>" + esc(title) + "</h1><p>" + line + "</p>" + (extra || "") + "</div>" + art + "</section>";
  }
  function roleLabel(p) { return !p ? "" : (p.title || (p.role === "manager" ? "Manager" : p.role === "lead" ? "Team lead" : "Team member")); }
  function dueText(m, i) {
    var d = dayDiff(i.due, m.today);
    if (d < 0) return ["Overdue since " + (d === -1 ? "yesterday" : (-d) + " days ago"), "late"];
    if (d === 0) return ["Due today", "today"];
    if (d === 1) return ["Due tomorrow", ""];
    return ["Due " + nice(i.due), ""];
  }

  /* One task as a card: picture, name, job title, due, status, and Assign / Complete / Defer. */
  function cardHtml(m, i, trk) {
    var opt = function (val, label, cur) { return "<option value='" + esc(val) + "'" + (cur === val ? " selected" : "") + ">" + esc(label) + "</option>"; };
      var p = i.owner ? m.people[i.owner] : null;
      var du = dueText(m, i), tr = trk[i.track];
      var pills = [];
      if (i.below.length) pills.push(i.below.length + (i.below.length === 1 ? " item depends on it" : " items depend on it"));
      if (tr && tr.status === "risk") pills.push(tr.name + " at risk");
      if (!pills.length && i.reasons[0]) pills.push(i.reasons[0].label);
      var st = i.blocker || i.flagged ? "blocked" : i.status === "review" ? "review" : i.status === "doing" ? "doing" : "todo";
      var statusUi = i.handoff ? "<div class='statusbar'>" + (i.handoff.status === "changes" ? "Changes requested" : "Awaiting review") + "</div>" :
        "<select class='statusbar' data-change='status' data-id='" + esc(i.id) + "' aria-label='Status of " + esc(i.title) + "'>" +
        [["todo", "Not started"], ["doing", "In progress"], ["review", "In review"], ["blocked", "Blocked"]].map(function (o) { return opt(o[0], o[1], st); }).join("") + "</select>";
      return "<article class='card fcard " + i.band + "'><span class='score sm' title='Score " + i.score + ": " + esc(i.reasons.map(function (r) { return r.label + " +" + r.pts; }).join(", ")) + "' aria-label='Score " + i.score + "'>" + i.score + "</span>" +
        "<div class='who1'>" + avatar(p, 64) + "<b>" + esc(p ? p.name : "No owner yet") + "</b><small>" + esc(p ? roleLabel(p) : "Assign someone") + "</small></div>" +
        "<div class='teamline'>" + (i.handoff ? "Handoff · " + esc(i.team) + " to " + esc(i.handoff.to) : esc(i.team)) + "</div>" +
        "<button class='ftitle' data-act='open-item' data-id='" + esc(i.id) + "'>" + esc(i.title) + "</button>" +
        "<div class='due " + du[1] + "'>" + du[0] + "</div><div class='proj1'>" + esc(tr ? tr.name : DEMO.project.name) + "</div>" +
        "<div class='fpills'>" + pills.slice(0, 2).map(function (x) { return "<span class='pill'>" + esc(x) + "</span>"; }).join("") + "</div>" +
        statusUi +
        "<div class='fbtns'><button class='btn sm' data-act='assign-menu' data-id='" + esc(i.id) + "'>Assign</button>" +
        "<button class='btn sm primary' data-act='done' data-id='" + esc(i.id) + "'>Complete</button>" +
        "<button class='btn sm' data-act='snooze' data-id='" + esc(i.id) + "'>Defer</button></div></article>";
  }

  /* ---------- Priority feed: one card per task, ranked ---------- */
  function feed(m) {
    var fs = filter.fshow || "open", fp = filter.fprio || "all", ft = filter.ftype || "all";
    var trk = {};
    tracks(m, DEMO).forEach(function (t) { trk[t.id] = t; });
    var list = visible(m, m.items).filter(function (i) {
      if (fs === "now" && i.band !== "now") return false;
      if (fs === "blocked" && !i.blocker && !i.flagged) return false;
      if (fs === "overdue" && !i.overdue) return false;
      if (fs === "handoffs" && !i.handoff) return false;
      if (fp !== "all" && i.band !== fp) return false;
      if (ft === "task" && i.handoff) return false;
      if (ft === "handoff" && !i.handoff) return false;
      if (filter.team !== "all" && i.team !== filter.team) return false;
      if (filter.owner !== "all" && (i.owner || "") !== filter.owner) return false;
      return true;
    });
    var teams = Object.keys(m.teams), owners = Object.keys(m.people);
    var opt = function (val, label, cur) { return "<option value='" + esc(val) + "'" + (cur === val ? " selected" : "") + ">" + esc(label) + "</option>"; };
    var filters = "<div class='filters center'>" +
      "<label class='field'>Show<select data-change='fshow'>" + opt("open", "Open work", fs) + opt("now", "Act now", fs) + opt("blocked", "Blocked", fs) + opt("overdue", "Overdue", fs) + opt("handoffs", "Handoffs", fs) + "</select></label>" +
      "<label class='field'>Priority<select data-change='fprio'>" + opt("all", "Any priority", fp) + opt("now", "Now", fp) + opt("next", "Next", fp) + opt("later", "Later", fp) + "</select></label>" +
      "<label class='field'>Type<select data-change='ftype'>" + opt("all", "Tasks and handoffs", ft) + opt("task", "Tasks", ft) + opt("handoff", "Handoffs", ft) + "</select></label>" +
      "<label class='field'>Team<select data-change='team'><option value='all'>All teams</option>" + teams.map(function (t) { return opt(t, t, filter.team); }).join("") + "</select></label>" +
      "<label class='field'>Owner<select data-change='ownerf'><option value='all'>Everyone</option><option value=''" + (filter.owner === "" ? " selected" : "") + ">No owner</option>" + owners.map(function (k) { return opt(k, m.people[k].name, filter.owner); }).join("") + "</select></label></div>";
    var cards = list.map(function (i) { return cardHtml(m, i, trk); }).join("");
    var snoozed = "<section class='card' style='margin-top:18px'><h2>Deferred</h2><p class='sub'>Hidden from the ranking until you bring them back.</p>" +
      (m.snoozed.length ? "<ul class='todos'>" + m.snoozed.map(function (id) {
        var t = m.byId[id];
        return "<li><span><b>" + esc(t.title) + "</b><br><small>" + esc(id) + " · " + esc(t.team) + "</small></span><button class='btn sm' data-act='unsnooze' data-id='" + id + "'>Bring back</button></li>";
      }).join("") + "</ul>" : "<p class='empty'>Nothing is deferred.</p>") + "</section>";
    return pageHero("Priority feed", "Every open task and handoff ranked by urgency and impact. The score on each card lists its points.", "feed",
      "<p class='sub'><button class='link-btn' data-act='view' data-id='chain'>See dependency chains</button></p>") +
      "<section class='card'>" + filters + "<p class='sub center'>" + list.length + (list.length === 1 ? " item" : " items") + "</p></section>" +
      (cards ? "<div class='fcards'>" + cards + "</div>" : "<section class='card' style='margin-top:16px'><p class='empty'>No items match these filters. Try another team or status.</p></section>") + snoozed;
  }

  /* ---------- Handoffs ---------- */
  function handoffs(m) {
    var v = me(m);
    var all = m.handoffs.filter(function (i) { return sees(m, state.viewer, i) || v.role === "manager"; });
    var hs = filter.hs || "all", hf = filter.hf || "all", ht = filter.ht || "all";
    var list = all.filter(function (i) {
      var s = i.handoff.status;
      return (hs === "all" || s === hs) && (hf === "all" || i.team === hf) && (ht === "all" || i.handoff.to === ht);
    });
    var froms = [], tos = [];
    all.forEach(function (i) { if (froms.indexOf(i.team) < 0) froms.push(i.team); if (tos.indexOf(i.handoff.to) < 0) tos.push(i.handoff.to); });
    var opt = function (val, label, cur) { return "<option value='" + esc(val) + "'" + (cur === val ? " selected" : "") + ">" + esc(label) + "</option>"; };
    var filters = "<div class='filters'>" +
      "<label class='field'>Status<select data-change='hs'>" + opt("all", "Any status (" + all.length + ")", hs) + opt("waiting", "Awaiting review", hs) + opt("submitted", "Submitted", hs) + opt("changes", "Changes requested", hs) + "</select></label>" +
      "<label class='field'>Handed over by<select data-change='hf'>" + opt("all", "Any team", hf) + froms.map(function (t) { return opt(t, t, hf); }).join("") + "</select></label>" +
      "<label class='field'>Received by<select data-change='ht'>" + opt("all", "Any team", ht) + tos.map(function (t) { return opt(t, t, ht); }).join("") + "</select></label></div>";
    var cards = list.map(function (i) {
      var s = i.handoff.status;
      var from = i.owner ? m.people[i.owner] : null, to = receiverOf(m, i.handoff.to);
      var waiting = Math.max(0, dayDiff(m.today, i.handoff.since || m.today));
      var receiver = v.role === "manager" || v.team === i.handoff.to;
      var tr = tracks(m, DEMO).find(function (t) { return t.id === i.track; });
      var acts = "";
      if (s === "waiting" || s === "submitted") {
        acts += "<button class='btn primary sm' data-act='accept' data-id='" + esc(i.id) + "'" + (receiver ? "" : " disabled") + ">Accept</button>";
        acts += "<button class='btn sm' data-act='changes' data-id='" + esc(i.id) + "'" + (receiver ? "" : " disabled") + ">Request changes</button>";
      }
      if (s === "changes") acts += "<button class='btn primary sm' data-act='resubmit' data-id='" + esc(i.id) + "'>Resubmit</button>";
      acts += "<button class='btn sm' data-act='open-item' data-id='" + esc(i.id) + "'>Open</button>";
      return "<article class='card hcard'><div class='hflow " + (s === "changes" ? "changes" : "") + "'>" + avatar(from, 56) + "<span class='arrowline'></span>" + avatar(to, 56) + "</div>" +
        "<div class='teams'>" + esc(i.team) + " to " + esc(i.handoff.to) + "</div><h3>" + esc(i.title) + "</h3>" +
        "<div class='teams'>" + esc(from ? from.name.split(" ")[0] : "Nobody") + " hands over to " + esc(to ? to.name.split(" ")[0] : "the team") + "</div>" +
        "<div class='hstats'><div><small>Status</small><span class='pill " + (s === "changes" ? "next" : "later") + "'>" + (s === "changes" ? "Changes requested" : "Awaiting review") + "</span></div>" +
        "<div><small>Waiting</small>" + (waiting === 0 ? "Today" : waiting + (waiting === 1 ? " day" : " days")) + "</div>" +
        "<div><small>Depends on it</small>" + i.below.length + (i.below.length === 1 ? " item" : " items") + "</div></div>" +
        (i.handoff.note ? "<div class='teams'>“" + esc(i.handoff.note) + "”</div>" : "") +
        "<div class='teams'>For " + esc(tr ? tr.name : DEMO.project.name) + "</div><div class='acts'>" + acts + "</div></article>";
    }).join("");
    return pageHero("Handoffs", "Work passing from one team to another, and how long each handover has waited. Only the receiving team can accept or ask for changes.", "handoff") +
      "<section class='card'>" + filters + "<p class='sub center'>" + list.length + " open of " + all.length + " handoffs</p></section>" +
      (cards ? "<div class='hcards' style='margin-top:16px'>" + cards + "</div>" : "<section class='card'><p class='empty'>No handoff matches. Try another status or team.</p></section>");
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

  /* ---------- Team: every person as a card, then department health ---------- */
  function team(m) {
    var ps = filter.pshow || "all", pd = filter.pdept || "all";
    var all = Object.keys(m.people).map(function (k) { return m.people[k]; });
    var stat = {};
    all.forEach(function (p) { stat[p.id] = peopleStatus(m, p.id); });
    var list = all.filter(function (p) { return (ps === "all" || stat[p.id].state === ps) && (pd === "all" || p.team === pd); });
    var teams = Object.keys(m.teams);
    var opt = function (val, label, cur) { return "<option value='" + esc(val) + "'" + (cur === val ? " selected" : "") + ">" + esc(label) + "</option>"; };
    var filters = "<div class='filters center'><label class='field'>Show<select data-change='pshow'>" + opt("all", "Everyone (" + all.length + ")", ps) + opt("blocked", "Blocked", ps) + opt("holding", "Holding others up", ps) + opt("away", "Away", ps) + opt("free", "Not blocked", ps) + "</select></label>" +
      "<label class='field'>Department<select data-change='pdept'>" + opt("all", "All departments", pd) + teams.map(function (t) { return opt(t, t, pd); }).join("") + "</select></label></div>";
    var LABEL = { blocked: ["Blocked", "now"], holding: ["Holding others up", "next"], away: ["Away", ""], free: ["Not blocked", "ok"] };
    var cards = list.map(function (p) {
      var s = stat[p.id], lab = LABEL[s.state];
      var line = s.task ? "<div class='ptask'>" + esc(s.task.title) + (s.state === "blocked" && s.waitingOn && m.people[s.waitingOn] ? "<small>waiting on " + esc(m.people[s.waitingOn].name.split(" ")[0]) + "</small>" : s.state === "holding" ? "<small>" + s.task.below.length + (s.task.below.length === 1 ? " task waits" : " tasks wait") + " on it</small>" : "") + "</div>" : "";
      return "<article class='card pcard " + s.state + "'>" + avatar(p, 84) + "<b>" + esc(p.name) + "</b><span class='ptitle'>" + esc(roleLabel(p)) + "</span><span class='pdept'>" + esc(p.team) + "</span>" +
        "<span class='pill " + lab[1] + "'>" + lab[0] + "</span><span class='pcount'>" + s.open + (s.open === 1 ? " open task" : " open tasks") + "</span>" + line +
        (p.away && p.awayNote ? "<small class='sub'>" + esc(p.awayNote) + "</small>" : "") +
        "<button class='btn sm' data-act='away' data-id='" + esc(p.id) + "'>" + (p.away ? "Back at work" : "Mark away") + "</button></article>";
    }).join("");
    var depts = Object.keys(m.teams).map(function (k) {
      var t = m.teams[k];
      var total = t.open + t.done;
      var pct = total ? Math.round((t.done / total) * 100) : 0;
      var health = t.late > 0 || t.stuck > 1 ? ["Stretched", "now"] : t.stuck > 0 ? ["Watch", "next"] : ["Healthy", "ok"];
      var ppl = all.filter(function (p) { return p.team === t.name; });
      return "<article class='card tcard'><div class='ph'><div><h3>" + esc(t.name) + "</h3><p class='sub'>" + ppl.length + (ppl.length === 1 ? " person" : " people") + " · " + t.open + " open · " + t.late + " late · " + t.stuck + " waiting</p></div><span class='pill " + health[1] + "'>" + health[0] + "</span></div>" +
        "<div class='pile'>" + ppl.map(function (p) { return avatar(p, 32); }).join("") + "</div>" +
        "<div class='bar' aria-label='" + pct + " percent done'><i style='width:" + pct + "%'></i></div><p class='sub'>" + (total ? pct + "% done" : "No tasks of their own yet") + "</p></article>";
    }).join("");
    return pageHero("Team", "Everyone on the launch, what each person is dealing with, and how each department is doing. Marking someone away changes the ranking, so you can see the effect.", "team") +
      "<section class='card'>" + filters + "<p class='sub center'>" + list.length + (list.length === 1 ? " person" : " people") + "</p></section>" +
      (cards ? "<div class='pcards'>" + cards + "</div>" : "<section class='card' style='margin-top:16px'><p class='empty'>Nobody matches. Try another status or department.</p></section>") +
      "<div class='sect-head'><h2>Department health</h2><span class='sub'>Open, late and waiting work per team</span></div><div class='tcards'>" + depts + "</div>";
  }

  /* ---------- AI brief page: the brief, insight cards, and how it is checked ---------- */
  function insightCard(m, ins) {
    var o = ins.owner && m.people[ins.owner] ? m.people[ins.owner] : null;
    return "<article class='card insight " + ins.kind + "'><span class='pill " + (ins.kind === "risk" ? "next" : "ok") + "'>" + (ins.kind === "risk" ? "Inferred risk" : "Confirmed fact") + "</span><h3>" + esc(ins.title) + "</h3>" +
      "<div class='igrid'><div><small>What happened</small>" + esc(ins.what) + "</div><div><small>Evidence</small>" + esc(ins.evidence) + "</div><div><small>Affected</small>" + esc(ins.affected) + "</div>" +
      "<div><small>Why it matters</small>" + esc(ins.why) + "</div><div><small>Next step</small>" + esc(ins.next) + "</div>" +
      "<div><small>Responsible</small>" + (o ? "<span class='resp'>" + avatar(o, 34) + "<span><b>" + esc(o.name) + "</b><br><small>" + esc(roleLabel(o)) + "</small></span></span>" : "Nobody yet") + "</div></div>" +
      (ins.taskId ? "<div class='actions'><button class='btn sm' data-act='open-item' data-id='" + esc(ins.taskId) + "'>Open " + esc(ins.taskId) + "</button></div>" : "") + "</article>";
  }
  function briefPage(m) {
    var P = RULES.points;
    var rows = Object.keys(P).map(function (k) { return "<tr><td>+" + P[k].pts + (P[k].max ? " (max " + P[k].max + ")" : "") + "</td><td>" + esc(P[k].label) + "</td></tr>"; }).join("");
    var all = insights(m, DEMO), is = filter.ishow || "all";
    var shown = all.filter(function (x) { return is === "all" || x.kind === is; });
    var opt = function (val, label) { return "<option value='" + val + "'" + (is === val ? " selected" : "") + ">" + label + "</option>"; };
    return pageHero("AI brief", all.length + " insights from " + (m.counts.open + m.counts.done) + " recorded tasks. Confirmed facts come straight from the records. Inferred risks are forecasts and are labelled as such.", "brief") +
      "<section class='card brief-card' style='margin-top:16px'>" + briefHtml(m) + "</section>" +
      "<div class='sect-head'><h2>Insights</h2><label class='field inline'>Show<select data-change='ishow'>" + opt("all", "All insights (" + all.length + ")") + opt("risk", "Inferred risks") + opt("fact", "Confirmed facts") + "</select></label></div>" +
      "<div class='insights'>" + (shown.length ? shown.map(function (x) { return insightCard(m, x); }).join("") : "<section class='card'><p class='empty'>No insights of this kind right now.</p></section>") + "</div>" +
      "<section class='grid2'><div class='card'><h2>How the check works</h2><ol>" +
      "<li>Fixed rules rank every task first. The AI never changes the order.</li>" +
      "<li>The AI is shown only the top 10 tasks and asked for three short sentences.</li>" +
      "<li>Code checks every sentence: each task must be in the top 10, and each date must match a due date or the go-live day.</li>" +
      "<li>If any check fails, or the AI is slow or off, the rules write the brief and the card says so.</li></ol>" +
      "<p class='sub'>The brief is saved once a day so the free quota lasts. Refresh asks again.</p></div>" +
      "<div class='card'><h2>How ranking works</h2><p class='sub'>Points are added up. The total decides the group: Now " + RULES.bands[0].min + "+, Next " + RULES.bands[1].min + "+, Later below.</p>" +
      "<table class='table rank-table'><tbody>" + rows + "</tbody></table></div></section>";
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

  /* ---------- Activity ---------- */
  function activity() {
    var rows = state.log.length ? state.log.map(function (l) { return "<li><small>" + esc(l.at) + "</small> " + esc(l.text) + "</li>"; }).join("") : "<li class='empty'>No changes yet. Changes you make show up here.</li>";
    return "<section class='card'><h2>Activity</h2><p class='sub'>Every change you made. Nothing is sent to anyone.</p>" +
      "<div class='actions'><button class='btn' data-act='reset'>Reset demo</button></div><ul class='log'>" + rows + "</ul></section>";
  }

  /* ---------- Reports: delivery figures, answers, stand-up, spreadsheet ---------- */
  function reports(m) {
    var me2 = me(m), d = delivery(m, DEMO);
    var kp = d.kpis.map(function (k, i) { return "<div class='stat kpi k" + i + "'><span>" + esc(k.label) + "</span><b>" + esc(k.value) + "</b><small>" + esc(k.sub) + "</small></div>"; }).join("");
    var dots = d.tracks.map(function (t) { return "<i class='dot " + (t.status === "risk" ? "now" : "ok") + "' title='" + esc(t.name) + "'></i>"; }).join("");
    var maxw = Math.max.apply(null, d.handoffWaits.map(function (w) { return w.days; }).concat([1]));
    var bars = d.handoffWaits.map(function (w) { return "<div class='hb'><span>" + esc(w.title.length > 22 ? w.title.slice(0, 21) + "…" : w.title) + "</span><span class='hbar'><i style='width:" + Math.max(8, Math.round(w.days / maxw * 100)) + "%'></i></span><b>" + w.days + "d</b></div>"; }).join("");
    var owner = function (id) { var p = id && m.people[id]; return p ? "<span class='resp'>" + avatar(p, 34) + "<span><b>" + esc(p.name) + "</b><br><small>" + esc(roleLabel(p)) + "</small></span></span>" : "<span class='sub'>Nobody yet</span>"; };
    var risk = d.tracks.filter(function (t) { return t.status === "risk"; })[0];
    var rcv = d.longest ? receiverOf(m, d.longest.handoff.to) : null;
    var onTrack = d.tracks.filter(function (t) { return t.status !== "risk"; }).length;
    var rowsQ = [
      ["Are launches landing on time?", onTrack + " of " + d.tracks.length + " launch tracks are on track." + (risk ? " " + risk.name + " is at risk." : ""), dots, owner(risk ? risk.owner : (d.tracks[0] || {}).owner)],
      ["Which handover has waited longest?", d.longest ? d.longest.title + " has waited " + Math.max(0, dayDiff(m.today, d.longest.handoff.since)) + " days" + (rcv ? " with " + rcv.name.split(" ")[0] : "") + ". " + Math.max(0, m.handoffs.length - 1) + " other " + (m.handoffs.length - 1 === 1 ? "handover is" : "handovers are") + " still open." : "No handover is waiting.", bars || "<span class='sub'>None</span>", owner(rcv ? rcv.id : null)],
      ["What is holding up the most work?", d.knot && d.knot.below.length ? d.knot.title + " holds up " + d.knot.below.length + " tasks downstream." : "Nothing is holding up other work.", d.knot ? "<span class='chaindots'><i class='dot now'></i><i class='dot'></i><i class='dot'></i><i class='dot'></i><i class='dot ok'></i></span><small class='sub'>blocker first, launch last</small>" : "", owner(d.knot ? d.knot.owner : null)],
      ["Who carries the most open work?", d.busiest && m.people[d.busiest.id] ? m.people[d.busiest.id].name + " has " + d.busiest.n + " open " + (d.busiest.n === 1 ? "task" : "tasks") + "." : "Nobody has open work.", d.busiest ? "<span class='hbar'><i style='width:" + Math.min(100, d.busiest.n * 33) + "%'></i></span>" : "", owner(d.busiest ? d.busiest.id : null)]
    ].map(function (r) { return "<tr><td><b>" + esc(r[0]) + "</b></td><td>" + esc(r[1]) + "</td><td>" + r[2] + "</td><td>" + r[3] + "</td></tr>"; }).join("");
    var yesterday = m.done.slice(0, 3).map(function (t) { return "- " + t.title; }).join("\n") || "- Nothing finished yet";
    var today2 = m.items.slice(0, 3).map(function (i) { return "- " + i.title + " (" + who(m, i.owner) + ")"; }).join("\n") || "- Nothing planned";
    var blockers = m.items.filter(function (i) { return i.blocker; }).map(function (i) { return "- " + i.title + " waits on " + i.blocker; }).join("\n") || "- None";
    var text = "Stand-up for " + (me2 ? me2.name : "Varun Jindal") + " · " + nice(m.today) + "\n\nDone:\n" + yesterday + "\n\nNext:\n" + today2 + "\n\nBlocked:\n" + blockers;
    return pageHero("Reports", "Delivery performance calculated from the records in this workspace.", "reports") +
      "<section class='counts kpis'>" + kp + "</section>" +
      "<section class='card'><h2>How is delivery going this week?</h2><table class='table qtable'><thead><tr><th>Question</th><th>What the records say</th><th>At a glance</th><th>Owner</th></tr></thead><tbody>" + rowsQ + "</tbody></table></section>" +
      "<section class='card'><h2>Stand-up update</h2><p class='sub'>Ready to paste into chat. Built from the ranking, so it matches the screen.</p>" +
      "<textarea id='standup' rows='12' readonly>" + esc(text) + "</textarea>" +
      "<div class='actions'><button class='btn primary' data-act='copy-standup'>Copy update</button><button class='btn' data-act='export-csv'>Download all tasks (CSV)</button></div></section>";
  }

  /* ---------- Dashboard: the first Work Radar's side panel (level, menu, sources, launch) plus the full picture ---------- */
  var SRC_COLOR = { Docs: "#4285F4", Slack: "#E01E5A", Jira: "#2563EB", GitHub: "#0F1B33", Email: "#DC2F45", Gmail: "#DC2F45", Figma: "#A259FF", "Google Sheets": "#12925A", Drive: "#F59E0B", Calendar: "#0E8FB8" };
  var SRC_NOTE = { Slack: "Threads where a blocker is first mentioned", Jira: "Tickets, due dates and who is assigned", GitHub: "Pull requests waiting for a review", Email: "Approvals and replies from clients and teams" };
  function srcIcon(name, size) {
    var c = SRC_COLOR[name] || "#5B6B85";
    return "<span class='srcicon' style='background:" + c + ";width:" + (size || 30) + "px;height:" + (size || 30) + "px' aria-hidden='true'>" + esc(name.charAt(0)) + "</span>";
  }
  function dashboard(m) {
    var u = me(m), xp = xpInfo(state.logN || 0), src = sourcesSummary(m), need = needsYou(m, state.viewer), d = delivery(m, DEMO);
    var unread = Math.max(0, (state.logN || 0) - (state.seen || 0));
    var total = m.counts.open + m.counts.done + m.snoozed.length, donePct = total ? Math.round((m.counts.done / total) * 100) : 0;
    var navs = [["today", "Today", ""], ["feed", "Priority feed", m.counts.open], ["needs", "Needs you", need.length], ["search", "Search", ""], ["team", "Team", ""], ["done", "Done & snoozed", m.counts.done + m.snoozed.length], ["activity", "Activity", unread || ""], ["brief", "How ranking works", ""]];
    var navHtml = navs.map(function (n) {
      return "<button data-view='" + n[0] + "'><span class='ico' aria-hidden='true'>" + ICON[n[0]] + "</span>" + esc(n[1]) + (n[2] !== "" ? " <span class='count n'>" + n[2] + "</span>" : "") + "</button>";
    }).join("");
    var srcSide = src.main.map(function (s) {
      var on = state.sources[s.key] !== false;
      return "<li><span class='sdot' style='background:" + SRC_COLOR[s.name] + "'></span>" + esc(s.name) + "<b>" + s.open + "</b>" + (on ? "" : "<small class='off'>off</small>") + "</li>";
    }).join("");
    var launch = "<div class='lside'><b>" + esc(DEMO.project.name) + "</b><span>Goes live " + nice(DEMO.project.goes_live) + "</span><div class='bar'><i style='width:" + donePct + "%'></i></div><span>" + m.counts.done + " of " + total + " tasks done</span>" +
      "<span>" + m.counts.blocked + " blocked · health " + m.health + "/100</span></div>";
    var left = "<aside class='card dside' aria-label='Dashboard menu'><div class='dprofile'>" + avatar(u, 46) + "<div><b>" + esc(u.name) + "</b><small>" + esc(roleLabel(u)) + "</small></div></div>" +
      "<div class='level'><div class='lvl'><b>" + esc(xp.title) + "</b><span>Level " + xp.level + " · " + xp.xp + " XP</span></div><div class='bar' aria-label='" + xp.into + " of 100 XP to the next level'><i style='width:" + xp.into + "%'></i></div><small>" + xp.toNext + " XP to level " + (xp.level + 1) + ". Every change you make earns 10 XP.</small></div>" +
      "<nav class='dnav' aria-label='Sections'>" + navHtml + "</nav><h3 class='dh'>Sources</h3><ul class='dsrc'>" + srcSide + "</ul>" + launch +
      "<div class='appcard'><b>Work Radar on your phone</b><small>Full screen, Skillnavora icon, works offline.</small><button class='btn sm primary' data-act='install'>" + (isInstalled() ? "Installed" : "Install the phone app") + "</button></div></aside>";
    var mainSrc = src.main.map(function (s) {
      var on = state.sources[s.key] !== false;
      return "<article class='card srccard'><div class='sh'>" + srcIcon(s.name, 36) + "<div><b>" + esc(s.name) + "</b><small>" + esc(SRC_NOTE[s.name]) + "</small></div><span class='pill " + (on ? "ok" : "next") + "'>" + (on ? "Connected" : "Off") + "</span></div>" +
        "<div class='snum'><div><b>" + s.open + "</b><small>open</small></div><div><b class='r'>" + s.now + "</b><small>need action now</small></div><div><b>" + s.done + "</b><small>done</small></div></div>" +
        (s.top ? "<button class='trow " + s.top.band + "' data-act='open-item' data-id='" + esc(s.top.id) + "'>" + pav(m, s.top.owner, 30) + "<span class='t'><b>" + esc(s.top.title) + "</b><small>top item · score " + s.top.score + "</small></span></button>" : "<p class='sub'>Nothing open from " + esc(s.name) + ".</p>") +
        "<button class='btn sm' data-act='source' data-id='" + esc(s.key) + "'>" + (on ? "Disconnect (demo)" : "Reconnect (demo)") + "</button></article>";
    }).join("");
    var moreSrc = src.more.map(function (s) {
      var on = state.sources[s.key] !== false;
      return "<span class='chipsrc'>" + srcIcon(s.name, 22) + esc(s.name) + " <b>" + s.open + "</b>" + (on ? "" : " <small>off</small>") + "</span>";
    }).join("");
    var needRows = need.slice(0, 4).map(function (i) { return rowHtml(i, m); }).join("") || "<p class='empty'>Nothing needs you right now.</p>";
    var kp = d.kpis.map(function (k, i) { return "<div class='stat kpi k" + i + "'><span>" + esc(k.label) + "</span><b>" + esc(k.value) + "</b><small>" + esc(k.sub) + "</small></div>"; }).join("");
    var trs = d.tracks.map(function (t) {
      var pct = t.total ? Math.round((t.done / t.total) * 100) : 0;
      return "<div class='trk'><div><b>" + esc(t.name) + "</b><small>" + (t.daysLeft >= 0 ? "live in " + t.daysLeft + (t.daysLeft === 1 ? " day" : " days") : "live") + " · " + t.done + " of " + t.total + " done</small></div><span class='pill " + (t.status === "risk" ? "now" : "ok") + "'>" + (t.status === "risk" ? "At risk" : t.status === "done" ? "All done" : "On track") + "</span><div class='bar'><i style='width:" + pct + "%'></i></div></div>";
    }).join("");
    var acts = state.log.slice(0, 5).map(function (l) { return "<li>" + esc(l.text) + "<small>" + esc(l.at) + "</small></li>"; }).join("") || "<li class='empty'>No changes yet.</li>";
    var right = "<div class='dmain'><section class='card'><div class='ph'><div><span class='eyebrow'>Dashboard</span><h1 class='page-title'>" + esc(DEMO.project.name) + "</h1><p class='sub'>Everything in one place: where the work comes from, what needs you, and how each launch track is doing.</p></div>" +
      "<div class='gauge' style='--p:" + m.health + "' role='img' aria-label='Launch health " + m.health + " out of 100'><b>" + m.health + "</b></div></div>" +
      "<div class='actions'><button class='btn primary' data-view='feed'>Open priority feed</button><button class='btn' data-act='new-task'>New task</button></div></section>" +
      "<section class='counts kpis' style='margin:16px 0'>" + kp + "</section>" +
      "<div class='sect-head'><h2>Where the work comes from</h2><span class='sub'>Slack, Jira, GitHub and Email feed the ranking (demo data)</span></div><div class='srcgrid'>" + mainSrc + "</div>" +
      "<div class='alsoconn card'><b>Also connected</b>" + moreSrc + "</div>" +
      "<section class='grid2'><div class='card'><div class='ph'><h2>Needs you</h2><button class='link-btn' data-view='needs'>See all " + need.length + "</button></div><p class='sub'>Your own work, handoffs to your team, and unowned work.</p>" + needRows + "</div>" +
      "<div><div class='card'><h2>Launch tracks</h2>" + trs + "</div><div class='card' style='margin-top:16px'><div class='ph'><h2>Activity</h2><button class='link-btn' data-view='activity'>See all</button></div><ul class='log'>" + acts + "</ul></div></div></section></div>";
    return "<div class='dash'>" + left + right + "</div>";
  }

  /* ---------- Needs you ---------- */
  function needsPage(m) {
    var need = needsYou(m, state.viewer), trk = {};
    tracks(m, DEMO).forEach(function (t) { trk[t.id] = t; });
    return pageHero("Needs you", "Your own work, handoffs sent to your team, and unowned work you can hand out. Highest score first.", "gauge") +
      (need.length ? "<div class='fcards'>" + need.map(function (i) { return cardHtml(m, i, trk); }).join("") + "</div>" : "<section class='card' style='margin-top:16px'><p class='empty'>Nothing needs you right now. Enjoy the quiet.</p></section>");
  }

  /* ---------- Done & snoozed ---------- */
  function donePage(m) {
    var done = m.done.map(function (t) {
      return "<li><span class='lrow'>" + pav(m, t.owner, 34) + "<span><b>" + esc(t.title) + "</b><br><small>" + esc(t.id) + " · " + esc(t.team) + " · " + esc(who(m, t.owner)) + "</small></span></span><button class='btn sm' data-act='reopen' data-id='" + esc(t.id) + "'>Reopen</button></li>";
    }).join("");
    var snz = m.snoozed.map(function (id) {
      var t = m.byId[id];
      return "<li><span class='lrow'>" + pav(m, t.owner, 34) + "<span><b>" + esc(t.title) + "</b><br><small>" + esc(id) + " · " + esc(t.team) + " · due " + nice(t.due) + "</small></span></span><button class='btn sm' data-act='unsnooze' data-id='" + esc(id) + "'>Bring back</button></li>";
    }).join("");
    return pageHero("Done & snoozed", "Finished work and work you set aside. Reopen or bring anything back.", "reports") +
      "<section class='grid2'><div class='card'><h2>Done (" + m.done.length + ")</h2><ul class='todos big'>" + (done || "<li class='empty'>Nothing finished yet.</li>") + "</ul></div>" +
      "<div class='card'><h2>Snoozed (" + m.snoozed.length + ")</h2><ul class='todos big'>" + (snz || "<li class='empty'>Nothing is snoozed.</li>") + "</ul></div></section>";
  }

  /* ---------- Views ---------- */
  /* ---------- Sign in ---------- */
  function thumb(kind) {
    /* Small illustrations drawn in code (no stock photos). */
    var bg = "<rect width='160' height='100' rx='14' fill='#F4F8FF'/>";
    if (kind === "handoff") return "<svg viewBox='0 0 160 100' class='thumb' role='img' aria-label='Handoff between two teams'>" + bg +
      "<circle cx='42' cy='50' r='18' fill='#2563EB'/><circle cx='118' cy='50' r='18' fill='#FFFFFF' stroke='#2563EB' stroke-width='3'/>" +
      "<path d='M62 50 H96' stroke='#DC2F45' stroke-width='3' stroke-dasharray='3 6' stroke-linecap='round'/><path d='M92 44 L100 50 L92 56' fill='none' stroke='#DC2F45' stroke-width='3' stroke-linecap='round'/></svg>";
    if (kind === "chain") return "<svg viewBox='0 0 160 100' class='thumb' role='img' aria-label='A chain of tasks waiting on each other'>" + bg +
      "<rect x='18' y='38' width='34' height='24' rx='7' fill='#DC2F45'/><rect x='63' y='38' width='34' height='24' rx='7' fill='#C26A00'/><rect x='108' y='38' width='34' height='24' rx='7' fill='#0E8FB8'/>" +
      "<path d='M52 50 H63 M97 50 H108' stroke='#5B6B85' stroke-width='3'/></svg>";
    if (kind === "team") return "<svg viewBox='0 0 160 100' class='thumb' role='img' aria-label='A team of people'>" + bg +
      "<circle cx='52' cy='46' r='16' fill='#2563EB'/><circle cx='80' cy='40' r='16' fill='#0E8FB8'/><circle cx='108' cy='46' r='16' fill='#C26A00'/>" +
      "<path d='M30 84 C36 62 68 62 74 84 Z M62 84 C68 60 94 60 100 84 Z M90 84 C96 62 124 62 130 84 Z' fill='#DCE6F8'/></svg>";
    if (kind === "brief") return "<svg viewBox='0 0 160 100' class='thumb' role='img' aria-label='Three checked sentences'>" + bg +
      "<rect x='26' y='24' width='108' height='14' rx='7' fill='#2563EB'/><rect x='26' y='46' width='88' height='14' rx='7' fill='#5B9BFF'/><rect x='26' y='68' width='98' height='14' rx='7' fill='#B9D1FF'/>" +
      "<path d='M124 52 l5 5 9 -11' fill='none' stroke='#12925A' stroke-width='4' stroke-linecap='round' stroke-linejoin='round'/></svg>";
    if (kind === "reports") return "<svg viewBox='0 0 160 100' class='thumb' role='img' aria-label='Bars of progress'>" + bg +
      "<rect x='34' y='56' width='20' height='30' rx='5' fill='#B9D1FF'/><rect x='62' y='38' width='20' height='48' rx='5' fill='#5B9BFF'/><rect x='90' y='24' width='20' height='62' rx='5' fill='#2563EB'/><rect x='118' y='44' width='14' height='42' rx='5' fill='#0E8FB8'/></svg>";
    return "<svg viewBox='0 0 160 100' class='thumb' role='img' aria-label='Team health gauge'>" + bg +
      "<path d='M40 72 A40 40 0 0 1 120 72' fill='none' stroke='#DCE6F8' stroke-width='12' stroke-linecap='round'/>" +
      "<path d='M40 72 A40 40 0 0 1 104 40' fill='none' stroke='#2563EB' stroke-width='12' stroke-linecap='round'/><circle cx='80' cy='72' r='6' fill='#0F1B33'/></svg>";
  }
  var LOGO = "";
  function login(m) {
    var mode = ui.auth || "signin";
    var teams = Object.keys(m.teams);
    var v = m.people.varun;
    var chips = v ? "<button type='button' class='chip person-chip' data-act='signin' data-id='varun'>" + avatar(v, 26) + esc(v.name) + "</button>" : "";
    var form = mode === "signin" ?
      "<h1>Sign in to Work Radar</h1><p class='sub'>Welcome back. Pick up where your team left off.</p>" +
      "<button type='button' class='btn wide' data-act='google'>Continue with Google Workspace <small>(demo)</small></button>" +
      "<div class='or'><span>or use your work email</span></div>" +
      "<form id='signin' novalidate><label class='field'>Work email<input name='email' type='email' autocomplete='email' required placeholder='varun@skillnavora.in' value='" + esc(ui.email || "") + "'></label>" +
      "<p class='err' id='signin-err' role='alert'></p>" +
      "<button class='btn primary wide' type='submit'>Continue</button></form>" +
      "<p class='swap'>New to Work Radar? <button type='button' class='link-btn' data-act='auth' data-id='signup'>Create an account</button></p>" +
      "<div class='quick'><span>Or try the demo profile:</span><div class='chips'>" + chips + "</div></div>"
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
      heroLeft() +
      "<div class='login-right'><div class='login-card'><span class='eyebrow'>Skillnavora</span>" + form +
      "<p class='fine'>Prototype sign-in: no password is asked for or stored, and nothing leaves this browser.</p>" +
      "<p class='fine'><button type='button' class='link-btn' data-act='install'>Get the phone app</button></p></div></div></section>" + landingSections();
  }

  /* ---------- v4: landing hero, problem and showcase; Today's day plan and asks; setup, integrations, settings ---------- */
  function heroRadar() {
    var C = 180, R = 140;
    var src = [["Slack", "#E01E5A", "S", -60], ["Jira", "#2563EB", "J", 10], ["Docs", "#4285F4", "D", 60], ["GitHub", "#0F1B33", "G", 110], ["Gmail", "#DC2F45", "M", 190], ["Calendar", "#4285F4", "31", 240]];
    var dots = src.map(function (s) {
      var a = s[3] * Math.PI / 180, x = C + R * Math.cos(a), y = C + R * Math.sin(a);
      return "<g><circle cx='" + x.toFixed(1) + "' cy='" + y.toFixed(1) + "' r='24' fill='#FFFFFF' stroke='#E4E7EC'/><text x='" + x.toFixed(1) + "' y='" + (y + 5.5).toFixed(1) + "' text-anchor='middle' font-size='15' font-weight='800' fill='" + s[1] + "'>" + s[2] + "</text></g>";
    }).join("");
    var a0 = -120 * Math.PI / 180, a1 = -60 * Math.PI / 180;
    var sweep = "M180 180 L" + (C + 170 * Math.cos(a0)).toFixed(1) + " " + (C + 170 * Math.sin(a0)).toFixed(1) + " A170 170 0 0 1 " + (C + 170 * Math.cos(a1)).toFixed(1) + " " + (C + 170 * Math.sin(a1)).toFixed(1) + " Z";
    var lx = C + 150 * Math.cos(a1), ly = C + 150 * Math.sin(a1);
    return "<svg viewBox='0 0 360 360' class='hero-radar' role='img' aria-label='Radar with Slack, Jira, Docs, GitHub, Gmail and Calendar around it'><defs><linearGradient id='swp' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#6D5BD0' stop-opacity='.28'/><stop offset='1' stop-color='#6D5BD0' stop-opacity='0'/></linearGradient></defs>" +
      "<circle cx='180' cy='180' r='170' fill='none' stroke='#DDE1E8'/><circle cx='180' cy='180' r='110' fill='none' stroke='#DDE1E8'/><circle cx='180' cy='180' r='60' fill='none' stroke='#DDE1E8'/>" +
      "<path d='" + sweep + "' fill='url(#swp)'/><line x1='180' y1='180' x2='" + lx.toFixed(1) + "' y2='" + ly.toFixed(1) + "' stroke='#5B4BD5' stroke-width='2'/><circle cx='180' cy='180' r='5' fill='#0F1B33'/>" + dots +
      "<g><rect x='46' y='94' width='170' height='28' rx='14' fill='#0F1B33'/><text x='131' y='113' text-anchor='middle' font-size='12' font-weight='700' fill='#FFFFFF'>Comment assigned to you</text></g></svg>";
  }
  function targetMark(size) {
    return "<svg width='" + size + "' height='" + size + "' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.8' aria-hidden='true'><circle cx='12' cy='12' r='9'/><circle cx='12' cy='12' r='5'/><circle cx='12' cy='12' r='1.6' fill='currentColor'/><path d='M12 12 L18.5 5.5' stroke-linecap='round'/></svg>";
  }
  function heroLeft() {
    return "<div class='login-left v4'><div class='lbrand'>" + targetMark(22) + "<b>Work Radar</b></div>" +
      "<h2>What needs you today, in one place.</h2><p>An AI-powered priority view for managers. It reads the tools your team already uses, and tells you what to do first.</p>" +
      heroRadar() + "</div>";
  }
  function qCard(q, sub) { return "<div class='qcard'><b>" + q + "</b><small>" + sub + "</small></div>"; }
  function landingSections() {
    var tools = ["Slack", "Jira", "GitHub", "Gmail", "Calendar", "Docs"].map(function (t) {
      return "<div class='toolcard'>" + srcIcon(t, 34) + "<b>" + esc(t) + "</b></div>";
    }).join("");
    var feats = ["AI-written brief", "Priority feed with reasons", "Item detail", "Search", "Assign, Done, Snooze with Undo", "Empty and error states"].map(function (f) { return "<span class='chipf'>" + esc(f) + "</span>"; }).join("");
    return "<section class='landing'>" +
      "<div class='lblock'><span class='eyebrow'>01 The problem</span><h2>Six tools, checked many times a day, to answer four questions.</h2>" +
      "<div class='toolrow'>" + tools + "</div><div class='tofind'><span>to find out</span></div>" +
      "<div class='qgrid'>" + qCard("What needs me?", "Asks only I can move") + qCard("What happened?", "Since I last looked") + qCard("Who is blocked?", "And on what") + qCard("What is at risk today?", "Alerts, the release") + "</div>" +
      "<div class='who2'><div class='whocard'><span class='av ghostav' style='width:40px;height:40px'>MR</span><div><b>Primary: engineering manager</b><small>8 to 12 reports, 4 to 6 meetings a day</small></div></div>" +
      "<div class='whocard'><span class='av ghostav' style='width:40px;height:40px'>TF</span><div><b>Secondary: technical founder or CTO</b><small>Company of 15 to 50 people, checks everything</small></div></div></div></div>" +
      "<div class='lblock live'><span class='eyebrow'>05 Live</span><h2>See it live.</h2><div class='chipset'>" + feats + "</div>" +
      "<div class='actions center'><button class='btn primary' data-act='go-signin'>Open Work Radar →</button></div></div></section>";
  }

  /* Today: the four counts (need you, waiting on you, blocked, at risk) */
  function todayStats(m, c) {
    var waitingOnYou = m.items.filter(function (i) { return i.blocker && m.byId[i.blocker] && m.byId[i.blocker].owner === state.viewer; }).length;
    var atRisk = tracks(m, DEMO).filter(function (t) { return t.status === "risk"; }).length;
    return "<section class='counts'>" +
      "<div class='stat'><b>" + c.now + "</b><span>Need you</span></div>" +
      "<div class='stat'><b>" + waitingOnYou + "</b><span>Waiting on you</span></div>" +
      "<div class='stat'><b>" + c.blocked + "</b><span>Blocked</span></div>" +
      "<div class='stat'><b>" + atRisk + "</b><span>At risk</span></div></section>";
  }
  function askTag(i) {
    if (!i.owner) return ["Assign", "now"];
    if (i.handoff) return ["Review", "next"];
    if (i.blocker) return ["Unblock", "now"];
    if (i.overdue) return ["Decide", "now"];
    return ["Update", "later"];
  }
  function asksHtml(m) {
    var list = visible(m, m.items).slice(0, 5);
    return "<section class='card asks'><div class='ph'><h2>Your top asks</h2><span class='sub'>Top " + list.length + " of " + visible(m, m.items).length + "</span></div>" +
      (list.length ? list.map(function (i) {
        var t = askTag(i), age = i.overdue ? "Overdue" : i.dueToday ? "Due today" : "Due " + nice(i.due);
        return "<button class='askrow' data-act='select' data-id='" + esc(i.id) + "'><span class='pill " + t[1] + "'>" + t[0] + "</span><span class='t'><b>" + esc(i.title) + "</b><small>" + esc(i.id) + " · " + esc(who(m, i.owner)) + (i.blocker ? " · waiting on " + esc(i.blocker) : "") + "</small></span><span class='age'>" + esc(age) + "</span></button>";
      }).join("") : "<p class='empty'>Nothing needs you right now.</p>") + "</section>";
  }
  function dayCard(m) {
    var meetings = DEMO.meetings.map(function (mt) {
      var raise = mt.raise && m.byId[mt.raise] ? "<button class='link-btn' data-act='open-item' data-id='" + esc(mt.raise) + "'>Raise " + esc(mt.raise) + "</button>" : "";
      return "<li class='dayrow " + esc(mt.state) + "'><span class='dtime'>" + esc(mt.time) + "</span><span class='dtxt'><b>" + esc(mt.title) + "</b>" + (mt.state === "next" ? " <span class='pill next'>Up next</span>" : "") + "<small>" + esc(mt.who) + "</small>" + (raise ? "<small>" + raise + "</small>" : "") + "</span></li>";
    }).join("");
    var unread = Math.max(0, (state.logN || 0) - (state.seen || 0));
    return "<section class='card dayc'><div class='ph'><h2>Your day</h2><span class='sub'>Google Calendar</span></div>" +
      "<p class='sub'>Since you last looked: " + unread + (unread === 1 ? " update" : " updates") + ".</p>" +
      "<ul class='dayl'>" + meetings + "</ul>" +
      "<div class='freeblk'><b>Free for 45 min</b><small>Fits: unblock " + esc(DEMO.tasks[9] ? "T10" : "") + ", decide T1, reply to Acme.</small></div>" +
      "<div class='safe'><b>Safe to focus</b><small>Nothing else needs you today. Anything unfinished moves to your next free slot.</small></div></section>";
  }
  function ratingHtml() {
    var r = state.briefRating || "";
    return "<div class='rate'><span>Was this brief useful?</span><button class='btn sm' data-act='brief-rate' data-id='up' aria-pressed='" + (r === "up") + "'>Useful</button><button class='btn sm' data-act='brief-rate' data-id='down' aria-pressed='" + (r === "down") + "'>Not useful</button></div>";
  }

  /* Setup, integrations and settings */
  var CONNECTORS = [["Slack", "Blockers and asks in chat", "Slack"], ["Jira", "Tickets, status, who owns what", "Jira"], ["GitHub", "Reviews and stuck pull requests", "GitHub"], ["Gmail", "Customer and leadership requests", "Gmail"], ["Google Calendar", "Meetings, free time, out of office", "Calendar"], ["Google Docs", "Comments assigned to you", "Docs"]];
  function connectorRows() {
    return CONNECTORS.map(function (c) {
      var on = state.sources[c[2]] !== false;
      return "<li class='srow'>" + srcIcon(c[2], 32) + "<span class='t'><b>" + esc(c[0]) + "</b><small>" + esc(c[1]) + "</small></span>" +
        (on ? "<span class='pill ok'>✓ Connected</span>" : "") +
        "<button class='btn sm " + (on ? "" : "primary") + "' data-act='src-toggle' data-id='" + esc(c[2]) + "'>" + (on ? "Disconnect" : "Connect") + "</button></li>";
    }).join("");
  }
  function reportList(m) {
    var others = Object.keys(m.people).filter(function (k) { return k !== state.viewer; });
    var mine = state.reports || others;
    return others.map(function (k) {
      var p = m.people[k];
      return "<label class='pchk'><input type='checkbox' data-change='report' data-id='" + esc(k) + "'" + (mine.indexOf(k) >= 0 ? " checked" : "") + "> " + avatar(p, 34) + "<span><b>" + esc(p.name) + "</b><small>" + esc(p.title || roleLabel(p)) + "</small></span></label>";
    }).join("");
  }
  function setupPage(m) {
    var step = state.setupStep || 1;
    var others = Object.keys(m.people).length - 1;
    var body = step === 1 ?
      "<p class='sub'>Read-only. Work Radar never posts or changes anything without your approval.</p><ul class='srows'>" + connectorRows() + "</ul>" +
        "<div class='actions'><button class='btn primary' data-act='setup-next'>Continue</button><button class='btn' data-act='setup-skip'>Skip setup for now</button></div>" :
      "<p class='sub'>From your company directory. Skills come from the tools you connected: Jira components, code owners or team profiles.</p><div class='pgrid'>" + reportList(m) + "</div>" +
        "<div class='actions'><button class='btn primary' data-act='setup-done'>Confirm my team</button><button class='btn' data-act='setup-back'>Back</button></div>";
    return pageHero("Set up Work Radar", "Two quick steps: connect the tools your team works in, then confirm who reports to you.", "team") +
      "<section class='card setup'><span class='eyebrow'>Step " + step + " of 2</span><h2>" + (step === 1 ? "Connect the tools your team works in" : "We found " + others + " people who report to you") + "</h2>" + body + "</section>";
  }
  function integrationsPage(m) {
    return pageHero("Integrations", "Where Work Radar reads from. Read-only, and you can disconnect any source at any time.", "reports") +
      "<section class='card setup'><ul class='srows'>" + connectorRows() + "</ul></section>";
  }
  function settingsPage(m) {
    var u = me(m);
    return pageHero("Settings", "Your profile, appearance and demo data.", "gauge") +
      "<section class='grid2'><div class='card'><h2>Profile</h2><div class='person-line'>" + avatar(u, 56) + "<span><b>" + esc(u.name) + "</b><small>" + esc(roleLabel(u)) + " · " + esc(u.team) + "</small></span></div>" +
        "<p class='sub'>" + esc(emailOf(u)) + "</p><div class='actions'><button class='btn' data-act='view' data-id='setup'>Set up my team</button><button class='btn' data-act='view' data-id='integrations'>Integrations</button></div></div>" +
      "<div class='card'><h2>Appearance and demo</h2><p class='sub'>Light or dark, and the demo data.</p><div class='actions'><button class='btn' data-act='theme'>Light / dark</button><button class='btn' data-act='reset'>Reset demo</button><button class='btn' data-act='signout'>Sign out</button></div></div></section>";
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
    phone: svgI("<rect x='7' y='2.5' width='10' height='19' rx='2.5'/><path d='M11 18.5h2'/>"),
    dashboard: svgI("<rect x='3.5' y='3.5' width='7' height='7' rx='2'/><rect x='13.5' y='3.5' width='7' height='7' rx='2'/><rect x='3.5' y='13.5' width='7' height='7' rx='2'/><rect x='13.5' y='13.5' width='7' height='7' rx='2'/>"),
    needs: svgI("<path d='M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15zM10 21h4'/>"),
    done: svgI("<circle cx='12' cy='12' r='8.5'/><path d='M8.5 12.3l2.4 2.4 4.6-5'/>"),
    brief: svgI("<path d='M12 3l2.2 5.3L20 9l-4.2 3.8L17 18.5 12 15.6 7 18.5l1.2-5.7L4 9l5.8-.7z'/>"),
    reports: svgI("<path d='M6 19V11M12 19V6M18 19v-5'/>"),
    activity: svgI("<path d='M3 12h4l3-7 4 14 3-7h4'/>"),
    more: svgI("<circle cx='6' cy='12' r='1.5'/><circle cx='12' cy='12' r='1.5'/><circle cx='18' cy='12' r='1.5'/>"),
    moon: svgI("<path d='M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z'/>"),
    sun: svgI("<circle cx='12' cy='12' r='4'/><path d='M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4'/>")
  };

  var VIEWS = [["dashboard", "Dashboard"], ["today", "Today"], ["feed", "Priority feed"], ["needs", "Needs you"], ["handoffs", "Handoffs"], ["team", "Team"], ["brief", "AI brief"], ["reports", "Reports"]];
  var TAB_OF = { chain: "feed", item: "feed" };

  function render() {
    var m = model();
    var label = function (v) { var n = v[0] === "handoffs" && m.counts.handoffs ? " <span class='count'>" + m.counts.handoffs + "</span>" : ""; return esc(v[1]) + n; };
    document.getElementById("nav-list").innerHTML = VIEWS.map(function (v) {
      return "<button data-view='" + v[0] + "'>" + label(v) + "</button>";
    }).join("");
    var main4 = ["today", "feed", "handoffs", "team"];
    document.getElementById("tabbar").innerHTML = VIEWS.filter(function (v) { return main4.indexOf(v[0]) >= 0; }).map(function (v) {
      return "<button data-view='" + v[0] + "'><span class='ico' aria-hidden='true'>" + ICON[v[0]] + "</span><span>" + label(v) + "</span></button>";
    }).join("") + "<button data-act='more' aria-haspopup='dialog'><span class='ico' aria-hidden='true'>" + ICON.more + "</span><span>More</span></button>";
    var dark = document.documentElement.dataset.theme === "dark";
    var tb = document.getElementById("theme");
    tb.innerHTML = dark ? ICON.sun : ICON.moon;
    tb.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    if (!state.signedIn) {
      document.body.classList.add("out");
      main.dataset.page = "login";
      main.innerHTML = login(m);
      return;
    }
    document.body.classList.remove("out");
    var u = me(m);
    document.getElementById("profile").innerHTML = avatar(u, 38);
    var unread = Math.max(0, (state.logN || 0) - (state.seen || 0));
    document.getElementById("upd-n").textContent = unread ? unread : "";
    var html = {
      today: function () { return today(m); }, feed: function () { return feed(m); }, handoffs: function () { return handoffs(m); },
      chain: function () { return chain(m); }, team: function () { return team(m); }, search: function () { return search(m); },
      brief: function () { return briefPage(m); }, setup: function () { return setupPage(m); }, integrations: function () { return integrationsPage(m); }, settings: function () { return settingsPage(m); }, dashboard: function () { return dashboard(m); }, needs: function () { return needsPage(m); }, done: function () { return donePage(m); }, item: function () { return itemPage(m); }, reports: function () { return reports(m); }, activity: function () { return activity(); }
    }[view]();
    main.dataset.page = view;
    main.innerHTML = html;
    if ((view === "today" || view === "brief") && !ui.briefBusy && (!state.brief || state.brief.day !== DEMO.today)) setTimeout(function () { askBrief(false); }, 0);
    var tab = TAB_OF[view] || view;
    var dashBtn = document.getElementById("dash"); if (dashBtn) dashBtn.classList.toggle("on", view === "dashboard");
    document.querySelectorAll("[data-view]").forEach(function (b) { b.classList.toggle("on", b.dataset.view === tab); b.setAttribute("aria-current", b.dataset.view === tab ? "page" : "false"); });
    if (view === "search") {
      var box = document.getElementById("q");
      box.addEventListener("input", function () { filter.q = box.value; render(); });
      box.focus(); box.setSelectionRange(box.value.length, box.value.length);
    }
  }

  /* ---------- Actions ---------- */
  function setView(v) { view = v; render(); window.scrollTo(0, 0); main.focus({ preventScroll: true }); }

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
      case "view": layer.innerHTML = ""; setView(id); return;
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
      case "reset": layer.innerHTML = ""; doReset(); return;
      case "signin": signIn(id); return;
      case "close-pop": layer.innerHTML = ""; return;
      case "install": installApp(); return;
      case "go-signin": { var f = document.querySelector("#signin input"); if (f) { f.scrollIntoView({ behavior: "smooth", block: "center" }); f.focus(); } return; }
      case "src-toggle": { var key = id; state.sources[key] = !(state.sources[key] !== false); logIt((state.sources[key] ? "Connected " : "Disconnected ") + key + " (demo)"); save(); render(); return; }
      case "setup-next": state.setupStep = 2; save(); render(); return;
      case "setup-back": state.setupStep = 1; save(); render(); return;
      case "setup-done": { var n = state.reports ? state.reports.length : Object.keys(model().people).length - 1; state.setupDone = true; state.setupStep = 1; logIt("Team set up: " + n + " people report to you"); save(); view = "today"; toast("Team set up. " + n + " people report to you."); render(); return; }
      case "setup-skip": state.setupDone = true; state.setupStep = 1; save(); view = "today"; render(); return;
      case "brief-rate": state.briefRating = id; save(); toast(id === "up" ? "Thanks. Useful briefs stay as they are." : "Thanks. Your feedback shapes the next brief."); render(); return;
      case "reopen": mutate(function (s) { s.done = s.done.filter(function (x) { return x !== id; }); s.status = s.status || {}; s.status[id] = "todo"; }, "Reopened " + id); toast("Reopened " + t.title + "."); return;
      case "assign-menu": assignMenu(id); return;
      case "assign-to": { var who2 = act.dataset.who || null; layer.innerHTML = ""; mutate(function (s) { s.owners[id] = who2; }, "Assigned " + id + " to " + (who2 ? m.people[who2].name : "nobody")); toast(who2 ? "Assigned to " + m.people[who2].name + "." : "Owner removed."); return; }
      case "assign-free": { var fp = freeInTeam(m, t.team); if (fp) mutate(function (s) { s.owners[id] = fp; }, "Assigned " + id + " to " + m.people[fp].name); toast(fp ? "Assigned to " + m.people[fp].name + "." : "Nobody free in " + t.team + "."); return; }
      case "mark-read": state.seen = state.logN || 0; save(); layer.innerHTML = ""; render(); return;
      case "google": signIn(DEMO.viewer); return;
      case "auth": ui.auth = id; render(); var f = document.querySelector("#signin input, #signup input"); if (f) f.focus(); return;
      case "more": moreSheet(); return;
      case "brief-refresh": askBrief(true); return;
      case "open-item": selected = id; setView("item"); return;
      case "theme": layer.innerHTML = ""; toggleTheme(); return;
      case "tour": layer.innerHTML = ""; tourStep = 0; tourShow(); return;
      case "signout": layer.innerHTML = ""; doSignOut(); return;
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
    if (c === "report") { var all = Object.keys(model().people).filter(function (k) { return k !== state.viewer; }); var cur = state.reports || all.slice(); state.reports = el.checked ? cur.concat(cur.indexOf(id) < 0 ? [id] : []) : cur.filter(function (x) { return x !== id; }); save(); render(); return; }
    if (c === "pshow") { filter.pshow = el.value; render(); }
    if (c === "pdept") { filter.pdept = el.value; render(); }
    if (c === "ishow") { filter.ishow = el.value; render(); }
    if (c === "fshow") { filter.fshow = el.value; render(); }
    if (c === "fprio") { filter.fprio = el.value; render(); }
    if (c === "ftype") { filter.ftype = el.value; render(); }
    if (c === "status") { var tt = model().byId[id], v2 = el.value;
      mutate(function (s) {
        if (v2 === "blocked") { if (s.flagged.indexOf(id) < 0) s.flagged.push(id); }
        else { s.flagged = s.flagged.filter(function (x) { return x !== id; }); if (tt.blockedBy && s.resolved.indexOf(id) < 0) s.resolved.push(id); s.status = s.status || {}; s.status[id] = v2; }
      }, "Set " + id + " to " + ({ todo: "Not started", doing: "In progress", review: "In review", blocked: "Blocked" })[v2]); return; }
    if (c === "hs") { filter.hs = el.value; render(); }
    if (c === "hf") { filter.hf = el.value; render(); }
    if (c === "ht") { filter.ht = el.value; render(); }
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

  function freshState() {
    return Object.assign(emptyState(), { log: [], logN: 0, seen: 0, signedIn: state.signedIn, viewer: state.viewer || DEMO.viewer, people: state.people || [], todos: DEMO.todos.slice(), sources: defaultSources() });
  }
  function doReset() {
    state = freshState();
    selected = null; chainPick = null; filter = { status: "all", team: "all", owner: "all", q: "", hs: "all", hf: "all", ht: "all" };
    save(); toast("Demo reset."); render();
  }
  function doSignOut() {
    var p = model().people[state.viewer];
    logIt("Signed out" + (p ? " (" + p.name + ")" : ""));
    state.signedIn = false; layer.innerHTML = "";
    save(); render(); toast("Signed out. See you tomorrow.");
  }
  function signIn(id) {
    state.signedIn = true;
    state.viewer = id;
    view = ui.afterSignin || "today"; ui.afterSignin = null; selected = null;
    var p = model().people[id];
    logIt("Signed in as " + (p ? p.name : id));
    save(); render();
    toast("Signed in as " + (p ? p.name : id) + ".");
    if (!localStorage.getItem(KEY + "-tour")) { tourStep = 0; tourShow(); }
  }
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
      ui.auth = "signin"; ui.email = ""; ui.afterSignin = "setup";
      signIn(id);
    }
  });

  /* ---------- Phone app: install to the home screen, works offline ---------- */
  var installEvt = null;
  function isInstalled() { return (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true; }
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); installEvt = e; });
  window.addEventListener("appinstalled", function () { installEvt = null; logIt("Installed the phone app"); save(); toast("Work Radar is on your home screen."); });
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    navigator.serviceWorker.register("sw.js").catch(function () {});
  }
  function installApp() {
    layer.innerHTML = "";
    if (isInstalled()) { toast("You are already using the phone app."); return; }
    if (installEvt) {
      installEvt.prompt();
      installEvt.userChoice.then(function (r) { toast(r.outcome === "accepted" ? "Installing Work Radar…" : "Install cancelled. You can install it any time from the menu."); installEvt = null; });
      return;
    }
    layer.innerHTML = "<div class='modal' role='dialog' aria-modal='true' aria-labelledby='ia'><div class='mbox'><span class='eyebrow'>Phone app</span><h2 id='ia'>Put Work Radar on your home screen</h2>" +
      "<p class='sub'>It opens full screen like any app, with the Skillnavora icon, and keeps working when the connection drops. No app store needed.</p>" +
      "<ol class='steps'><li><b>iPhone (Safari):</b> tap Share, then <b>Add to Home Screen</b>.</li><li><b>Android (Chrome):</b> tap the ⋮ menu, then <b>Install app</b> or <b>Add to Home screen</b>.</li><li><b>Laptop (Chrome or Edge):</b> click the install icon at the right of the address bar.</li></ol>" +
      "<div class='actions'><button class='btn primary' data-act='close-modal'>Got it</button></div></div></div>";
  }

  /* Phone: the rest of the menu in a bottom sheet. */
  function moreSheet() {
    var rest = VIEWS.filter(function (v) { return ["today", "feed", "handoffs", "team"].indexOf(v[0]) < 0; });
    var btn = function (act, id, icon, text) { return "<button data-act='" + act + "'" + (id ? " data-id='" + id + "'" : "") + "><span class='ico' aria-hidden='true'>" + icon + "</span>" + text + "</button>"; };
    layer.innerHTML = "<div class='modal sheet-wrap' data-act='close-modal'><div class='sheet' role='dialog' aria-modal='true' aria-label='More'>" +
      rest.map(function (v) { return "<button data-view='" + v[0] + "'><span class='ico' aria-hidden='true'>" + ICON[v[0]] + "</span>" + esc(v[1]) + "</button>"; }).join("") +
      btn("view", "done", ICON.done, "Done & snoozed") + btn("view", "search", ICON.search, "Search") + btn("view", "chain", ICON.chain, "Dependencies") + btn("view", "activity", ICON.activity, "Updates") +
      btn("install", "", ICON.phone, "Install the phone app") + btn("theme", "", ICON.moon, "Light / dark") + btn("tour", "", ICON.today, "Quick tour") + btn("reset", "", ICON.more, "Reset demo") + btn("signout", "", ICON.handoffs, "Sign out") + "</div></div>";
  }

  /* Assign a task: pick a person from a list with their pictures. */
  function assignMenu(id) {
    var m = model(), t = m.byId[id];
    var ppl = Object.keys(m.people).map(function (k) { return m.people[k]; });
    layer.innerHTML = "<div class='modal' role='dialog' aria-modal='true' aria-label='Assign'><div class='mbox'><h2>Assign “" + esc(t.title) + "”</h2><p class='sub'>Pick who acts on it. Away teammates are shown greyed out.</p><ul class='pick'>" +
      ppl.map(function (p) { return "<li><button class='item' data-act='assign-to' data-id='" + esc(id) + "' data-who='" + esc(p.id) + "'>" + avatar(p, 36) + "<span><b>" + esc(p.name) + "</b><small>" + esc(roleLabel(p)) + " · " + esc(p.team) + (p.away ? " · away" : "") + (p.id === t.owner ? " · current owner" : "") + "</small></span></button></li>"; }).join("") +
      "</ul><div class='actions'><button class='btn' data-act='assign-to' data-id='" + esc(id) + "'>No owner</button><button class='btn' data-act='close-modal'>Cancel</button></div></div></div>";
  }

  /* Header pop-ups: profile menu and updates. */
  function profileMenu() {
    var m = model(), u = me(m);
    layer.innerHTML = "<div class='backdrop' data-act='close-pop'></div><div class='pop' role='menu' aria-label='Profile menu'>" +
      "<div class='head'>" + avatar(u, 48) + "<div><b>" + esc(u.name) + "</b><small>" + esc(roleLabel(u)) + " · " + esc(u.team) + "</small><small>" + esc(emailOf(u)) + "</small></div></div>" +
      "<button class='item' role='menuitem' data-act='theme'>" + ICON.moon + " Light / dark theme</button>" +
      "<button class='item' role='menuitem' data-act='tour'>" + ICON.today + " Quick tour</button>" +
      "<button class='item' role='menuitem' data-view='settings'>" + ICON.more + " Settings</button>" +
      "<button class='item' role='menuitem' data-view='integrations'>" + ICON.chain + " Integrations</button>" +
      "<button class='item' role='menuitem' data-view='setup'>" + ICON.team + " Set up my team</button>" +
      "<button class='item' role='menuitem' data-act='install'>" + ICON.phone + " Install the phone app</button>" +
      "<button class='item' role='menuitem' data-act='reset'>" + ICON.more + " Reset demo</button>" +
      "<button class='item' role='menuitem' data-act='signout'>" + ICON.handoffs + " Sign out</button></div>";
  }
  function updatesPop() {
    var items = state.log.slice(0, 8).map(function (l) { return "<li>" + esc(l.text) + "<small>" + esc(l.at) + "</small></li>"; }).join("") || "<li>No updates yet. Changes you make show up here.</li>";
    layer.innerHTML = "<div class='backdrop' data-act='close-pop'></div><div class='pop' role='dialog' aria-label='Updates'><div class='head'><b>Updates</b></div><ul>" + items + "</ul>" +
      "<button class='item' data-act='view' data-id='activity'>See all activity</button><button class='item' data-act='mark-read'>Mark all as read</button></div>";
    state.seen = state.logN || 0; save();
    var n = document.getElementById("upd-n"); if (n) n.textContent = "";
  }
  document.getElementById("profile").addEventListener("click", profileMenu);
  document.getElementById("dash").addEventListener("click", function () { layer.innerHTML = ""; setView("dashboard"); });
  document.getElementById("upd").addEventListener("click", updatesPop);
  document.getElementById("hq").addEventListener("focus", function () { if (state.signedIn && view !== "search") { setView("search"); } });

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
    if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K") && state.signedIn) { e.preventDefault(); setView("search"); return; }
    var tag = (e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select" || e.ctrlKey || e.metaKey || e.altKey || !state.signedIn) return;
    if (e.key === "/") { e.preventDefault(); setView("search"); }
    else if (e.key === "d" || e.key === "D") { setView("dashboard"); }
    else if (e.key === "n" || e.key === "N" || e.key === "c" || e.key === "C") { e.preventDefault(); newTaskForm(); }
    else if (e.key === "t" || e.key === "T") { toggleTheme(); }
    else if (e.key === "?") { tourStep = 0; tourShow(); }
  });
  render();
  if (state.signedIn && !localStorage.getItem(KEY + "-tour")) { tourStep = 0; tourShow(); }
})();
