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
    return `<button class="btn" data-act="assign" data-id="${it.id}" data-key="as-${it.id}" aria-haspopup="menu">${icon("assign", 15)}Assign</button>
      <button class="btn btn-done" data-act="done" data-id="${it.id}" data-key="dn-${it.id}">${icon("check", 15)}Done</button>
      ${it.snoozed ? `<button class="btn" data-act="wake" data-id="${it.id}">Wake now</button>`
        : `<button class="btn" data-act="snooze" data-id="${it.id}" data-key="sn-${it.id}" aria-haspopup="menu">${icon("snooze", 15)}Snooze</button>`}`;
  };

  const mark = (text, q) => {
    if (!q) return esc(text);
    const re = new RegExp("(" + q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig");
    return String(text).split(re).map((part, i) => (i % 2 ? `<mark>${esc(part)}</mark>` : esc(part))).join("");
  };

  const row = (m, it, q) => `
    <article class="row band-edge-${it.band}" data-row="${it.id}">
      <span class="score band-${it.band}" title="Priority score">${it.status === "done" ? icon("check", 16) : it.score}</span>
      <div class="row-main">
        <a class="row-title" href="#/item/${it.id}">${mark(it.title, q)}</a>
        <p class="row-reason">${it.status === "done" ? "Finished " + esc(when(it.doneAt)) : it.snoozed ? "Snoozed until " + esc(when(it.snoozeUntil)) : esc(it.reason)}</p>
        <p class="row-meta">${src(it.source)}<span>${mark(it.id, q)}</span><span>${statusWord[it.status]}</span><span class="${dueText(it) === "Today" || dueText(it) === "Overdue" ? "due-hot" : ""}">Due: ${dueText(it)}</span></p>
      </div>
      <div class="row-who">${avatar(m, it.owner)}<span>${person(m, it.owner) ? esc(first(person(m, it.owner))) : "No owner"}</span></div>
      <div class="row-actions">${actions(it)}</div>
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
          <circle cx="${x}" cy="${y}" r="${it.band === "now" ? 9 : it.band === "next" ? 7 : 6}" class="dot dot-${it.band}"/>
          <title>${esc(it.id + " · " + it.title + " — " + it.reason)}</title></a>`;
      });
    });
    return `<svg class="radar" viewBox="0 0 360 360" role="group" aria-label="Radar of open work. Closer to the centre is more urgent.">
      <circle cx="180" cy="180" r="168" class="ring ring-later"/><circle cx="180" cy="180" r="116" class="ring ring-next"/><circle cx="180" cy="180" r="70" class="ring ring-now"/>
      <path d="M12 180H348M180 12V348" class="axis"/>
      <path d="M180 180L180 12A168 168 0 0 1 299 61Z" class="sweep"/>
      ${dots}
      <circle cx="180" cy="180" r="4" class="core"/>
      <text x="8" y="22">Slack</text><text x="352" y="22" text-anchor="end">Jira</text>
      <text x="8" y="348">GitHub</text><text x="352" y="348" text-anchor="end">Email</text>
    </svg>`;
  }

  /* ---------- Summary ---------- */
  V.summaryCard = (m, s) => {
    const loading = s.status === "loading";
    const lines = s.status === "ai" ? s.lines.filter((l) => l.ids.every((id) => m.byId[id] && m.byId[id].status !== "done")) : E.ruleSummary(m);
    const label = loading ? "Writing…" : s.status === "ai" ? "AI-written" : "Rule-built";
    return `<section class="card summary" id="summary" aria-busy="${loading}">
      <div class="card-head">
        <h2>Morning summary <span class="chip ${s.status === "ai" ? "chip-ai" : ""}">${label}</span></h2>
        <div class="tools">
          <button class="btn" data-act="summary" data-key="sum" ${loading ? "disabled" : ""}>Refresh</button>
          <button class="btn btn-primary" data-act="standup" data-key="standup">Copy standup</button>
        </div>
      </div>
      ${loading ? '<div class="skel" role="status" aria-label="Writing the summary"><i></i><i></i><i></i></div>'
        : `<ol class="sum-list">${lines.map((l) => `<li><span>${esc(l.text)}</span> <span class="chips">${l.ids.map(idChip).join("")}</span></li>`).join("")}</ol>`}
      ${s.status === "backup" ? `<p class="note">${icon("warn", 14)} AI summary unavailable, so this one is built from the ranking rules.</p>` : ""}
      ${s.status === "ai" && s.stale ? '<p class="note">Things have changed since this was written. Press Refresh.</p>' : ""}
    </section>`;
  };

  /* ---------- Screens ---------- */
  V.dashboard = (m, ui) => {
    const tile = (n, label, hint, href, tone) => `<a class="tile tone-${tone}" href="${href}"><span class="tile-n">${n}</span><span class="tile-l">${label}</span><span class="tile-h">${hint}</span></a>`;
    const top = m.active.slice(0, 3);
    const verdict = !m.active.length ? "Everything is cleared. Nice work."
      : `${m.bands.now.length} thing${m.bands.now.length === 1 ? "" : "s"} need${m.bands.now.length === 1 ? "s" : ""} you now. Launch is <b class="risk-${m.launch.risk.split(" ")[0]}">${m.launch.risk.toLowerCase()}</b>.`;
    const pct = Math.round(m.launch.done / m.launch.total * 100);
    return head("Good morning, Priya", `<span>Thu 17 Dec · ${D.team} · ${verdict}</span>`) +
      V.summaryCard(m, ui.summary) +
      `<div class="tiles">
        ${tile(m.bands.now.length, "Need you now", "Act this morning", "#/feed?band=now", "now")}
        ${tile(m.blocked.length, "Blocked", "People who cannot move", "#/feed?only=blocked", "next")}
        ${tile(m.noOwner.length, "No owner", "Waiting to be assigned", "#/feed?only=noowner", "brand")}
        ${tile(m.decisions.length, "Your decisions", "Only you can answer", "#/feed?only=decisions", "later")}
      </div>
      <div class="split">
        <section class="card">
          <div class="card-head"><h2>Start here</h2>${m.active.length ? `<a class="link" href="#/feed">See all ${m.active.length} →</a>` : ""}</div>
          ${top.length ? top.map((it, i) => `<div class="pick band-edge-${it.band}">
              <div class="pick-top"><span class="pick-n">${i + 1}</span>${bandChip(it.band)}${src(it.source)}${avatar(m, it.owner, 24)}</div>
              <a class="row-title" href="#/item/${it.id}">${esc(it.title)}</a>
              <p class="row-reason">${esc(it.reason)}</p>
              <div class="row-actions">${actions(it)}</div>
            </div>`).join("") : empty("check", "All caught up", "Nothing open needs you.", '<a class="btn" href="#/done">See what got done</a>')}
        </section>
        <section class="card radar-card">
          <div class="card-head"><h2>Your radar</h2><span class="muted">Closer to the centre = more urgent</span></div>
          ${radar(m)}
          <div class="legend">${E.BANDS.map((b) => `<a href="#/feed?band=${b.id}"><i class="dot-${b.id}"></i>${b.label} <b>${m.bands[b.id].length}</b></a>`).join("")}</div>
        </section>
      </div>
      <div class="split split-even">
        <section class="card">
          <div class="card-head"><h2>${D.launch.name}</h2><span class="chip risk-chip-${m.launch.risk.split(" ")[0]}">${m.launch.risk}</span></div>
          <p class="muted">Ships ${D.launch.label}, in 4 days</p>
          <div class="bar" role="img" aria-label="${m.launch.done} of ${m.launch.total} tasks done"><i style="width:${pct}%"></i></div>
          <p><b>${m.launch.done} of ${m.launch.total}</b> tasks done · ${m.launch.blocked} blocked</p>
        </section>
        <section class="card">
          <div class="card-head"><h2>Team today</h2><a class="link" href="#/team">Open team →</a></div>
          <div class="faces">${m.team.filter((p) => !p.manager).map((p) => `<a href="#/team" class="face">${avatar(m, p.id, 36)}<b>${esc(first(p))}</b><span class="state-${p.state}">${p.state === "away" ? "On leave" : p.label}</span></a>`).join("")}</div>
        </section>
      </div>`;
  };

  const ONLY = {
    blocked: ["Blocked work", (i) => i.status === "blocked"],
    noowner: ["No owner", (i) => !i.owner],
    decisions: ["Waiting on your decision", (i) => i.asksManager]
  };
  V.feed = (m, ui, q) => {
    const band = q.get("band"), only = ONLY[q.get("only")], source = q.get("source"), owner = q.get("owner");
    let list = m.active;
    if (only) list = list.filter(only[1]);
    if (source) list = list.filter((i) => i.source === source);
    if (owner) list = list.filter((i) => (owner === "none" ? !i.owner : i.owner === owner));
    const link = (patch) => {
      const p = new URLSearchParams(q);
      Object.entries(patch).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
      return "#/feed" + (String(p) ? "?" + p : "");
    };
    const chip = (label, href, on) => `<a class="filter${on ? " on" : ""}" href="${href}" ${on ? 'aria-current="true"' : ""}>${label}</a>`;
    const select = (name, label, options, value) => `<label class="select">${label}<select data-filter="${name}"><option value="">All</option>${options.map(([v, t]) => `<option value="${v}"${v === value ? " selected" : ""}>${esc(t)}</option>`).join("")}</select></label>`;
    const groups = E.BANDS.filter((b) => !band || b.id === band).map((b) => {
      const inBand = list.filter((i) => i.band === b.id);
      if (!inBand.length) return band ? empty("check", `Nothing in ${b.label}`, "This group is clear.", '<a class="btn" href="#/feed">Show all work</a>') : "";
      return `<section class="group"><h2 class="group-h">${bandChip(b.id)}<span>${b.hint}</span><b>${inBand.length}</b></h2>${inBand.map((i) => row(m, i)).join("")}</section>`;
    }).join("");
    return head("Priority feed", `${only ? only[0] + " · " : ""}Ranked by fixed rules. Every item says why. <span class="keys"><kbd>J</kbd><kbd>K</kbd> move <kbd>E</kbd> done <kbd>S</kbd> snooze <kbd>A</kbd> assign</span>`) +
      `<div class="filters">
        <div class="seg-group">${chip("All", link({ band: "", only: "" }), !band && !only)}${E.BANDS.map((b) => chip(`${b.label} <b>${m.bands[b.id].length}</b>`, link({ band: b.id, only: "" }), band === b.id)).join("")}</div>
        ${select("source", "Source", D.sources.map((s) => [s, s]), source)}
        ${select("owner", "Owner", [["none", "No owner"]].concat(D.people.map((p) => [p.id, p.name])), owner)}
        ${only || band || source || owner ? '<a class="link" href="#/feed">Clear filters</a>' : ""}
      </div>` +
      (groups || empty("search", "Nothing matches these filters", "Try removing one.", '<a class="btn btn-primary" href="#/feed">Clear filters</a>'));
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
    return `<a class="link back" href="#/feed">← Priority feed</a>` +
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

  V.team = (m) => head("Team", "Who is stuck, who has room, and who others are waiting on.") +
    `<div class="grid">${m.team.map((p) => `<article class="card person">
      <div class="person-top">${avatar(m, p.id, 44)}<div><h2>${esc(p.name)}</h2><p class="muted">${p.role}</p></div><span class="chip state-chip state-${p.state}">${esc(p.label)}</span></div>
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
        ${ui.log.findIndex((x) => x.id === e.id) === n ? `<button class="btn" data-act="undo" data-n="${n}">Undo</button>` : ""}</li>`).join("")}</ol></section>`
      : empty("activity", "No changes yet", "Assign, finish or snooze something and it shows up here.", '<a class="btn btn-primary" href="#/feed">Go to the priority feed</a>'));

  V.help = () => head("How ranking works", "Points are added up. The total decides the group. AI never changes the order.") +
    `<div class="tiles tiles-3">${E.BANDS.map((b) => `<div class="tile tone-${b.id === "now" ? "now" : b.id === "next" ? "next" : "later"}"><span class="tile-n">${b.label}</span><span class="tile-l">${b.min ? b.min + " points or more" : "Under 30 points"}</span><span class="tile-h">${b.hint}</span></div>`).join("")}</div>
    <div class="split split-even">
      <section class="card"><h2>The points</h2><ul class="why">${Object.values(E.RULES).map((r) => `<li><span>${r.label}</span><b>+${r.points}</b></li>`).join("")}</ul></section>
      <section class="card"><h2>What the AI does, and does not do</h2>
        <p>The AI reads the top items and writes a short morning summary. Each sentence must name real items, and the app checks that before showing it. If the check fails or the AI is unreachable, you see a summary built from the rules.</p>
        <p>It never ranks, assigns, closes or messages anyone. Those are your own clicks, and each has Undo.</p>
        <h2>About the data</h2><p>Kiteline, its team and every message are made up. No real Slack, Jira, GitHub or Email is connected.</p></section>
    </div>`;

  V.notFound = (title, text) => `<h1 id="title" tabindex="-1" class="sr-only">${esc(title)}</h1>` + empty("warn", title, text, '<a class="btn btn-primary" href="#/">Back to Today</a>');
})();
