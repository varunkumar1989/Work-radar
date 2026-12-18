/* Draws the screens. Each view returns HTML; app.js puts it on the page and handles clicks. */
(function () {
  const E = window.WR_ENGINE, D = window.WR_DATA;
  const V = (window.WR_VIEWS = {});

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const IST = "Asia/Kolkata";
  const day = (t) => new Date(t.length === 10 ? t + "T12:00:00+05:30" : t).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: IST }).replace(",", "");
  const when = (t) => day(typeof t === "number" ? new Date(t).toISOString() : t) + ", " + new Date(t).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: IST });
  const dueText = (it) => {
    if (!it.due) return "No date";
    const n = Math.round((Date.parse(it.due) - Date.parse(D.now.slice(0, 10))) / 86400000);
    return n < 0 ? "Overdue" : n === 0 ? "Today" : n === 1 ? "Tomorrow" : day(it.due);
  };
  V.esc = esc; V.when = when;

  const ICONS = {
    bell: '<path d="M6 17V11a6 6 0 0 1 12 0v6l1.500 1.500h-15zM10 21h4"/>',
    today: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 12l6-6"/>',
    feed: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    team: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20a6 6 0 0 1 12 0M16 4.5a3.5 3.5 0 0 1 0 7M18 20a6 6 0 0 0-3-5"/>',
    done: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 9.5"/>',
    activity: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7M12 17h.01"/>',
    snooze: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M5 3L2 6M19 3l3 3"/>',
    assign: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20a6 6 0 0 1 12 0M19 8v6M16 11h6"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    warn: '<path d="M12 4l9 16H3zM12 10v4M12 17h.01"/>',
    Slack: '<path d="M9 4v16M15 4v16M4 9h16M4 15h16"/>',
    Jira: '<path d="M12 3l9 9-9 9-9-9zM12 9l3 3-3 3-3-3z"/>',
    GitHub: '<circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="8" r="2.5"/><path d="M6 8.5v7M18 10.500c0 4-6 3-11 6"/>',
    Email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M4 7l8 6 8-6"/>'
  };
  const icon = (name, size) => `<svg class="ic" width="${size || 18}" height="${size || 18}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ""}</svg>`;
  V.icon = icon;

  const person = (m, id) => m.people[id];
  const first = (p) => p.name.split(" ")[0];
  const avatar = (m, id, size) => {
    const p = person(m, id);
    const s = size || 28;
    if (!p) return `<span class="av av-none" style="--s:${s}px" title="No owner">?</span>`;
    return `<span class="av" style="--s:${s}px;background:${p.color}" title="${esc(p.name)}">${esc(p.name.split(" ").map((w) => w[0]).join("").slice(0, 2))}</span>`;
  };
  const bandChip = (b) => `<span class="chip band-${b}">${E.BANDS.find((x) => x.id === b).label}</span>`;
  const idChip = (id) => `<a class="chip idchip" href="#/item/${encodeURIComponent(id)}">${esc(id)}</a>`;
  const src = (s) => `<span class="src">${icon(s, 14)}${s}</span>`;
  const statusWord = { todo: "To do", doing: "In progress", review: "In review", blocked: "Blocked", done: "Done" };
  V.statusWord = statusWord;

  const actions = (it) => {
    if (it.status === "done") return `<button class="btn" data-act="reopen" data-id="${it.id}">Reopen</button>`;
    const message = it.fyi ? "" : `<button class="btn" data-act="nudge" data-id="${it.id}" data-key="ng-${it.id}">${icon("Email", 15)}Copy message</button>`;
    return `<button class="btn" data-act="assign" data-id="${it.id}" data-key="as-${it.id}" aria-haspopup="menu">${icon("assign", 15)}Assign</button>
      <button class="btn btn-done" data-act="done" data-id="${it.id}" data-key="dn-${it.id}">${icon("check", 15)}Done</button>
      ${it.snoozed ? `<button class="btn" data-act="wake" data-id="${it.id}">Wake now</button>`
        : `<button class="btn" data-act="snooze" data-id="${it.id}" data-key="sn-${it.id}" aria-haspopup="menu">${icon("snooze", 15)}Snooze</button>`}${message}`;
  };

  const mark = (text, q) => {
    if (!q) return esc(text);
    const re = new RegExp("(" + q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig");
    return String(text).split(re).map((part, i) => (i % 2 ? `<mark>${esc(part)}</mark>` : esc(part))).join("");
  };

  const quick = (it) => it.status === "done"
    ? `<button class="ibtn" data-act="reopen" data-id="${it.id}" title="Reopen" aria-label="Reopen ${it.id}">↺</button>`
    : [["assign", "assign", "Assign"], ["done", "check", "Mark done"], it.snoozed ? ["wake", "today", "Wake now"] : ["snooze", "snooze", "Snooze"]]
      .map(([act, ic, label]) => `<button class="ibtn" data-act="${act}" data-id="${it.id}" data-key="q-${act}-${it.id}" title="${label}" aria-label="${label} ${it.id}">${icon(ic, 15)}</button>`).join("");

  const row = (m, it, q, on) => `
    <article class="row band-edge-${it.band}${on ? " on" : ""}" data-row="${it.id}">
      ${avatar(m, it.owner, 32)}
      <div class="row-main">
        <a class="row-title" href="#/item/${it.id}">${mark(it.title, q)}</a>
        <p class="row-reason tone-${it.band}">${person(m, it.owner) ? esc(first(person(m, it.owner))) + " · " : ""}${it.status === "done" ? "Finished " + esc(when(it.doneAt)) : it.snoozed ? "Snoozed until " + esc(when(it.snoozeUntil)) : it.fyi ? "For information" : esc(it.reason)}</p>
        <p class="row-meta">${src(it.source)}<span>${mark(it.id, q)}</span><span>${statusWord[it.status]}</span><span class="${["Today", "Overdue"].includes(dueText(it)) ? "due-hot" : ""}">Due: ${dueText(it)}</span></p>
      </div>
      <div class="quick">${quick(it)}</div>
      <div class="heat" title="Priority score ${it.score}"><span><i class="dot-${it.band}" style="width:${Math.min(it.score, 100)}%"></i></span><b class="tone-${it.band}">${it.score}</b></div>
    </article>`;
  V.row = row;

  const empty = (art, title, text, button) => `
    <div class="empty">
      <svg width="96" height="96" viewBox="0 0 96 96" aria-hidden="true">
        <circle cx="48" cy="48" r="44" class="e-ring"/><circle cx="48" cy="48" r="29" class="e-ring"/><circle cx="48" cy="48" r="14" class="e-ring"/>
        <g transform="translate(36 36)" class="e-icon">${ICONS[art]}</g>
      </svg>
      <h3>${esc(title)}</h3><p>${esc(text)}</p>${button || ""}
    </div>`;
  V.empty = empty;

  const head = (title, sub, extra) => `
    <header class="head">
      <div><h1 tabindex="-1" id="title">${esc(title)}</h1><p class="sub">${sub}</p></div>
      <div class="head-tools">${extra || ""}<a class="searchbtn" href="#/search">${icon("search", 16)}<span>Search</span><kbd>Ctrl K</kbd></a></div>
    </header>`;

  /* ---------- Radar ---------- */
  function radar(m) {
    const C = 180;
    const quad = { Slack: 180, Jira: 270, GitHub: 90, Email: 0 }; // start angle of each quarter (0 = right, clockwise)
    const place = (it) => {
      if (it.band === "now") return 62 - Math.min(it.score - 60, 80) / 80 * 40;
      if (it.band === "next") return 110 - (it.score - 30) / 30 * 32;
      return 156 - Math.min(it.score, 29) / 30 * 32;
    };
    let dots = "";
    D.sources.forEach((s) => {
      const list = m.active.filter((i) => i.source === s);
      list.forEach((it, n) => {
        const a = (quad[s] + 90 * (n + 0.5) / list.length) * Math.PI / 180;
        const r = place(it), x = (C + r * Math.cos(a)).toFixed(1), y = (C + r * Math.sin(a)).toFixed(1);
        dots += `<a href="#/item/${it.id}" class="dot-link" aria-label="${esc(it.id + ", " + it.band + ": " + it.title)}">
          ${it.band === "now" ? `<circle cx="${x}" cy="${y}" r="9" class="ping" style="animation-delay:${(n * 0.7 + s.length * 0.3).toFixed(1)}s"/>` : ""}<circle cx="${x}" cy="${y}" r="${it.band === "now" ? 9 : it.band === "next" ? 7 : 6}" class="dot dot-${it.band}"/>
          <title>${esc(it.id + " · " + it.title + " — " + it.reason)}</title></a>`;
      });
    });
    return `<svg class="radar" viewBox="0 0 360 360" role="group" aria-label="Radar of open work. Closer to the centre is more urgent.">
      <circle cx="180" cy="180" r="168" class="ring ring-later"/><circle cx="180" cy="180" r="116" class="ring ring-next"/><circle cx="180" cy="180" r="70" class="ring ring-now"/>
      <path d="M12 180H348M180 12V348" class="axis"/>
      <defs><linearGradient id="trail" x1="0" y1="0" x2="1" y2="0.4"><stop offset="0" class="trail-a"/><stop offset="1" class="trail-b"/></linearGradient></defs>
      <g class="sweep-g"><path d="M180 180L180 12A168 168 0 0 1 299 61Z" class="trail" fill="url(#trail)"/><line x1="180" y1="180" x2="180" y2="12" class="beam"/></g>
      ${dots}
      <circle cx="180" cy="180" r="4" class="core"/>
      <text x="8" y="22">Slack</text><text x="352" y="22" text-anchor="end">Jira</text>
      <text x="8" y="348">GitHub</text><text x="352" y="348" text-anchor="end">Email</text>
    </svg>`;
  }

  /* ---------- Screens ---------- */
  const first2 = (m, id) => (m.people[id] ? esc(first(m.people[id])) : "No owner");

  /* ---------- Morning summary: AI-written and checked, or written by the rules ---------- */
  const summarySig = (m) => m.active.map((i) => i.id + i.owner + i.status).join("|");
  V.summarySig = summarySig;
  V.summaryCard = (m, s) => {
    const loading = s.status === "idle" || s.status === "loading";
    const ai = s.status === "ai";
    const lines = ai ? s.lines.filter((l) => l.ids.some((id) => m.byId[id] && m.byId[id].status !== "done")) : WR_SUMMARY.ruleSummary(m);
    const stale = ai && s.sig !== summarySig(m);
    const label = loading ? "Writing…" : ai ? "AI-written · checked" : "Written by rules";
    return `<section class="card summary" id="summary" aria-busy="${loading}" aria-label="Morning summary">
      <div class="card-head">
        <h2>Morning summary <span class="chip ${ai ? "chip-ai" : ""}">${label}</span></h2>
        <button class="btn" data-act="summary" data-key="sum" ${loading ? "disabled" : ""}>Refresh</button>
      </div>
      ${loading ? '<div class="skel" role="status" aria-label="Writing the summary"><i></i><i></i><i></i></div>'
        : `<ol class="sum-list">${lines.map((l) => `<li><span>${esc(l.text)}</span> <span class="chips">${l.ids.map(idChip).join("")}</span></li>`).join("")}</ol>`}
      ${s.status === "rules" && s.why ? `<p class="note">${icon("warn", 14)} ${esc(s.why)}</p>` : ""}
      ${stale ? '<p class="note">Things have changed since this was written. Press Refresh.</p>' : ""}
    </section>`;
  };

  function hero(m) {
    const h = m.health, now = m.bands.now.length;
    const tone = h.score >= 75 ? "ok" : h.score >= 50 ? "warn" : "bad";
    const word = tone === "ok" ? "on track" : tone === "warn" ? "wobbling" : "at risk";
    const reasons = [];
    const orphan = m.bands.now.filter((i) => !i.owner).length;
    if (orphan) reasons.push(`${orphan} urgent item${orphan > 1 ? "s have" : " has"} no owner`);
    if (m.blocked.length) reasons.push(`${m.blocked.length} ${m.blocked.length > 1 ? "people are" : "person is"} stuck`);
    return `<header class="hero tone-${tone}">
      <div><p class="eyebrow">Thursday, 17 December · Good morning, Priya</p>
        <h1 tabindex="-1" id="title">Monday’s launch is <em>${word}</em>${reasons.length ? ": " + reasons.join(" and ") : ""}.</h1></div>
      <div class="hero-go"><a class="btn btn-glass" href="#/search">Search <kbd>Ctrl K</kbd></a><button class="btn btn-glass" data-act="standup" data-key="standup">Copy standup</button>${now ? '<a class="btn btn-hero" href="#/focus">Start focus mode</a>' : ""}</div>
    </header>`;
  }

  // The right-hand column: the radar, then why the health score is what it is.
  function gameCard(g) {
    if (!g) return "";
    return `<section class="card game"><div class="game-top"><span class="lvl"><small>LV</small>${g.level}</span>
        <div><h2>${esc(g.title)}</h2><p class="muted">${g.xp} XP · ${g.toNext} to level ${g.level + 1}</p></div>${g.streak > 1 ? `<span class="combo">🔥 ${g.streak}× combo</span>` : ""}</div>
      <div class="xpbar" role="img" aria-label="${g.pct}% to the next level"><i style="width:${g.pct}%"></i></div>
      <div class="quests"><p class="muted">Today's quests</p>${g.quests.map((q) => `<div class="quest${q.done ? " ok" : ""}"><span>${q.done ? "✓" : "○"}</span><span>${esc(q.label)}</span><b>+${q.xp}</b></div>`).join("")}</div>
      <div class="badges">${g.badges.map((b) => `<span class="badge${b.got ? " got" : ""}" title="${esc(b.how)}"><i>${b.icon}</i>${esc(b.name)}</span>`).join("")}</div>
    </section>`;
  }

  function rail(m, ui) {
    const h = m.health;
    const tab = (label) => (label.includes("owner") ? "noowner" : label.includes("open") ? "now" : "blocked");
    return `<aside class="rail">
      <section class="card radar-box"><div class="card-head"><h2>Radar</h2><span class="muted">Centre is most urgent</span></div>${radar(m)}
        <div class="legend">${E.BANDS.map((b) => `<a href="#/feed?band=${b.id}"><i class="dot-${b.id}"></i>${b.label} <b>${m.bands[b.id].length}</b></a>`).join("")}</div></section>
      ${gameCard(ui && ui.game)}
      <section class="card health"><div class="health-top"><div class="gauge" style="--p:${h.score}" role="img" aria-label="Launch health ${h.score} out of 100"><b>${h.score}</b></div>
          <div><h2>Launch health</h2><p class="muted">${m.launch.done} of ${m.launch.total} tasks done, ships ${D.launch.label}</p></div></div>
        <ul>${h.parts.map((p) => `<li><a href="#/feed?tab=${tab(p.label)}"><span>${p.label} × ${p.count}</span><b>−${p.points}</b></a></li>`).join("") || "<li><span>Nothing is threatening the date</span></li>"}</ul></section>
    </aside>`;
  }

  function planCard(m) {
    const steps = E.plan(m);
    if (!steps.length) return "";
    const changes = Object.assign({}, window.WR_CHANGES());
    steps.forEach((s) => (changes[s.id] = Object.assign({}, changes[s.id], { owner: s.owner })));
    const after = E.build(D, changes, Date.now());
    const note = (id) => { const p = after.team.find((x) => x.id === id); return p ? `<small class="muted">will have ${p.open.length} item${p.open.length === 1 ? "" : "s"}</small>` : ""; };
    return `<section class="card plan">
      <div class="card-head"><div><h2>Recovery plan</h2><p class="muted">${steps.length} suggested moves. Right skill, lightest load. You decide.</p></div>
        <div class="delta" aria-label="Launch health goes from ${m.health.score} to ${after.health.score}"><span>${m.health.score}</span><i>→</i><b>${after.health.score}</b><small>launch health</small></div></div>
      <ol class="steps">${steps.map((s, n) => `<li><span class="step-n">${n + 1}</span>
        <div><a class="row-title" href="#/item/${s.id}">${esc(m.byId[s.id].title)}</a><p class="muted">${s.why}</p></div>
        <span class="move">${avatar(m, m.byId[s.id].owner, 30)}<i>→</i>${avatar(m, s.owner, 30)}<span><b>${first2(m, s.owner)}</b>${note(s.owner)}</span></span>
        <span class="step-btns"><button class="btn" data-act="step" data-id="${s.id}" data-who="${s.owner}">Assign</button><button class="btn" data-act="assign" data-id="${s.id}" aria-label="Choose someone else">Other ▾</button></span></li>`).join("")}</ol>
      <button class="btn btn-primary btn-wide" data-act="apply-plan">Apply all ${steps.length} moves</button>
    </section>`;
  }

  function tiles(m) {
    const y = D.yesterday;
    const doneNew = m.done.filter((i) => Date.parse(i.doneAt) >= Date.parse("2026-12-16T00:00:00+05:30")).length;
    const longest = Math.max(0, ...m.blocked.map((i) => Math.floor((Date.parse(D.now) - Date.parse(i.blockedSince)) / 86400000)));
    const tile = (n, was, goodUp, label, hint, href, tone, extra) => {
      const diff = n - was;
      const trend = diff ? `<span class="trend ${(diff > 0) === goodUp ? "good" : "bad"}">${diff > 0 ? "▲" : "▼"} ${Math.abs(diff)} vs yesterday</span>` : '<span class="trend">Same as yesterday</span>';
      return `<a class="tile tone-${tone}" href="${href}"><span class="tile-n">${n}</span><span class="tile-l">${label}</span>${trend}<span class="tile-h">${hint}</span>
        ${extra ? `<span class="tile-extra">${extra}</span>` : ""}</a>`;
    };
    return `<div class="tiles">
      ${tile(m.bands.now.length, y.now, false, "Need you now", m.bands.now.filter((i) => i.due === D.now.slice(0, 10)).length + " due today", "#/feed?tab=now", "now")}
      ${tile(m.blocked.length, y.blocked, false, "Who is blocked", m.blocked.length ? "longest " + longest + " day" + (longest === 1 ? "" : "s") : "nobody is stuck", "#/feed?tab=blocked", "next", m.blocked.map((i) => avatar(m, i.owner, 26)).join(""))}
      ${tile(m.noOwner.length, y.noOwner, false, "No owner", m.noOwner.filter((i) => i.band === "now").length + " of them urgent", "#/feed?tab=noowner", "brand")}
      ${tile(doneNew, y.done, true, "Done since yesterday", "finished or merged", "#/done", "ok")}
    </div>`;
  }

  const loadOf = (p) => Math.round(p.open.reduce((n, i) => n + i.score, 0) / 10);
  const loadState = (p) => p.away ? ["away", "Away"] : p.open.some((i) => i.status === "blocked") ? ["now", "Stuck"] : loadOf(p) >= 15 ? ["next", "Overloaded"] : loadOf(p) >= 7 ? ["brand", "Busy"] : ["ok", "Free"];
  function workload(m) {
    return `<section class="card"><div class="card-head"><h2>Who has room</h2><a class="link" href="#/team">Open team →</a></div>
      ${m.team.filter((p) => !p.manager).map((p) => {
        const [tone, word] = loadState(p), n = loadOf(p);
        return `<a class="load" href="#/feed?owner=${p.id}">${avatar(m, p.id, 28)}<b>${esc(first(p))}</b>
          <span class="meterbar"><i class="fill-${tone}" style="width:${Math.min(n / 20 * 100, 100)}%"></i><u style="left:35%"></u><u style="left:75%"></u></span>
          <span class="load-t">${n} pts · ${p.open.length} item${p.open.length === 1 ? "" : "s"} · <b class="state-${tone}">${word}</b></span></a>`;
      }).join("")}
      <p class="muted rule">Busy from 7 points, overloaded from 15. Points = priority scores added up ÷ 10. Stuck means a blocked item.</p></section>`;
  }

  function needsCard(m) {
    const list = needsList(m).slice(0, 3);
    return `<section class="card needs-card"><div class="card-head"><h2>Needs you · ${needsList(m).length}</h2><a class="link" href="#/needs">See all →</a></div>
      ${list.map((i) => `<div class="need"><p>${bandChip(i.band)} <span class="muted">${i.id} · ${esc(i.from)}</span></p><a class="row-title" href="#/item/${i.id}">${esc(i.title)}</a>
        <div class="row-actions"><a class="btn btn-primary" href="#/item/${i.id}">Open</a><button class="btn" data-act="done" data-id="${i.id}">Done</button><button class="btn" data-act="sleep" data-for="1h" data-id="${i.id}">Snooze 1 h</button></div></div>`).join("")
        || empty("check", "Nothing waits on you", "Every question has an answer.")}</section>`;
  }

  function topFive(m) {
    return `<section class="card"><div class="card-head"><h2>Start here: the top 5, and why</h2>${m.active.length ? `<a class="link" href="#/feed">See all ${m.active.length} →</a>` : ""}</div>
      ${m.active.slice(0, 5).map((i) => `<a class="top" href="#/item/${i.id}">${avatar(m, i.owner, 32)}<span><b>${esc(i.title)}</b><small class="tone-${i.band}">${esc(i.reason)}</small></span>
        <span class="heat"><span><i class="dot-${i.band}" style="width:${Math.min(i.score, 100)}%"></i></span><b>${i.score}</b></span></a>`).join("")
        || empty("check", "All caught up", "Nothing open needs you.", '<a class="btn" href="#/done">See what got done</a>')}</section>`;
  }

  const didCard = (m, ui) => `<section class="card"><div class="card-head"><h2>What you did today</h2><a class="link" href="#/activity">Full log →</a></div>
    ${ui.log.length ? `<ul class="did">${ui.log.slice(0, 4).map((e) => `<li><span>${esc(e.text)} · ${idChip(e.id)}</span><time>${esc(when(e.at))}</time></li>`).join("")}</ul>`
      : '<p class="muted">Nothing yet. When you assign, snooze or finish something, it shows up here with Undo.</p>'}</section>`;

  const needsList = (m) => m.active.filter((i) => i.asksManager || (!i.owner && i.band === "now"));

  function whatIfCard(m, ui) {
    if (!m.active.length) return "";
    const s = E.SCENARIOS[ui.whatIf];
    const after = s ? E.whatIf(D, window.WR_CHANGES(), ui.whatIf, Date.now()) : m;
    const num = (label, was, now, good) => `<div class="metric"><span>${label}</span><b class="${was === now ? "" : good ? "up" : "down"}">${now}</b><small>${was === now ? "no change" : "was " + was}</small></div>`;
    return `<section class="card"><div class="card-head"><h2>What if…</h2><span class="muted">A preview only. Nothing changes.</span></div>
      <div class="chips-row"><button class="filter${s ? "" : " on"}" data-act="whatif" data-id="" data-key="wi-none">Today as it is</button>
        ${Object.entries(E.SCENARIOS).map(([id, x]) => `<button class="filter${ui.whatIf === id ? " on" : ""}" data-act="whatif" data-id="${id}" data-key="wi-${id}" aria-pressed="${ui.whatIf === id}">${x.label}</button>`).join("")}</div>
      <div class="metrics">${num("Launch health", m.health.score, after.health.score, after.health.score > m.health.score)}${num("People stuck", m.blocked.length, after.blocked.length, after.blocked.length < m.blocked.length)}${num("Urgent items", m.bands.now.length, after.bands.now.length, after.bands.now.length < m.bands.now.length)}
        <p>${s ? s.says : "Pick a change to see its effect on the launch before you decide anything."}</p></div></section>`;
  }

  function board(m) {
    const cols = [["blocked", "Blocked"], ["todo", "Not started"], ["doing", "In progress"], ["review", "In review"], ["done", "Done"]];
    const listFor = (p, s) => (s === "done" ? m.done : m.active).filter((i) => (p ? i.owner === p.id : i.owner) && i.status === s);
    const cell = (p, s) => {
      const list = listFor(p, s);
      return `<td>${list.length ? `<a class="cell cell-${s}" href="#/item/${list[0].id}" title="${esc(list.map((i) => i.title).join(" · "))}">${list.length}</a>` : '<span class="muted">–</span>'}</td>`;
    };
    return `<section class="card board"><div class="card-head"><h2>Where everyone’s work stands</h2><span class="muted">Tap a number to open the work</span></div>
      <div class="scroll"><table><thead><tr><th scope="col">Person</th>${cols.map((c) => `<th scope="col">${c[1]}<b>${listFor(null, c[0]).length}</b></th>`).join("")}</tr></thead>
      <tbody>${m.team.map((p) => `<tr class="${p.state === "now" ? "stuck" : ""}"><th scope="row">${avatar(m, p.id, 28)}<span>${esc(first(p))}<small>${p.away ? "Away" : p.role}</small></span></th>${cols.map((c) => cell(p, c[0])).join("")}</tr>`).join("")}</tbody></table></div></section>`;
  }

  function chains(m) {
    const node = (i) => `<a class="node band-edge-${i.band}" href="#/item/${i.id}">${avatar(m, i.owner, 26)}<span><b>${first2(m, i.owner)}</b><small>${esc(i.title)}</small></span></a>`;
    const list = Object.keys(m.waiting).map((id) => m.byId[id]).filter((i) => i && i.status !== "done");
    return `<section class="card"><div class="card-head"><h2>Blocker chains</h2><span class="muted">Fix the left to free the right</span></div>
      ${list.map((i) => `<div class="link-chain">${node(i)}<span class="arrow">holds up → <button class="linkbtn" data-act="nudge" data-id="${m.waiting[i.id][0].id}">Copy message</button></span>${m.waiting[i.id].map(node).join("")}</div>`).join("")
        || empty("check", "No one is stuck", "Nothing is holding anyone up.")}</section>`;
  }

  function funnel(m) {
    const total = m.all.filter((i) => i.status !== "done").length;
    return `<section class="card"><div class="card-head"><h2>From noise to signal</h2><a class="link" href="#/search">Search all →</a></div>
      <p class="big"><b>${total}</b> open updates → <b class="now-text">${m.bands.now.length}</b> need you</p>
      ${D.sources.map((s) => {
        const all = m.all.filter((i) => i.source === s && i.status !== "done").length;
        const need = m.bands.now.filter((i) => i.source === s).length;
        return `<a class="funnel src-${s}" href="#/feed?source=${s}">${src(s)}<span class="track"><i style="width:${all / 14 * 100}%"></i></span><span>${all} in · <b>${need}</b> now</span></a>`;
      }).join("")}
      <p class="muted">${m.noise.filter((i) => i.status !== "done").length} routine updates are kept out of your feed. Search still finds them.</p></section>`;
  }

  const DASH = [["priorities", "Priorities"], ["team", "Team"], ["risk", "Risks & what-if"]];
  V.dashboard = (m, ui) => {
    const panel = ui.tab === "team" ? `<div class="split">${board(m)}${workload(m)}</div>`
      : ui.tab === "risk" ? `${whatIfCard(m, ui)}<div class="split split-even">${chains(m)}${funnel(m)}</div>`
      : `<div class="split split-even">${topFive(m)}${needsCard(m)}</div>`;
    return hero(m) + V.summaryCard(m, ui.summary || { status: "idle" }) + tiles(m) + `<div class="columns"><div class="column">` + planCard(m) +
      `<div class="segmented" role="tablist" aria-label="More detail">${DASH.map(([id, label]) => `<button role="tab" aria-selected="${ui.tab === id}" data-act="tab" data-id="${id}" data-key="tab-${id}">${label}</button>`).join("")}</div>
      <div class="panel" role="tabpanel">${panel}</div>` + (ui.log.length ? didCard(m, ui) : "") + `</div>${rail(m, ui)}</div>`;
  };

  // Side panel: the essentials of one item without leaving the list.
  V.drawer = (m, id) => {
    const it = m.byId[id];
    return `<div class="drawer-head">${it.status === "done" ? '<span class="chip chip-done">Done</span>' : bandChip(it.band)} ${src(it.source)} <span class="muted">${it.id}</span>
        <button class="btn" data-act="close-drawer" aria-label="Close panel">✕</button></div>
      <h2>${esc(it.title)}</h2><p>${esc(it.summary)}</p>
      <div class="actionbar">${actions(it)}</div>
      ${it.next && !it.reassigned ? `<div class="hint"><b>Suggested next step</b><p>${esc(it.next)}</p></div>` : ""}
      <h3>Why it ranks here</h3><ul class="why">${it.why.map((w) => `<li><span>${esc(w.text)}</span><b>+${w.points}</b></li>`).join("") || "<li><span>Routine work</span><b>0</b></li>"}<li class="total"><span>Score</span><b>${it.score}</b></li></ul>
      <p class="muted">Owner: ${first2(m, it.owner)}</p>
      <a class="link" href="#/item/${it.id}">Open full page →</a>`;
  };

  // Focus mode: one urgent item at a time.
  V.focus = (m, ui) => {
    const queue = m.bands.now.filter((i) => !ui.skipped.includes(i.id));
    const it = queue[0];
    const top = '<a class="link back" href="#/">← Today</a>' + head("Focus mode", "One urgent item at a time. Decide, then the next one appears.");
    if (!it) return top + empty("check", "You are through the urgent list", ui.skipped.length ? ui.skipped.length + " skipped for later." : "Nothing left in Now.", '<button class="btn btn-primary" data-act="restart-focus">Start again</button>');
    const who = E.suggest(m, it);
    return top + `<article class="card focus-card band-edge-${it.band}">
      <p class="muted">${queue.length} left</p>
      <div class="pick-top">${bandChip(it.band)}${src(it.source)}<span class="muted">${it.id}</span></div>
      <h2>${esc(it.title)}</h2><p class="lead">${esc(it.summary)}</p>
      <p class="row-reason"><b>Why now:</b> ${esc(it.reason)}</p>
      ${it.next && !it.reassigned ? `<div class="hint"><b>Suggested next step</b><p>${esc(it.next)}</p></div>` : ""}
      <p>Owner: ${avatar(m, it.owner, 24)} <b>${first2(m, it.owner)}</b></p>
      <div class="actionbar">${!it.owner && who ? `<button class="btn btn-primary" data-act="step" data-id="${it.id}" data-who="${who.id}">Give to ${esc(first(who))}</button>` : ""}${actions(it)}<button class="btn" data-act="skip" data-id="${it.id}">Skip →</button></div>
    </article>`;
  };

  const TABS = [
    ["all", "All", () => true], ["now", "Now", (i) => i.band === "now"], ["next", "Next", (i) => i.band === "next"], ["later", "Later", (i) => i.band === "later"],
    ["blocked", "Blocked", (i) => i.status === "blocked"], ["today", "Due today", (i) => i.due && i.due <= D.now.slice(0, 10)],
    ["mine", "Needs me", (i) => i.asksManager || (!i.owner && i.band === "now")], ["noowner", "No owner", (i) => !i.owner]
  ];
  const workspace = (m, ui, list, listHtml) => {
    const sel = list.find((i) => i.id === ui.drawer) || (ui.drawer && m.byId[ui.drawer]) || list[0];
    return `<div class="workspace"><div class="list">${listHtml(sel && sel.id)}</div>${sel ? `<aside class="card pane" aria-label="Item details">${V.drawer(m, sel.id)}</aside>` : ""}</div>`;
  };

  V.feed = (m, ui, q) => {
    const old = q.get("only") === "decisions" ? "mine" : q.get("only") || q.get("band");
    const tab = TABS.find((t) => t[0] === (q.get("tab") || old)) || TABS[0];
    const source = q.get("source"), owner = q.get("owner");
    const match = (i) => (!source || i.source === source) && (!owner || (owner === "none" ? !i.owner : i.owner === owner));
    const base = m.active.filter(match), list = base.filter(tab[2]);
    const noise = m.noise.filter((i) => i.status !== "done" && !i.snoozed && match(i));
    const link = (patch) => {
      const p = new URLSearchParams(q);
      p.delete("band"); p.delete("only");
      Object.entries(patch).forEach(([k, val]) => (val ? p.set(k, val) : p.delete(k)));
      return "#/feed" + (String(p) ? "?" + p : "");
    };
    const select = (name, label, options, value) => `<label class="select">${label}<select data-filter="${name}"><option value="">All</option>${options.map(([val, t]) => `<option value="${val}"${val === value ? " selected" : ""}>${esc(t)}</option>`).join("")}</select></label>`;
    const rows = (items, sel) => items.map((i) => row(m, i, "", i.id === sel)).join("");
    const body = (sel) => {
      if (!list.length) return empty("check", tab[0] === "all" ? "Nothing open here" : `Nothing under “${tab[1]}”`, "Try another tab or clear the filters.", '<a class="btn btn-primary" href="#/feed">Show all work</a>');
      const grouped = E.BANDS.map((b) => {
        const inBand = list.filter((i) => i.band === b.id);
        return inBand.length ? `<section class="group"><h2 class="group-h">${bandChip(b.id)}<span>${b.hint}</span><b>${inBand.length}</b></h2>${rows(inBand, sel)}</section>` : "";
      }).join("");
      return grouped + (tab[0] === "all" && noise.length ? `<details class="routine"><summary>${noise.length} routine updates, kept out of your way</summary>${rows(noise, sel)}</details>` : "");
    };
    return head("Priority feed", 'Ranked by fixed rules. Every item says why. <span class="keys"><kbd>J</kbd><kbd>K</kbd> move <kbd>E</kbd> done <kbd>S</kbd> snooze <kbd>A</kbd> assign</span>') +
      `<nav class="tabs" aria-label="Filter the list">${TABS.map((t) => `<a href="${link({ tab: t[0] === "all" ? "" : t[0] })}" ${t === tab ? 'aria-current="true"' : ""}>${t[1]} <b>${base.filter(t[2]).length}</b></a>`).join("")}</nav>
      <div class="filters">${select("source", "Source", D.sources.map((s) => [s, s]), source)}${select("owner", "Owner", [["none", "No owner"]].concat(D.people.map((p) => [p.id, p.name])), owner)}
        ${source ? `<a class="filter src-${source}" href="${link({ source: "" })}">${src(source)} ✕</a>` : ""}
        ${list.length !== m.active.length ? `<span class="muted">Showing <b>${list.length}</b> of ${m.active.length} · <a class="link" href="#/feed">Show all</a></span>` : ""}</div>` +
      workspace(m, ui, list, body);
  };

  V.needs = (m, ui) => {
    const list = needsList(m);
    return head("Needs you", "Questions only you can answer, and urgent work nobody owns.") +
      (list.length ? workspace(m, ui, list, (sel) => list.map((i) => row(m, i, "", i.id === sel)).join(""))
        : empty("check", "Nothing waits on you", "Every question has an answer.", '<a class="btn" href="#/">Back to Today</a>'));
  };

  V.searchResults = (m, f) => {
    const q = f.q.trim().toLowerCase();
    if (!q && !f.source && !f.owner && !f.status) {
      return empty("search", "Search all your work", "Find by title, ticket number, person or words in a message. Finished and snoozed items are included.");
    }
    const hay = (i) => [i.id, i.title, i.summary, i.from, i.source, statusWord[i.status], i.reason, person(m, i.owner) ? person(m, i.owner).name : "no owner"]
      .concat(i.thread.map((t) => t.who + " " + t.text)).join(" ").toLowerCase();
    const found = m.all.filter((i) =>
      q.split(/\s+/).every((w) => hay(i).includes(w)) &&
      (!f.source || i.source === f.source) && (!f.owner || (f.owner === "none" ? !i.owner : i.owner === f.owner)) && (!f.status || i.status === f.status))
      .sort((a, b) => b.score - a.score);
    if (!found.length) return empty("search", f.q ? `No results for “${f.q}”` : "No results", "Check the spelling or remove a filter.", '<button class="btn btn-primary" data-act="clear-search">Clear search</button>');
    return `<p class="muted count">${found.length} result${found.length > 1 ? "s" : ""}</p>${found.map((i) => row(m, i, f.q.trim())).join("")}`;
  };
  V.search = (m, ui) => {
    const f = ui.search;
    const select = (name, label, options) => `<label class="select">${label}<select data-search="${name}"><option value="">All</option>${options.map(([v, t]) => `<option value="${v}"${v === f[name] ? " selected" : ""}>${esc(t)}</option>`).join("")}</select></label>`;
    return head("Search", "Every item from Slack, Jira, GitHub and Email in one place.") +
      `<div class="bigsearch">${icon("search", 20)}<input id="q" type="search" placeholder="Try “token”, “Sana” or “PR-207”" value="${esc(f.q)}" aria-label="Search all work" autocomplete="off"></div>
      <div class="filters">
        ${select("source", "Source", D.sources.map((s) => [s, s]))}
        ${select("owner", "Owner", [["none", "No owner"]].concat(D.people.map((p) => [p.id, p.name])))}
        ${select("status", "Status", Object.entries(statusWord))}
        <span class="muted">Try:</span>${["blocked", "no owner", "launch", "review"].map((s) => `<button class="filter" data-act="suggest" data-q="${s}">${s}</button>`).join("")}
      </div>
      <div id="results" aria-live="polite">${V.searchResults(m, f)}</div>`;
  };

  V.item = (m, ui, q, id) => {
    const it = m.byId[id];
    if (!it) return V.notFound("That item does not exist", "It may have been typed wrong.");
    const owner = person(m, it.owner), blocker = m.byId[it.blockedBy], holds = m.waiting[it.id] || [];
    const at = m.active.indexOf(it), nextUp = at >= 0 ? m.active[at + 1] : null;
    return `<div class="pager"><a class="link" href="#/feed" data-act="back">← Back</a>${nextUp ? `<a class="link" href="#/item/${nextUp.id}">Next: ${esc(nextUp.title)} →</a>` : ""}</div>` +
      head(it.title, `${it.status === "done" ? '<span class="chip chip-done">Done</span>' : bandChip(it.band)} <span class="chip">${statusWord[it.status]}</span> ${src(it.source)} <span>${it.id}</span> <span>from ${esc(it.from)}</span>`) +
      `<div class="actionbar">${actions(it)}</div>` +
      (it.snoozed ? `<p class="banner">${icon("snooze")} Snoozed until ${esc(when(it.snoozeUntil))}.</p>` : "") +
      `<div class="split split-item">
        <div>
          <section class="card"><h2>What is happening</h2><p>${esc(it.summary)}</p></section>
          ${it.next && it.status !== "done" && !it.reassigned && !(blocker && blocker.reassigned) ? `<section class="card next"><h2>Suggested next step</h2><p>${esc(it.next)}</p></section>` : ""}
          ${blocker || holds.length ? `<section class="card"><h2>Who is waiting on what</h2>
            ${blocker ? `<p class="chain">${idChip(it.id)} <span>waits on</span> ${idChip(blocker.id)} <span>${esc(blocker.title)}</span></p>` : ""}
            ${holds.map((h) => `<p class="chain">${idChip(h.id)} <span>waits on this:</span> <span>${esc(h.title)}</span></p>`).join("")}</section>` : ""}
          <section class="card"><h2>History</h2>
            ${it.thread.length ? `<ol class="timeline">${it.thread.map((t) => `<li><b>${esc(t.who)}</b><time>${esc(when(t.at))}</time><p>${esc(t.text)}</p></li>`).join("")}</ol>` : '<p class="muted">No messages yet.</p>'}
          </section>
        </div>
        <div>
          ${it.status !== "done" ? `<section class="card"><h2>Why it ranks here</h2>
            <ul class="why">${it.why.map((w) => `<li><span>${esc(w.text)}</span><b>+${w.points}</b></li>`).join("") || "<li><span>Routine work</span><b>0</b></li>"}
            <li class="total"><span>Score</span><b>${it.score}</b></li></ul>
            <div class="meter"><i style="left:${Math.min(it.score, 120) / 120 * 100}%"></i></div>
            <p class="meter-l"><span>Later</span><span>Next 30+</span><span>Now 60+</span></p>
            <a class="link" href="#/help">How ranking works →</a></section>` : ""}
          <section class="card"><h2>Details</h2><dl>
            <dt>Owner</dt><dd>${avatar(m, it.owner, 24)} ${owner ? esc(owner.name) + (owner.away ? ` <span class="chip">${owner.away}</span>` : "") : "No owner"}</dd>
            <dt>Due</dt><dd>${it.due ? day(it.due) : "No date"}</dd>
            <dt>Severity</dt><dd class="cap">${it.severity}</dd>
            <dt>Opened</dt><dd>${esc(when(it.created))}</dd>
            <dt>Launch task</dt><dd>${it.launch ? "Yes" : "No"}</dd></dl></section>
        </div>
      </div>`;
  };

  V.team = (m) => head("Team", "Who is stuck, who has room, and who others are waiting on.") + board(m) +
    `<div class="grid">${m.team.map((p) => `<article class="card person">
      <div class="person-top">${avatar(m, p.id, 44)}<div><h2><a class="who-link" href="#/feed?owner=${p.id}">${esc(p.name)}</a></h2><p class="muted">${p.role}</p></div><span class="chip state-chip state-${p.state}">${esc(p.label)}</span></div>
      <p class="muted">${p.open.length} open${p.holds ? ` · ${p.holds} waiting on ${esc(first(p))}` : ""}</p>
      ${p.open.map((i) => `<a class="mini" href="#/item/${i.id}"><i class="dot-${i.band}"></i><span>${esc(i.title)}</span></a>`).join("") || '<p class="muted">Nothing open.</p>'}
    </article>`).join("")}</div>`;

  V.done = (m) => head("Done & snoozed", "Nothing disappears. Reopen or wake anything.") +
    `<section class="group"><h2 class="group-h"><span class="chip">Snoozed</span><span>Hidden until the time you chose</span><b>${m.snoozed.length}</b></h2>
      ${m.snoozed.map((i) => row(m, i)).join("") || empty("snooze", "Nothing snoozed", "Snooze an item to hide it for a while.")}</section>
    <section class="group"><h2 class="group-h"><span class="chip chip-done">Done</span><span>Finished this week</span><b>${m.done.length}</b></h2>${m.done.map((i) => row(m, i)).join("")}</section>`;

  V.activity = (m, ui) => head("Activity", "Every change you made. Nothing is sent to anyone.", ui.log.length ? '<button class="btn" data-act="reset">Reset demo</button>' : "") +
    (ui.log.length ? `<section class="card"><ol class="timeline">${ui.log.map((e, n) => `<li><b>${esc(e.text)}</b><time>${esc(when(e.at))}</time>
        <p>${idChip(e.id)} ${esc(m.byId[e.id].title)}</p>
        ${!ui.log.slice(0, n).some((x) => (x.group || [x]).some((a) => (e.group || [e]).some((b) => a.id === b.id))) ? `<button class="btn" data-act="undo" data-n="${n}">Undo</button>` : ""}</li>`).join("")}</ol></section>`
      : empty("activity", "No changes yet", "Assign, finish or snooze something and it shows up here.", '<a class="btn btn-primary" href="#/feed">Go to the priority feed</a>'));

  V.help = () => head("How ranking works", "Points are added up. The total decides the group.", '<button class="btn" data-act="tour">Show me around</button>') +
    `<div class="tiles tiles-3">${E.BANDS.map((b) => `<div class="tile tone-${b.id === "now" ? "now" : b.id === "next" ? "next" : "later"}"><span class="tile-n">${b.label}</span><span class="tile-l">${b.min ? b.min + " points or more" : "Under 30 points"}</span><span class="tile-h">${b.hint}</span></div>`).join("")}</div>
    <div class="split split-even">
      <section class="card"><h2>The points</h2><ul class="why">${Object.values(E.RULES).map((r) => `<li><span>${r.label}</span><b>+${r.points}</b></li>`).join("")}</ul></section>
      <section class="card"><h2>You stay in control</h2>
        <p>The rules only order the work. Assigning, finishing and snoozing are your own clicks, and each has Undo. The app never messages anyone.</p>
        <h2>What the AI does</h2><p>The morning summary is written by AI from the top 10 items. It never ranks, assigns, closes or messages anyone. The app checks every sentence (real items, correct days) before showing it, and otherwise shows a summary written by the rules.</p>
        <h2>About the data</h2><p>Kiteline, its team and every message are made up. No real Slack, Jira, GitHub or Email is connected.</p></section>
    </div>`;

  V.notFound = (title, text) => `<h1 id="title" tabindex="-1" class="sr-only">${esc(title)}</h1>` + empty("warn", title, text, '<a class="btn btn-primary" href="#/">Back to Today</a>');
})();
