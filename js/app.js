/* The frame: screens by address (#/...), the actions, saving and keyboard shortcuts. */
(function () {
  const E = window.WR_ENGINE, D = window.WR_DATA, V = window.WR_VIEWS, esc = V.esc;
  const $ = (s, root) => (root || document).querySelector(s);
  const STORE = "workradar.v3";

  // Saved in this browser only. If storage is blocked, the app still works for this visit.
  let saved = { changes: {}, log: [], theme: "light" };
  try { Object.assign(saved, JSON.parse(localStorage.getItem(STORE)) || {}); } catch (e) {}
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(saved)); } catch (e) {} };

  const ui = { tab: "priorities", whatIf: "", skipped: [], drawer: null, demo: "normal", search: { q: "", source: "", owner: "", status: "" }, summary: { status: "idle", lines: [] }, sel: -1, get log() { return saved.log; } };

  // What the screens are showing, including a previewed state.
  function changesNow() {
    let changes = saved.changes;
    if (ui.demo === "clear") changes = Object.fromEntries(D.items.map((i) => [i.id, Object.assign({}, saved.changes[i.id], { status: "done", doneAt: (saved.changes[i.id] || {}).doneAt || D.now })]));
    return changes;
  }
  const model = () => E.build(D, changesNow(), Date.now());

  /* ---------- Routing ---------- */
  const NAV = [["", "Today", "today"], ["feed", "Priority feed", "feed"], ["needs", "Needs you", "bell"], ["search", "Search", "search"], ["team", "Team", "team"],
    ["done", "Done & snoozed", "done"], ["activity", "Activity", "activity"], ["help", "How ranking works", "help"]];
  function route() {
    const [path, query] = location.hash.replace(/^#\/?/, "").split("?");
    const [name, id] = path.split("/");
    return { name: name || "", id: id ? decodeURIComponent(id) : null, q: new URLSearchParams(query || "") };
  }
  window.WR_CHANGES = changesNow;
  const SCREENS = { needs: "needs", focus: "focus", "": "dashboard", feed: "feed", search: "search", item: "item", team: "team", done: "done", activity: "activity", help: "help" };

  function render(moved) {
    const r = route(), m = model();
    const focusKey = document.activeElement && document.activeElement.dataset.key;
    const counts = { needs: m.active.filter((i) => i.asksManager || (!i.owner && i.band === "now")).length, feed: m.active.length, done: m.done.length + m.snoozed.length };
    $("#nav").innerHTML = NAV.map(([path, label, ic]) => {
      const on = r.name === path || (r.name === "item" && path === "feed");
      return `<a href="#/${path}" ${on ? 'aria-current="page"' : ""}>${V.icon(ic)}<span>${label}</span>${counts[path] != null ? `<b>${counts[path]}</b>` : ""}</a>`;
    }).join("");
    paintTabbar(r, m, counts);
    const banner = ui.demo === "syncfail"
      ? `<div class="banner banner-warn" role="alert">${V.icon("warn")}<span><b>GitHub did not sync.</b> Its items are from 8:15 am and may be out of date.</span><button class="btn" data-act="retry">Try again</button></div>` : "";
    ui.game = game(m);
    const view = SCREENS[r.name];
    shown = screenKey();
    const open = [...document.querySelectorAll("#main details[open]")].map((el) => el.className);
    $("#main").innerHTML = banner + (view ? V[view](m, ui, r.q, r.id) : V.notFound("We can't find that page", "The address may be mistyped."));
    open.forEach((c) => { const el = $("#main details." + c); if (el) el.open = true; });
    document.querySelectorAll('[data-act="demo"]').forEach((b) => b.setAttribute("aria-pressed", b.dataset.id === ui.demo));
    drawDrawer(m);
    $("#sources").innerHTML = "<p>Sources</p>" + D.sources.map((s) => `<a class="src-${s}" href="#/feed?source=${s}">${V.icon(s, 16)}<span>${s}</span><b>${m.all.filter((i) => i.source === s && i.status !== "done" && !i.snoozed).length}</b></a>`).join("");
    const launch = m.all.filter((i) => i.launch), rank = { done: 0, blocked: 1 };
    $("#launch").innerHTML = `<a href="#/feed?tab=blocked"><b>${D.launch.name} · ${D.launch.label}</b><span>${m.launch.done} of ${m.launch.total} tasks done</span>
      <span class="segs">${launch.slice().sort((a, b) => (rank[a.status] ?? 2) - (rank[b.status] ?? 2)).map((i) => `<i class="seg-${i.status}"></i>`).join("")}</span>
      <span class="who">${m.blocked.map((i) => `<span class="av" style="--s:22px;background:${m.people[i.owner] ? m.people[i.owner].color : "#666"}">${m.people[i.owner] ? m.people[i.owner].name[0] : "?"}</span>`).join("")}<small>${m.launch.blocked} blocked</small></span></a>`;
    $("#main").classList.toggle("enter", !!moved);
    $("#level").innerHTML = `<span class="lvl"><small>LV</small>${ui.game.level}</span><span><b>${ui.game.title}</b><span class="xpbar"><i style="width:${ui.game.pct}%"></i></span></span>`;
    document.body.dataset.screen = r.name || "today";
    const title = $("#title");
    document.title = (title ? title.textContent : "Today") + " · Work Radar";
    if (moved) { ui.sel = -1; window.scrollTo(0, 0); if (title && r.name !== "search") title.focus({ preventScroll: true }); if (r.name === "search") $("#q").focus(); }
    else if (focusKey) { const el = $(`[data-key="${focusKey}"]`); if (el) el.focus({ preventScroll: true }); }
    select();
    if (r.name === "" && ui.summary.status === "idle") askAI(false);
  }

  /* ---------- Morning summary: AI-written and checked, or written by the rules ---------- */
  // One AI result is kept per day in this browser, so the free quota is not used up.
  const S = window.WR_SUMMARY;
  const dayKey = () => new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10);
  const paintSummary = () => { const el = $("#summary"); if (el) el.outerHTML = V.summaryCard(model(), ui.summary); };
  const useRules = (why) => { ui.summary = { status: "rules", lines: [], why }; paintSummary(); };
  async function askAI(refresh) {
    if (ui.summary.status === "loading") return;
    if (ui.demo !== "normal") return useRules("");
    const m = model(), ctx = S.context(m, D);
    const kept = saved.summary;
    if (!refresh && kept && kept.day === dayKey()) {
      const lines = S.checkSummary({ lines: kept.lines }, ctx);       // check again, in case the rules changed
      if (lines) { ui.summary = { status: "ai", lines, sig: kept.sig }; return paintSummary(); }
    }
    if (!location.protocol.startsWith("http")) return useRules("The AI is not available when the file is opened directly, so this one is written by the rules.");
    ui.summary = { status: "loading", lines: [] }; paintSummary();
    try {
      const res = await fetch("api/summary", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ changes: saved.changes }), signal: AbortSignal.timeout(28000) });
      if (!res.ok) throw new Error(res.status);
      const lines = S.checkSummary(await res.json(), ctx);
      if (!lines) throw new Error("bad answer");
      saved.summary = { day: dayKey(), lines, sig: V.summarySig(m) }; save();
      ui.summary = { status: "ai", lines, sig: saved.summary.sig };
      paintSummary();
    } catch (e) {
      useRules("The AI summary is unavailable right now, so this one is written by the rules.");
    }
  }

  /* Phone: five main tabs, and a "More" sheet for the rest. */
  const MAIN = ["", "feed", "needs", "search"];
  function paintTabbar(r, m, counts) {
    const tab = ([path, label, ic]) => {
      const on = r.name === path || (r.name === "item" && path === "feed");
      return `<a href="#/${path}" ${on ? 'aria-current="page"' : ""}>${V.icon(ic, 22)}<span>${label}</span>${counts[path] ? `<b>${counts[path]}</b>` : ""}</a>`;
    };
    const moreOn = !MAIN.includes(r.name) && r.name !== "item";
    $("#tabbar").innerHTML = NAV.filter((n) => MAIN.includes(n[0])).map((n) => tab(n[0] === "feed" ? ["feed", "Feed", "feed"] : n)).join("")
      + `<button type="button" data-act="more" ${moreOn ? 'aria-current="page"' : ""} aria-haspopup="dialog">${V.icon("more", 22)}<span>More</span></button>`;
    const rest = NAV.filter((n) => !MAIN.includes(n[0]));
    $(".more-sheet").innerHTML = `<i class="grab"></i><h2>More</h2>
      <div class="more-list">${rest.map(([path, label, ic]) => `<a href="#/${path}" ${r.name === path ? 'aria-current="page"' : ""}>${V.icon(ic, 20)}<span>${label}</span>${counts[path] != null ? `<b>${counts[path]}</b>` : ""}</a>`).join("")}</div>
      <p class="more-h">Sources</p>
      <div class="more-src">${D.sources.map((s) => `<a href="#/feed?source=${s}">${V.icon(s, 16)}<span>${s}</span><b>${m.all.filter((i) => i.source === s && i.status !== "done" && !i.snoozed).length}</b></a>`).join("")}</div>
      <p class="more-h">Preview a state</p>
      <div class="more-states">${[["normal", "Normal"], ["syncfail", "Sync error"], ["clear", "All done"]].map(([id, t]) => `<button type="button" data-act="demo" data-id="${id}" aria-pressed="${ui.demo === id}">${t}</button>`).join("")}</div>
      <div class="more-foot"><button type="button" data-act="theme">${V.icon("moon", 16)}Light / dark</button><button type="button" data-act="tour">Quick tour</button><button type="button" data-act="reset">Reset demo</button></div>`;
  }
  const closeMore = () => { const el = $("#more"); if (!el.hidden) { el.hidden = true; document.body.classList.remove("no-scroll"); } };

  const hasPane = () => innerWidth >= 1200 && ["feed", "needs"].includes(route().name) && !!$(".pane");
  function drawDrawer(m) {
    const el = $("#drawer");
    el.hidden = !(ui.drawer && m.byId[ui.drawer]) || hasPane();
    if (!el.hidden) el.innerHTML = V.drawer(m, ui.drawer);
  }

  let shown = null, steps = 0, tourStep = 0;
  const screenKey = () => { const r = route(); return r.name + "/" + (r.id || ""); };

  /* ---------- A short first-time tour ---------- */
  const TOUR = [
    ["See the risk", "The headline and health score say how today looks. On the radar, closer to the centre means more urgent."],
    ["Fix the big things", "The recovery plan suggests who should take what, and shows the effect before you agree."],
    ["Clear the rest", "Open the priority feed. Every item says why it is there. Assign, finish, snooze or copy a message. Everything has Undo."]
  ];
  function paintTour() {
    const [title, text] = TOUR[tourStep], last = tourStep === TOUR.length - 1;
    $("#tour").innerHTML = `<p class="muted">${tourStep + 1} of ${TOUR.length}</p><h2>${title}</h2><p>${text}</p>
      <div><button class="btn" data-act="tour-end">Skip</button><button class="btn btn-primary" data-act="${last ? "tour-end" : "tour-next"}" autofocus>${last ? "Start" : "Next"}</button></div>`;
  }
  function startTour() { tourStep = 0; paintTour(); if (!$("#tour").open) $("#tour").showModal(); }

  /* ---------- The game layer: XP, levels, quests, badges. Built only from what you did. ---------- */
  const XP = { done: 30, urgent: 20, unblock: 25, assign: 15, plan: 50, snooze: 5 };
  const TITLES = ["Rookie", "Firefighter", "Unblocker", "Launch captain", "Radar legend"];
  const BADGES = [
    ["first", "🎯", "First move", "Make any change"],
    ["freed", "🔓", "Unblocker", "Finish something others wait on"],
    ["planner", "🧭", "Strategist", "Apply the recovery plan"],
    ["clear", "🏆", "Clear skies", "Empty the Now list"],
    ["combo", "🔥", "On a roll", "Three actions within five minutes"]
  ];
  function points(e) {
    const t = e.text;
    if (t.startsWith("Recovery plan")) return XP.plan;
    if (t.startsWith("Marked done")) return XP.done + (e.urgent ? XP.urgent : 0) + (t.includes("unblocked") ? XP.unblock : 0);
    if (t.startsWith("Assigned")) return XP.assign + (e.urgent ? XP.urgent : 0);
    if (t.startsWith("Snoozed")) return XP.snooze;
    return 0;
  }
  function game(m) {
    const log = saved.log, xp = log.reduce((n, e) => n + points(e), 0);
    const level = Math.floor(xp / 100) + 1;
    let streak = log.length ? 1 : 0;
    for (let i = 1; i < log.length && log[i - 1].at - log[i].at < 300000; i++) streak++;
    const got = saved.badges || [];
    return {
      xp, level, pct: xp % 100, toNext: 100 - (xp % 100), streak, title: TITLES[Math.min(level - 1, TITLES.length - 1)],
      quests: [
        { label: "Give every urgent item an owner", xp: 40, done: !m.bands.now.some((i) => !i.owner) },
        { label: "Unblock a teammate", xp: 25, done: log.some((e) => e.text.includes("unblocked")) },
        { label: "Clear the Now list", xp: 100, done: m.bands.now.length === 0 }
      ],
      badges: BADGES.map(([id, icon, name, how]) => ({ id, icon, name, how, got: got.includes(id) }))
    };
  }
  function award(m, before) {
    const g = game(m), got = saved.badges = saved.badges || [];
    const earn = (id) => { if (got.includes(id)) return; got.push(id); const b = BADGES.find((x) => x[0] === id); setTimeout(() => cheer(`${b[1]} Badge unlocked: ${b[2]}`), 1600); burst(60); };
    if (saved.log.length) earn("first");
    if (saved.log.some((e) => e.text.includes("unblocked"))) earn("freed");
    if (saved.log.some((e) => e.text.startsWith("Recovery plan"))) earn("planner");
    if (!m.bands.now.length) earn("clear");
    if (g.streak >= 3) earn("combo");
    if (g.level > before.level) setTimeout(() => cheer(`⭐ Level up! You are now level ${g.level}: ${g.title}`), 800);
    save();
  }
  // Confetti, made of small coloured pieces. Skipped when the person prefers less motion.
  function burst(n) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = document.createElement("div");
    box.className = "confetti";
    const colours = ["#2563EB", "#3B82F6", "#22C55E", "#F59E0B", "#EF4444", "#A855F7"];
    for (let i = 0; i < n; i++) {
      const p = document.createElement("i");
      p.style.cssText = `--x:${(Math.random() * 2 - 1) * 46}vw;--y:${-30 - Math.random() * 50}vh;--r:${Math.random() * 720}deg;--d:${0.9 + Math.random() * 0.8}s;background:${colours[i % colours.length]};left:${50 + (Math.random() * 10 - 5)}%`;
      box.appendChild(p);
    }
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 1900);
  }
  function floatXP(n) {
    if (!n) return;
    const el = document.createElement("div");
    el.className = "xp-float"; el.textContent = "+" + n + " XP";
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1300);
  }

  /* ---------- Actions, each with undo ---------- */
  function change(id, patch, text) { changeMany([{ id, patch }], text); }
  function changeMany(list, text) {
    const group = list.map(({ id, patch }) => {
      const before = saved.changes[id] ? Object.assign({}, saved.changes[id]) : null;
      saved.changes[id] = Object.assign({}, saved.changes[id], patch);
      return { id, before };
    });
    const id = group[0].id;
    const m0 = model(), before = game(m0);
    const urgent = group.some((g) => m0.byId[g.id] && m0.byId[g.id].band === "now");
    saved.log.unshift({ id, group, text, at: Date.now(), urgent });
    saved.log = saved.log.slice(0, 50);
    const m1 = model();
    award(m1, before);
    save(); closeMenu(); render();
    floatXP(points(saved.log[0]));
    if (urgent && text.startsWith("Marked done")) burst(m1.bands.now.length ? 40 : 140);
    const entry = saved.log[0];
    toast(text + " · " + id, () => undo(saved.log.indexOf(entry)));
  }
  function undo(n) {
    const e = saved.log[n];
    if (!e) return;
    (e.group || [{ id: e.id, before: e.before }]).forEach((g) => { if (g.before) saved.changes[g.id] = g.before; else delete saved.changes[g.id]; });
    saved.log.splice(n, 1);
    save(); render(); toast("Undone · " + e.id);
  }

  // Celebrations get their own spot at the top, so they never push away an Undo button.
  let cheerTimer;
  function cheer(text) {
    const c = $("#cheer");
    c.textContent = text; c.classList.add("show");
    clearTimeout(cheerTimer); cheerTimer = setTimeout(() => c.classList.remove("show"), 3200);
  }
  let toastTimer;
  function toast(text, onUndo) {
    const t = $("#toast");
    t.innerHTML = `<span>${esc(text)}</span>${onUndo ? '<button type="button">Undo</button>' : ""}`;
    t.classList.add("show");
    if (onUndo) t.querySelector("button").onclick = () => { t.classList.remove("show"); onUndo(); };
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 6000);
  }

  /* ---------- Small menus for Assign and Snooze ---------- */
  let opener = null;
  function closeMenu(refocus) { const m = $("#menu"); if (!m.hidden && refocus && opener) opener.focus(); m.hidden = true; }
  function openMenu(button, kind, id) {
    const m = model(), el = $("#menu");
    opener = button;
    if (kind === "assign") {
      el.innerHTML = `<p>Assign ${esc(id)} to</p>` + m.team.map((p) => `<button role="menuitem" data-act="pick" data-id="${id}" data-who="${p.id}">
        <span class="av" style="--s:24px;background:${p.color}">${p.name[0]}</span><span>${esc(p.name)}<small>${p.away ? esc(p.away) : p.open.length ? p.open.length + " open" : "Has room"}</small></span>${m.byId[id].owner === p.id ? "✓" : ""}</button>`).join("");
    } else {
      el.innerHTML = `<p>Snooze ${esc(id)} until</p>` + [["1h", "In 1 hour"], ["tomorrow", "Tomorrow, 9 am"], ["monday", "Monday, 9 am"]]
        .map(([k, t]) => `<button role="menuitem" data-act="sleep" data-id="${id}" data-for="${k}">${V.icon("snooze", 16)}<span>${t}</span></button>`).join("");
    }
    el.hidden = false;
    const r = button.getBoundingClientRect();
    el.style.left = Math.max(8, Math.min(r.left, innerWidth - el.offsetWidth - 8)) + "px";
    el.style.top = Math.max(8, r.bottom + el.offsetHeight + 8 > innerHeight ? r.top - el.offsetHeight - 6 : r.bottom + 6) + "px";
    el.querySelector("button").focus();
  }
  function wakeTime(kind) {
    if (kind === "1h") return Date.now() + 3600000;
    const ist = new Date(Date.now() + 5.5 * 3600000);
    const days = kind === "tomorrow" ? 1 : (8 - ist.getUTCDay()) % 7 || 7;
    return Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() + days, 3, 30); // 9:00 India time
  }

  const ACT = {
    assign: (b) => openMenu(b, "assign", b.dataset.id),
    snooze: (b) => openMenu(b, "snooze", b.dataset.id),
    pick: (b) => {
      const p = D.people.find((x) => x.id === b.dataset.who);
      change(b.dataset.id, { owner: p.id }, `Assigned to ${p.name}${p.away ? " (" + p.away.toLowerCase() + ")" : ""}`);
    },
    sleep: (b) => change(b.dataset.id, { snoozeUntil: wakeTime(b.dataset.for) }, "Snoozed"),
    wake: (b) => change(b.dataset.id, { snoozeUntil: null }, "Woken"),
    done: (b) => {
      const freed = (model().waiting[b.dataset.id] || []).map((i) => i.id);
      change(b.dataset.id, { status: "done", doneAt: new Date().toISOString(), snoozeUntil: null }, "Marked done" + (freed.length ? `, ${freed.join(", ")} unblocked` : ""));
    },
    reopen: (b) => change(b.dataset.id, { status: "todo", doneAt: null }, "Reopened"),
    undo: (b) => undo(+b.dataset.n),
    reset: () => { closeMore(); saved.changes = {}; saved.log = []; saved.badges = []; saved.summary = null; ui.summary = { status: "idle", lines: [] }; save(); render(); toast("Demo reset to the start"); },
    step: (b) => change(b.dataset.id, { owner: b.dataset.who }, "Assigned to " + D.people.find((p) => p.id === b.dataset.who).name),
    "apply-plan": () => { const steps = E.plan(model()); if (steps.length) changeMany(steps.map((s) => ({ id: s.id, patch: { owner: s.owner } })), `Recovery plan applied, ${steps.length} moves`); },
    nudge: async (b) => {
      const m = model(), msg = E.nudge(m, m.byId[b.dataset.id]);
      try { await navigator.clipboard.writeText(msg.text); toast(`Message to ${msg.to} copied. Paste it in Slack or email.`); }
      catch (e) { window.prompt("Copy your message:", msg.text); }
    },
    back: () => { if (steps > 0) history.back(); else location.hash = "#/feed"; },
    tour: () => { closeMore(); startTour(); },
    more: () => { $("#more").hidden = false; document.body.classList.add("no-scroll"); $(".more-list a, .more-sheet button").focus(); },
    "more-close": closeMore,
    "tour-next": () => { tourStep++; paintTour(); },
    "tour-end": () => $("#tour").close(),
    demo: (b) => { ui.demo = b.dataset.id; ui.summary = { status: "idle", lines: [] }; closeMore(); render(); },
    summary: () => askAI(true),
    tab: (b) => { ui.tab = b.dataset.id; render(); },
    whatif: (b) => { ui.whatIf = b.dataset.id; render(); },
    skip: (b) => { ui.skipped.push(b.dataset.id); render(); },
    "restart-focus": () => { ui.skipped = []; render(); },
    "close-drawer": () => { ui.drawer = null; drawDrawer(model()); },
    retry: () => { ui.demo = "normal"; ui.summary = { status: "idle", lines: [] }; render(); toast("GitHub synced"); },
    standup: async () => {
      const text = E.standupText(model());
      try { await navigator.clipboard.writeText(text); toast("Standup update copied"); }
      catch (e) { window.prompt("Copy your standup update:", text); }
    },
    "clear-search": () => { ui.search = { q: "", source: "", owner: "", status: "" }; render(); $("#q").focus(); },
    suggest: (b) => { ui.search.q = b.dataset.q; render(); $("#q").focus(); },
    theme: () => { saved.theme = saved.theme === "dark" ? "light" : "dark"; document.documentElement.dataset.theme = saved.theme; save(); }
  };

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    // In the lists, a click on an item opens the side panel instead of leaving the page.
    const card = e.target.closest("#main [data-row]");
    if (card && !b && !e.ctrlKey && !e.metaKey && innerWidth > 760) { e.preventDefault(); ui.drawer = card.dataset.row; if (hasPane()) render(); else drawDrawer(model()); return; }
    if (!e.target.closest("#menu") && !(b && /^(assign|snooze)$/.test(b.dataset.act))) closeMenu();
    if (b && ACT[b.dataset.act]) ACT[b.dataset.act](b);
  });
  document.addEventListener("input", (e) => {
    if (e.target.id !== "q") return;
    ui.search.q = e.target.value;
    $("#results").innerHTML = V.searchResults(model(), ui.search);
  });
  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset.search) { ui.search[t.dataset.search] = t.value; $("#results").innerHTML = V.searchResults(model(), ui.search); }
    else if (t.dataset.filter) {
      const q = route().q;
      t.value ? q.set(t.dataset.filter, t.value) : q.delete(t.dataset.filter);
      location.hash = "#/feed" + (String(q) ? "?" + q : "");
    }
  });

  /* ---------- Keyboard ---------- */
  function select() { document.querySelectorAll("[data-row]").forEach((el, n) => el.classList.toggle("sel", n === ui.sel)); }
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); location.hash = "#/search"; const q = $("#q"); if (q) q.focus(); return; }
    if (e.key === "Enter" && e.target.id === "q") { const first = $("#results [data-row]"); if (first) location.hash = "#/item/" + first.dataset.row; return; }
    if (e.key === "Escape") { closeMore(); if ($("#menu").hidden && ui.drawer) ACT["close-drawer"](); return closeMenu(true); }
    if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || !$("#menu").hidden) return;
    if (e.key === "?") return startTour();
    if (e.key === "z" && saved.log.length) return undo(0);
    if (e.key === "/") { e.preventDefault(); location.hash = "#/search"; return; }
    if (route().name !== "feed") return;
    const rows = [...document.querySelectorAll("[data-row]")];
    if (e.key === "j" || e.key === "k") {
      ui.sel = Math.max(0, Math.min(rows.length - 1, ui.sel + (e.key === "j" ? 1 : -1)));
      select(); if (rows[ui.sel]) rows[ui.sel].scrollIntoView({ block: "nearest" });
      return;
    }
    const row = rows[ui.sel];
    if (!row) return;
    if (e.key === "Enter" && !e.target.closest("a,button")) location.hash = "#/item/" + row.dataset.row;
    const map = { e: "done", s: "snooze", a: "assign" };
    if (map[e.key]) { e.preventDefault(); const b = row.querySelector(`[data-act="${map[e.key]}"]`); if (b) ACT[map[e.key]](b); }
  });

  window.addEventListener("hashchange", () => {
    steps++; closeMenu(); closeMore();
    const moved = screenKey() !== shown;
    if (moved) ui.drawer = null;
    render(moved);
  });
  // Another tab changed something: show it here too.
  window.addEventListener("storage", (e) => { if (e.key === STORE && e.newValue) { saved = JSON.parse(e.newValue); render(); } });
  window.addEventListener("scroll", () => closeMenu(), { passive: true });
  // Bring snoozed items back when their time arrives.
  setInterval(() => { if ($("#menu").hidden && !/^(INPUT|SELECT)$/.test(document.activeElement.tagName) && Object.values(saved.changes).some((c) => c.snoozeUntil && Math.abs(c.snoozeUntil - Date.now()) < 60000)) render(); }, 30000);

  document.documentElement.dataset.theme = saved.theme;
  render(true);
  $("#tour").addEventListener("close", () => { saved.seenTour = true; save(); });
  if (!saved.seenTour && !route().name) startTour();
})();
