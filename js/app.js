/* The frame: screens by address (#/...), the actions, saving, the summary request and keyboard shortcuts. */
(function () {
  const E = window.WR_ENGINE, D = window.WR_DATA, V = window.WR_VIEWS, esc = V.esc;
  const $ = (s, root) => (root || document).querySelector(s);
  const STORE = "workradar.v1";

  // Saved in this browser only. If storage is blocked, the app still works for this visit.
  let saved = { changes: {}, log: [], theme: "light" };
  try { Object.assign(saved, JSON.parse(localStorage.getItem(STORE)) || {}); } catch (e) {}
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(saved)); } catch (e) {} };

  const ui = { whatIf: "", skipped: [], drawer: null, demo: "normal", search: { q: "", source: "", owner: "", status: "" }, summary: { status: "idle", lines: [] }, sel: -1, get log() { return saved.log; } };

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
    const banner = ui.demo === "syncfail"
      ? `<div class="banner banner-warn" role="alert">${V.icon("warn")}<span><b>GitHub did not sync.</b> Its items are from 8:15 am and may be out of date.</span><button class="btn" data-act="retry">Try again</button></div>` : "";
    const view = SCREENS[r.name];
    $("#main").innerHTML = banner + (view ? V[view](m, ui, r.q, r.id) : V.notFound("We can't find that page", "The address may be mistyped."));
    document.querySelectorAll('[data-act="demo"]').forEach((b) => b.setAttribute("aria-pressed", b.dataset.id === ui.demo));
    drawDrawer(m);
    $("#sources").innerHTML = "<p>Sources</p>" + D.sources.map((s) => `<a class="src-${s}" href="#/feed?source=${s}">${V.icon(s, 16)}<span>${s}</span><b>${m.all.filter((i) => i.source === s && i.status !== "done" && !i.snoozed).length}</b></a>`).join("");
    const launch = m.all.filter((i) => i.launch), rank = { done: 0, blocked: 1 };
    $("#launch").innerHTML = `<a href="#/feed?tab=blocked"><b>${D.launch.name} · ${D.launch.label}</b><span>${m.launch.done} of ${m.launch.total} tasks done</span>
      <span class="segs">${launch.slice().sort((a, b) => (rank[a.status] ?? 2) - (rank[b.status] ?? 2)).map((i) => `<i class="seg-${i.status}"></i>`).join("")}</span>
      <span class="who">${m.blocked.map((i) => `<span class="av" style="--s:22px;background:${m.people[i.owner] ? m.people[i.owner].color : "#666"}">${m.people[i.owner] ? m.people[i.owner].name[0] : "?"}</span>`).join("")}<small>${m.launch.blocked} blocked</small></span></a>`;
    document.body.dataset.screen = r.name || "today";
    const title = $("#title");
    document.title = (title ? title.textContent : "Today") + " · Work Radar";
    if (moved) { ui.sel = -1; window.scrollTo(0, 0); if (title && r.name !== "search") title.focus({ preventScroll: true }); if (r.name === "search") $("#q").focus(); }
    else if (focusKey) { const el = $(`[data-key="${focusKey}"]`); if (el) el.focus({ preventScroll: true }); }
    select();
    if (r.name === "" && ui.summary.status === "idle") askAI(false);
  }

  const hasPane = () => innerWidth >= 1200 && ["feed", "needs"].includes(route().name) && !!$(".pane");
  function drawDrawer(m) {
    const el = $("#drawer");
    el.hidden = !(ui.drawer && m.byId[ui.drawer]) || hasPane();
    if (!el.hidden) el.innerHTML = V.drawer(m, ui.drawer);
  }

  /* ---------- AI summary ---------- */
  function paintSummary() { const el = $("#summary"); if (el) el.outerHTML = V.summaryCard(model(), ui.summary); }
  const signature = () => model().active.map((i) => i.id + i.owner + i.status).join("|");
  async function askAI(refresh) {
    if (ui.summary.status === "loading") return;
    if (ui.demo !== "normal") { ui.summary = { status: ui.demo === "noai" ? "backup" : "rules", lines: [] }; return paintSummary(); }
    if (!location.protocol.startsWith("http")) { ui.summary = { status: "backup", lines: [] }; return paintSummary(); }
    ui.summary = { status: "loading", lines: [] }; paintSummary();
    try {
      const res = await fetch("api/summary", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ changes: saved.changes, refresh }), signal: AbortSignal.timeout(28000) });
      if (!res.ok) throw new Error(res.status);
      const lines = E.checkSummary(await res.json(), model().active.map((i) => i.id));
      if (!lines) throw new Error("bad answer");
      ui.summary = { status: "ai", lines, sig: signature() };
    } catch (e) {
      ui.summary = { status: "backup", lines: [] };
    }
    paintSummary();
  }

  /* ---------- Actions, each with undo ---------- */
  function change(id, patch, text) {
    const before = saved.changes[id] ? Object.assign({}, saved.changes[id]) : null;
    saved.changes[id] = Object.assign({}, saved.changes[id], patch);
    saved.log.unshift({ id, text, at: Date.now(), before });
    saved.log = saved.log.slice(0, 50);
    if (ui.summary.status === "ai") ui.summary.stale = signature() !== ui.summary.sig;
    save(); closeMenu(); render();
    const entry = saved.log[0];
    toast(text + " · " + id, () => undo(saved.log.indexOf(entry)));
  }
  function undo(n) {
    const e = saved.log[n];
    if (!e) return;
    if (e.before) saved.changes[e.id] = e.before; else delete saved.changes[e.id];
    saved.log.splice(n, 1);
    save(); render(); toast("Undone · " + e.id);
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
    reset: () => { saved.changes = {}; saved.log = []; ui.summary = { status: "idle", lines: [] }; save(); render(); toast("Demo reset to the start"); },
    step: (b) => change(b.dataset.id, { owner: b.dataset.who }, "Assigned to " + D.people.find((p) => p.id === b.dataset.who).name),
    "apply-plan": () => E.plan(model()).forEach((s) => change(s.id, { owner: s.owner }, "Assigned to " + D.people.find((p) => p.id === s.owner).name)),
    demo: (b) => { ui.demo = b.dataset.id; ui.summary = { status: "idle", lines: [] }; render(); },
    whatif: (b) => { ui.whatIf = b.dataset.id; render(); },
    skip: (b) => { ui.skipped.push(b.dataset.id); render(); },
    "restart-focus": () => { ui.skipped = []; render(); },
    "close-drawer": () => { ui.drawer = null; drawDrawer(model()); },
    retry: () => { ui.demo = "normal"; ui.summary = { status: "idle", lines: [] }; render(); toast("GitHub synced"); },
    summary: () => askAI(true),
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
    if (e.key === "Escape") { if ($("#menu").hidden && ui.drawer) ACT["close-drawer"](); return closeMenu(true); }
    if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || !$("#menu").hidden) return;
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

  window.addEventListener("hashchange", () => { ui.drawer = null; closeMenu(); render(true); });
  window.addEventListener("scroll", () => closeMenu(), { passive: true });
  // Bring snoozed items back when their time arrives.
  setInterval(() => { if ($("#menu").hidden && !/^(INPUT|SELECT)$/.test(document.activeElement.tagName) && Object.values(saved.changes).some((c) => c.snoozeUntil && Math.abs(c.snoozeUntil - Date.now()) < 60000)) render(); }, 30000);

  document.documentElement.dataset.theme = saved.theme;
  render(true);
})();
