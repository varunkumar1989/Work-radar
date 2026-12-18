# Takes screenshots of the running app (desktop + phone) for the walkthrough video and design/screens.
import sys, json
# The AI answer is simulated here so every screenshot shows the same, checked summary.
GOOD = {"lines": [
  {"text": "The payment page fails for saved cards and nobody owns it, so assign a backend owner today.", "ids": ["MAIL-31"]},
  {"text": "Monday's launch is at risk while the double-charge review is due today.", "ids": ["PR-207"]},
  {"text": "The security checklist is due tomorrow and needs your decision.", "ids": ["MAIL-35"]}]}
from playwright.sync_api import sync_playwright
base = sys.argv[1]; out = sys.argv[2]
def shot(pg, name): pg.wait_for_timeout(700); pg.screenshot(path=f"{out}/{name}.png")
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge")
    for kind, vp, dpr, mobile in (("d", {"width": 1280, "height": 720}, 1.5, False), ("m", {"width": 375, "height": 812}, 2, True)):
        pg = b.new_context(viewport=vp, device_scale_factor=dpr, has_touch=mobile, is_mobile=mobile).new_page()
        pg.route("**/api/summary", lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps(GOOD)))
        pg.goto(base); pg.wait_for_timeout(1200)
        pg.evaluate("document.getElementById('tour').open&&document.getElementById('tour').close()")
        shot(pg, kind + "_today")
        pg.evaluate("document.querySelector('.tiles').scrollIntoView({block:'start'}); window.scrollBy(0,-12)"); shot(pg, kind + "_radar")
        pg.evaluate("window.scrollTo(0,0)")
        pg.evaluate("location.hash='#/feed'"); shot(pg, kind + "_feed")
        pg.evaluate("location.hash='#/item/MAIL-31'"); shot(pg, kind + "_detail")
        pg.evaluate("location.hash='#/search'"); pg.fill("#q", "token"); shot(pg, kind + "_search")
        pg.evaluate("location.hash='#/team'"); shot(pg, kind + "_team")
        pg.evaluate("location.hash='#/help'"); shot(pg, kind + "_help")
        pg.evaluate("location.hash='#/activity'"); shot(pg, kind + "_empty")
        pg.evaluate("location.hash='#/'"); pg.wait_for_timeout(300)
        pg.click("[data-act=tab][data-id=risk]"); pg.locator("[data-act=whatif]").nth(3).click(); shot(pg, kind + "_whatif")
        pg.evaluate("location.hash='#/'"); pg.wait_for_timeout(300)
        if mobile: pg.click("[data-act=more]")
        pg.locator("[data-act=demo][data-id=syncfail]:visible").first.click()
        shot(pg, kind + "_error")
        if mobile: pg.click("[data-act=more]")
        pg.locator("[data-act=demo][data-id=clear]:visible").first.click(); shot(pg, kind + "_alldone")
        if mobile: pg.click("[data-act=more]")
        pg.locator("[data-act=demo][data-id=normal]:visible").first.click()
        pg.evaluate("location.hash='#/'"); pg.wait_for_timeout(400)
        pg.click("[data-act=apply-plan]"); pg.wait_for_timeout(2500); pg.evaluate("document.querySelector('.tiles').scrollIntoView({block:'start'}); window.scrollBy(0,-12)"); shot(pg, kind + "_applied")
        if mobile:
            pg.click("[data-act=more]"); shot(pg, "m_more")
    b.close()
