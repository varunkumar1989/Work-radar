"""Screen-recorded walkthrough of the live Work Radar, with a visible cursor and the 'Andrew' voice from the first video.
Free tools only: Edge text-to-speech, Playwright screen recording, ffmpeg."""
import asyncio, os, sys, time, json, subprocess, shutil, base64
import edge_tts
from playwright.sync_api import sync_playwright
from script import DESK, PHONE, END
U = sys.argv[1] if len(sys.argv) > 1 else "https://work-radar-jxzu.vercel.app/work-radar-v2/"
VOICE, RATE = "en-US-AndrewNeural", "-4%"
for d in ("audio", "rec", "parts"): os.makedirs(d, exist_ok=True)
def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]).decode())
async def tts():
    for key, text in DESK + PHONE + END:
        p = f"audio/{key}.mp3"
        if not os.path.exists(p): await edge_tts.Communicate(text, VOICE, rate=RATE).save(p)
asyncio.run(tts())
D = {k: dur(f"audio/{k}.mp3") for k, _ in DESK + PHONE + END}

CURSOR = """
(() => {
  const add = () => {
    if (document.getElementById('__cur')) return;
    const c = document.createElement('div'); c.id = '__cur';
    c.innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24"><path d="M4 2l15 9-6.5 1.6L9 19z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    c.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;transform:translate(-100px,-100px);transition:transform .03s linear;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))';
    const r = document.createElement('div'); r.id = '__rip';
    r.style.cssText = 'position:fixed;left:0;top:0;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:3px solid rgba(37,99,235,.85);z-index:2147483646;pointer-events:none;opacity:0;transform:scale(.3)';
    document.body.appendChild(r); document.body.appendChild(c);
    addEventListener('mousemove', e => { c.style.transform = `translate(${e.clientX-3}px,${e.clientY-2}px)`; }, true);
    addEventListener('mousedown', e => { r.style.transition = 'none'; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px'; r.style.opacity = '1'; r.style.transform = 'scale(.3)';
      requestAnimationFrame(() => { r.style.transition = 'transform .45s ease-out, opacity .55s ease-out'; r.style.transform = 'scale(1.4)'; r.style.opacity = '0'; }); }, true);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
})();
"""
def waiter(pg):
    return lambda s: pg.wait_for_timeout(int(max(0, s) * 1000))
def human(pg):
    state = {"x": 640, "y": 400}
    time_sleep = waiter(pg)
    def glide(loc, dx=0, dy=0, steps=28, pause=0.25):
        loc.scroll_into_view_if_needed(); time_sleep(0.15)
        b = loc.bounding_box()
        x, y = b["x"] + b["width"] / 2 + dx, b["y"] + b["height"] / 2 + dy
        pg.mouse.move(x, y, steps=steps); state["x"], state["y"] = x, y; time_sleep(pause)
    def click(loc, dx=0, dy=0):
        glide(loc, dx, dy); pg.mouse.down(); time_sleep(0.08); pg.mouse.up(); time_sleep(0.35)
    def to(x, y, steps=30, pause=0.2):
        pg.mouse.move(x, y, steps=steps); state["x"], state["y"] = x, y; time_sleep(pause)
    def scroll(dy, wait=1.0):
        pg.evaluate(f"window.scrollBy({{top:{dy},behavior:'smooth'}})"); time_sleep(wait)
    def top(wait=0.8):
        pg.evaluate("window.scrollTo({top:0,behavior:'smooth'})"); time_sleep(wait)
    return glide, click, to, scroll, top

class Cast:
    """Records the page with the browser's own screencast: a JPEG for every repaint, with its time."""
    def __init__(self, page, folder, w, h):
        os.makedirs(folder, exist_ok=True)
        self.folder, self.frames, self.page = folder, [], page
        self.cdp = page.context.new_cdp_session(page)
        self.cdp.on("Page.screencastFrame", self.on)
        self.cdp.send("Page.startScreencast", {"format": "jpeg", "quality": 82, "maxWidth": w, "maxHeight": h})
    def on(self, f):
        path = os.path.join(self.folder, "f%06d.jpg" % len(self.frames))
        with open(path, "wb") as fh: fh.write(base64.b64decode(f["data"]))
        self.frames.append((f["metadata"]["timestamp"], os.path.basename(path)))
        try: self.cdp.send("Page.screencastFrameAck", {"sessionId": f["sessionId"]})
        except Exception: pass
    def stop(self, end):
        try: self.cdp.send("Page.stopScreencast")
        except Exception: pass
        fr = self.frames
        lines = []
        for k, (ts, name) in enumerate(fr):
            nxt = fr[k + 1][0] if k + 1 < len(fr) else end
            lines.append("file '%s'\nduration %.4f" % (name, max(0.001, nxt - ts)))
        lines.append("file '%s'" % fr[-1][1])
        open(os.path.join(self.folder, "frames.txt"), "w").write("\n".join(lines) + "\n")
        return fr[0][0]

def run(segments, actions, page, t0, gap=0.45):
    W = waiter(page)
    marks = []
    for key, _ in segments:
        start = time.time() - t0
        marks.append((key, start))
        actions[key]()
        left = D[key] + gap - ((time.time() - t0) - start)
        if left > 0: W(left)
    return marks

with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge")
    # ---------------- desktop ----------------
    ctx = b.new_context(viewport={"width": 1280, "height": 800})
    ctx.add_init_script(CURSOR)
    pg = ctx.new_page(); cast = Cast(pg, "rec/desk", 1280, 800); t0 = time.time()
    pg.goto(U); pg.evaluate("localStorage.clear(); localStorage.setItem('skillnavora-theme','light')"); pg.reload(); pg.wait_for_load_state("networkidle"); pg.wait_for_timeout(600)
    lead = time.time() - t0
    glide, click, to, scroll, top = human(pg)
    time_sleep = waiter(pg)
    tab = lambda name: click(pg.locator(".nav .tabs button", has_text=name))
    A = {
      "intro": lambda: (to(640, 400, 10), glide(pg.locator(".login-brand"), pause=1.2), glide(pg.locator(".login-left .hero-art"), pause=0.8)),
      "login": lambda: (glide(pg.locator(".login-left .hero-art"), -60, 20, pause=1.0), glide(pg.locator(".login-card h1"), pause=1.0), glide(pg.locator("#signin input[name=email]"), pause=0.4)),
      "type": lambda: (click(pg.locator("#signin input[name=email]")), pg.keyboard.type("varun@skillnavora.in", delay=85), time_sleep(0.4), click(pg.locator("#signin button[type=submit]")), time_sleep(0.8)),
      "tour": lambda: [ (click(pg.locator("[data-act=tour-next]")), time_sleep(0.9)) for _ in range(3) ],
      "today": lambda: (glide(pg.locator("h1.greet"), pause=1.4), glide(pg.locator(".hero .lead"), -120, 0, pause=1.4), glide(pg.locator(".counts .stat").nth(0), pause=0.8), glide(pg.locator(".counts .stat").nth(2), pause=0.8)),
      "radar": lambda: [ glide(d, pause=0.9, steps=20) for d in pg.locator(".hero-art .dot").all()[:4] ],
      "tracks": lambda: (scroll(560, 1.2), glide(pg.locator(".track").nth(0).locator("h3"), pause=1.0), glide(pg.locator(".track").nth(0).locator(".prog"), pause=0.8), glide(pg.locator(".track").nth(0).locator(".decide button"), pause=1.0)),
      "brief": lambda: (pg.locator(".brief-card").scroll_into_view_if_needed(), scroll(-80, 0.6), glide(pg.locator(".brief-card .chip-ai"), pause=1.2), [glide(li, -200, 0, pause=1.1) for li in pg.locator(".brief li").all()[:3]]),
      "plan": lambda: (pg.locator("h2", has_text="Recovery plan").scroll_into_view_if_needed(), scroll(-80, 0.6), glide(pg.locator(".plan li").first, pause=0.8), click(pg.locator("[data-act=apply-plan]")), time_sleep(0.6), glide(pg.locator(".delta"), pause=1.2) if pg.locator(".delta").count() else None, click(pg.locator("[data-act=undo-plan]")) if pg.locator("[data-act=undo-plan]").count() else None),
      "whatif": lambda: (pg.locator("select[data-change=whatif]").scroll_into_view_if_needed(), click(pg.locator("select[data-change=whatif]")), pg.locator("select[data-change=whatif]").select_option("pooja"), time_sleep(0.8), pg.locator("h2", has_text="What if").scroll_into_view_if_needed(), glide(pg.locator(".metrics div").first, pause=1.6), click(pg.locator("[data-act=whatif-clear]"))),
      "feed": lambda: (top(0.6), tab("Priority feed"), time_sleep(0.6), glide(pg.locator(".pagehero h1"), pause=0.8), scroll(330, 1.0), glide(pg.locator(".fcard").first.locator(".who1"), pause=1.0), glide(pg.locator(".fcard").first.locator(".score"), pause=1.0)),
      "assign": lambda: (glide(pg.locator(".fcard").first.locator("select.statusbar"), pause=0.8), click(pg.locator(".fcard").nth(1).locator("[data-act=assign-menu]")), time_sleep(0.6), click(pg.locator(".pick .item", has_text="Neha Iyer")), time_sleep(0.6)),
      "item": lambda: (click(pg.locator(".fcard").first.locator(".ftitle")), time_sleep(0.6), glide(pg.locator(".page-title"), pause=0.8), glide(pg.locator(".reasons").first, pause=1.4), scroll(300, 1.0), glide(pg.locator(".timeline").first, pause=0.8)),
      "handoffs": lambda: (top(0.5), tab("Handoffs"), time_sleep(0.6), scroll(380, 1.0), glide(pg.locator(".hcard").first.locator(".hflow"), pause=1.2), glide(pg.locator(".hcard").first.locator(".hstats"), pause=1.0), glide(pg.locator(".hcard").first.locator("[data-act=accept]"), pause=0.6)),
      "team": lambda: (top(0.5), tab("Team"), time_sleep(0.6), scroll(420, 1.2), glide(pg.locator(".pcard").nth(2), pause=1.0), glide(pg.locator(".pcard").nth(3), pause=0.8), scroll(380, 1.0)),
      "blocked": lambda: (top(0.6), click(pg.locator("select[data-change=pshow]")), pg.locator("select[data-change=pshow]").select_option("blocked"), time_sleep(0.6), scroll(380, 1.0), glide(pg.locator(".pcard").first, pause=0.8), top(0.4), pg.locator("select[data-change=pshow]").select_option("all")),
      "insights": lambda: (tab("AI brief"), time_sleep(0.6), pg.locator(".insights").scroll_into_view_if_needed(), scroll(-90, 0.6), glide(pg.locator(".insight .pill").first, pause=1.0), glide(pg.locator(".insight .igrid").first, -150, 0, pause=1.2), glide(pg.locator(".insight .resp").first, pause=1.0)),
      "reports": lambda: (top(0.4), tab("Reports"), time_sleep(0.6), scroll(330, 1.0), glide(pg.locator(".qtable tbody tr").nth(0), pause=1.0), glide(pg.locator(".qtable tbody tr").nth(1), pause=1.0), pg.locator("[data-act=copy-standup]").scroll_into_view_if_needed(), glide(pg.locator("[data-act=copy-standup]"), pause=0.6), glide(pg.locator("[data-act=export-csv]"), pause=0.6)),
      "dash": lambda: (top(0.4), click(pg.locator("#dash")), time_sleep(0.6), glide(pg.locator(".level"), pause=1.0), glide(pg.locator(".dnav"), pause=0.8), glide(pg.locator(".dsrc"), pause=1.0), scroll(470, 1.2), glide(pg.locator(".srccard").first, pause=0.8)),
      "theme": lambda: (top(0.4), click(pg.locator("#theme")), time_sleep(1.4), click(pg.locator("#theme")), time_sleep(0.4)),
      "signout": lambda: (click(pg.locator("#profile")), time_sleep(0.6), glide(pg.locator(".pop [data-act=signout]"), pause=0.5), click(pg.locator(".pop [data-act=signout]")), time_sleep(0.8)),
    }
    desk_marks = run(DESK, A, pg, t0)
    pg.wait_for_timeout(400); end = time.time()
    first = cast.stop(end)
    desk_marks = [(k, (t0 + s) - first) for k, s in desk_marks]; desk_len = end - first
    pg.close(); ctx.close()
    desk_video = "rec/desk/frames.txt"
    # ---------------- phone ----------------
    cp = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    cp.add_init_script(CURSOR)
    ph = cp.new_page(); cast2 = Cast(ph, "rec/phone", 780, 1688); t1 = time.time()
    ph.goto(U); ph.evaluate("localStorage.clear(); localStorage.setItem('brightwater-radar-v2-tour','1'); localStorage.setItem('skillnavora-theme','light')"); ph.reload(); ph.wait_for_load_state("networkidle"); ph.wait_for_timeout(400)
    g2, c2, to2, s2, t2 = human(ph)
    time_sleep2 = waiter(ph)
    B = {
      "p_in": lambda: (c2(ph.locator("#signin input[name=email]")), ph.keyboard.type("varun@skillnavora.in", delay=60), c2(ph.locator("#signin button[type=submit]")), time_sleep2(1.0), g2(ph.locator(".tabbar"), pause=1.0)),
      "p_feed": lambda: (c2(ph.locator(".tabbar button", has_text="Priority feed")), time_sleep2(0.6), s2(420, 1.0), c2(ph.locator(".tabbar button", has_text="Handoffs")), time_sleep2(0.6), c2(ph.locator(".tabbar button", has_text="Team")), time_sleep2(0.6), s2(400, 0.8)),
      "p_install": lambda: (c2(ph.locator(".tabbar [data-act=more]")), time_sleep2(0.6), c2(ph.locator(".sheet button", has_text="Install the phone app")), time_sleep2(2.2)),
    }
    phone_marks = run(PHONE, B, ph, t1)
    ph.wait_for_timeout(400); end2 = time.time()
    first2 = cast2.stop(end2)
    phone_marks = [(k, (t1 + s) - first2) for k, s in phone_marks]; phone_len = end2 - first2
    ph.close(); cp.close()
    phone_video = "rec/phone/frames.txt"
    # ---------------- closing card ----------------
    cc = b.new_page(viewport={"width": 1280, "height": 800})
    logo = open("../../work-radar-v2/assets/skillnavora-logo.svg", encoding="utf-8").read()
    cc.set_content(f"""<body style="margin:0;width:1280px;height:800px;display:grid;place-items:center;background:linear-gradient(160deg,#0B2A6B,#1747B8 55%,#2563EB);font-family:Segoe UI,Arial;color:#fff">
      <div style="text-align:center"><div style="width:110px;margin:0 auto 18px">{logo}</div><div style="font-size:64px;font-weight:800">Work Radar</div><div style="font-size:24px;opacity:.85;margin-bottom:34px">Skillnavora</div>
      <div style="font-size:24px;line-height:1.7">Live app: work-radar-jxzu.vercel.app/work-radar-v2<br>Install it on your phone from the menu</div></div></body>""")
    cc.wait_for_timeout(400); cc.screenshot(path="parts/end.png"); cc.close()
    b.close()
json.dump({"lead": 0, "desk": desk_marks, "desk_len": desk_len, "phone": phone_marks, "phone_len": phone_len, "desk_video": desk_video, "phone_video": phone_video}, open("marks.json", "w"), indent=1)
print("recorded", round(desk_len), "s desktop +", round(phone_len), "s phone")
