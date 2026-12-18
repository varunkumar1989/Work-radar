"""Screenshots of Skillnavora Work Radar (v2) for the video, UX PDF and deck. Run with the v2 folder served on :5181."""
from playwright.sync_api import sync_playwright
import json
U = "http://localhost:5181/"
GOOD = {"lines": [
  {"text": "Approve the bundle price first: four tasks across Marketing, Engineering and Support wait on it.", "ids": ["T1", "T6"]},
  {"text": "Neha's discount limits hold up the launch checklist, so ask Finance for a decision this morning.", "ids": ["T2", "T7"]},
  {"text": "Archit's coupon fix affects customers and is due today.", "ids": ["T10"]}], "model": "gemini (simulated for screenshots)"}
def ctx_page(b, w, h, scale, dark=False):
    c = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=scale, color_scheme="dark" if dark else "light")
    pg = c.new_page()
    pg.route("**/api/summary-v2", lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps(GOOD)))
    pg.goto(U); pg.evaluate("localStorage.clear(); localStorage.setItem('brightwater-radar-v2-tour','1'); localStorage.setItem('skillnavora-theme','" + ("dark" if dark else "light") + "')"); pg.reload(); pg.wait_for_timeout(300)
    return pg
def go(pg, v): pg.locator(".side .nav button", has_text=v).click(); pg.wait_for_timeout(250); pg.evaluate("window.scrollTo(0,0)")
def signin(pg, email="varun@skillnavora.in"):
    pg.fill("#signin input[name=email]", email); pg.locator("#signin button[type=submit]").click(); pg.wait_for_timeout(900)
    pg.add_style_tag(content=".toast{display:none!important}")
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge")
    pg = ctx_page(b, 1440, 900, 1.5)
    pg.screenshot(path="shots/d_login.png")
    pg.locator("[data-act=auth][data-id=signup]").click(); pg.wait_for_timeout(150)
    pg.fill("#signup input[name=name]", "Varun Jindal"); pg.fill("#signup input[name=email]", "varun.j@skillnavora.in")
    pg.screenshot(path="shots/d_signup.png")
    pg.locator("[data-act=auth][data-id=signin]").click(); signin(pg)
    pg.screenshot(path="shots/d_today.png")
    pg.locator(".brief-card").scroll_into_view_if_needed(); pg.evaluate("window.scrollBy(0,-90)"); pg.wait_for_timeout(200); pg.screenshot(path="shots/d_brief.png")
    pg.locator("h2", has_text="Recovery plan").scroll_into_view_if_needed(); pg.evaluate("window.scrollBy(0,-90)"); pg.wait_for_timeout(150); pg.screenshot(path="shots/d_plan.png")
    pg.locator("[data-act=apply-plan]").click(); pg.wait_for_timeout(400); pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(200); pg.screenshot(path="shots/d_applied.png")
    pg.locator("[data-act=undo-plan]").click(); pg.wait_for_timeout(300)
    pg.locator("select[data-change=whatif]").select_option("pooja"); pg.wait_for_timeout(250)
    pg.locator("h2", has_text="What if Pooja").scroll_into_view_if_needed(); pg.evaluate("window.scrollBy(0,-60)"); pg.wait_for_timeout(150); pg.screenshot(path="shots/d_whatif.png")
    pg.locator("[data-act=whatif-clear]").click(); pg.wait_for_timeout(150)
    go(pg, "Priority feed"); pg.screenshot(path="shots/d_feed.png")
    go(pg, "Today"); pg.locator("[data-act=select][data-id=T1]").first.click(); pg.wait_for_timeout(200)
    pg.locator(".panel").scroll_into_view_if_needed(); pg.evaluate("window.scrollBy(0,-110)"); pg.wait_for_timeout(150); pg.screenshot(path="shots/d_detail.png")
    pg.locator(".panel [data-act=open-item]").click(); pg.wait_for_timeout(250); pg.screenshot(path="shots/d_item.png")
    go(pg, "Handoffs"); pg.screenshot(path="shots/d_handoffs.png")
    go(pg, "Dependencies"); pg.locator("[data-act=pick][data-id=T3]").click(); pg.wait_for_timeout(200); pg.screenshot(path="shots/d_chain.png")
    go(pg, "Team"); pg.screenshot(path="shots/d_team.png")
    go(pg, "Search"); pg.fill("#q", "banner"); pg.wait_for_timeout(250); pg.screenshot(path="shots/d_search.png")
    pg.fill("#q", "zzzz"); pg.wait_for_timeout(200); pg.screenshot(path="shots/d_search_empty.png")
    go(pg, "Projects"); pg.screenshot(path="shots/d_projects.png")
    go(pg, "Reports"); pg.screenshot(path="shots/d_reports.png")
    go(pg, "Activity"); pg.screenshot(path="shots/d_activity.png")
    go(pg, "Today"); pg.locator("li [data-act=source][data-id=Drive]").click(); pg.wait_for_timeout(250); pg.evaluate("window.scrollTo(0,0)"); pg.screenshot(path="shots/d_sync.png")
    pg.evaluate("""(()=>{const k='brightwater-radar-v2';const s=JSON.parse(localStorage.getItem(k));s.done=DEMO.tasks.map(t=>t.id);s.sources.Drive=true;localStorage.setItem(k,JSON.stringify(s));})()"""); pg.reload(); pg.wait_for_timeout(600); pg.add_style_tag(content=".toast{display:none!important}")
    pg.screenshot(path="shots/d_allclear.png")
    pg.evaluate("(()=>{const k='brightwater-radar-v2';const s=JSON.parse(localStorage.getItem(k));s.done=[];localStorage.setItem(k,JSON.stringify(s));})()")
    # dark theme
    dk = ctx_page(b, 1440, 900, 1.5, dark=True); signin(dk); dk.screenshot(path="shots/d_dark.png")
    # role view: member
    rv = ctx_page(b, 1440, 900, 1.5); signin(rv, "rohan@skillnavora.in"); rv.screenshot(path="shots/d_member.png")
    # phone
    ph = ctx_page(b, 390, 844, 2)
    ph.screenshot(path="shots/m_login.png")
    signin(ph); ph.screenshot(path="shots/m_today.png")
    ph.locator(".brief-card").scroll_into_view_if_needed(); ph.evaluate("window.scrollBy(0,-70)"); ph.wait_for_timeout(150); ph.screenshot(path="shots/m_brief.png")
    ph.locator(".tabbar button", has_text="Priority feed").click(); ph.wait_for_timeout(200); ph.screenshot(path="shots/m_feed.png")
    ph.locator(".tabbar [data-act=more]").click(); ph.wait_for_timeout(200); ph.screenshot(path="shots/m_more.png")
    b.close()
print("done")
