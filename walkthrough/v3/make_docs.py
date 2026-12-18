"""Builds the submission PDFs for Work Radar by Skillnavora (v2): PRD, AI workflow, demo script, UX design, presentation deck."""
import os, sys, html, base64, io, pathlib, markdown
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
V2 = ROOT / "work-radar-v2"; OUT = ROOT / "docs" / "submission-v3"; OUT.mkdir(parents=True, exist_ok=True)
SH = pathlib.Path(__file__).resolve().parent.parent / "v2" / "shots"
LIVE = "https://work-radar-jxzu.vercel.app/work-radar-v2/"
VIDEO = "https://work-radar-jxzu.vercel.app/work-radar-v2/video/"
def img(name, width=1600, q=84):
    im = Image.open(SH / f"{name}.png").convert("RGB")
    if im.width > width: im = im.resize((width, int(im.height * width / im.width)), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, "JPEG", quality=q); return "data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode()
BASE = """*{box-sizing:border-box}body{margin:0;font-family:'Segoe UI',Arial,sans-serif;color:#0F1B33}
.mark{display:inline-block;width:14px;height:14px;border-radius:50%;background:#FFC247;box-shadow:0 0 0 3px #2563EB;margin-right:8px;vertical-align:-1px}"""
DOC = BASE + """@page{size:A4;margin:13mm 14mm}body{font-size:10.2pt;line-height:1.42}
h1{font-size:19pt;color:#2563EB;margin:0 0 2px}h2{font-size:12pt;color:#2563EB;margin:11px 0 4px;border-bottom:1px solid #E1E8F2;padding-bottom:2px}
p{margin:4px 0}ul,ol{margin:4px 0;padding-left:18px}li{margin:1px 0}
table{width:100%;border-collapse:collapse;margin:4px 0;font-size:9.2pt}th,td{border:1px solid #E1E8F2;padding:3px 6px;text-align:left;vertical-align:top}th{background:#E8F0FE;color:#2563EB}
.brandbar{font-size:9pt;color:#5B6B85;margin-bottom:6px}code{background:#F2F6FC;padding:0 3px;border-radius:3px;font-size:9pt}"""
def md_pdf(pg, src, out, extra_css=""):
    text = pathlib.Path(src).read_text(encoding="utf-8")
    body = markdown.markdown(text, extensions=["tables"])
    doc = f"<!doctype html><meta charset=utf-8><style>{DOC}{extra_css}</style><div class=brandbar><span class=mark></span>Work Radar · Skillnavora</div>{body}"
    pg.set_content(doc); pg.wait_for_timeout(200)
    pg.pdf(path=str(OUT / out), format="A4", print_background=True, margin={"top": "13mm", "bottom": "12mm", "left": "14mm", "right": "14mm"},
           display_header_footer=True, header_template="<span></span>",
           footer_template="<div style='font-size:7pt;color:#5B6B85;width:100%;text-align:center'>Work Radar by Skillnavora · page <span class=pageNumber></span> of <span class=totalPages></span></div>")
# ---------- UX design file
SCREENS = [
 ("Sign in", "d_login", ["Split screen: team radar and promise on the left, sign-in card on the right", "Skillnavora logo; Work Radar in large type, Skillnavora below", "Work email or Google Workspace (demo); no password asked or stored", "Get the phone app link"]),
 ("Create account", "d_signup", ["Name, work email, team and role", "Role decides the view: manager, lead or member", "Plain-words errors"]),
 ("Today", "d_today", ["Greeting by name, headline, counts and launch health", "Radar: each person sits by their most urgent task; caption: 20 people · 8 teams", "Top menu like the reference: Today, Priority feed, Handoffs, Team, AI brief, Reports"]),
 ("Launch tracks", "d_tracks", ["Three tracks with lead, go-live date, status and progress", "People pictures on every task row", "Next decision with Chase / Assign / Open"]),
 ("AI morning brief", "d_brief", ["Gemini writes 3 sentences about the top 10 ranked tasks", "Every task id and date checked in code before it is shown", "Rules write it when the AI is off or wrong; the label says which"]),
 ("Recovery plan", "d_applied", ["Up to 3 moves, previewed with the health they lead to", "Apply in one click (45 → 55); undo in one click"]),
 ("What-if", "d_whatif", ["If Pooja is away, health drops 45 → 35", "Nothing changes until you act"]),
 ("Priority feed", "d_feed", ["Banner photo, Show / Priority / Type / Team / Owner filters", "Card: picture, name, job title, team, due, track, score with its points", "Status menu and Assign / Complete / Defer"]),
 ("Assign", "d_assign", ["All 20 people with pictures and job titles", "Away teammates greyed out"]),
 ("Item details", "d_item", ["Why it ranks here, point by point", "What it waits on and what it holds up", "History of every change"]),
 ("Handoffs", "d_handoffs", ["From → to with both people's pictures", "Status, days waiting, how many tasks depend on it", "Only the receiving team can accept or request changes"]),
 ("Dependencies", "d_chain", ["Pick a task to see the chain above and below it"]),
 ("Team", "d_team", ["20 people: 5 real photos, 15 illustrated portraits", "Job title, department, status (blocked, holding others up, away, not blocked)", "Filters; department health below"]),
 ("Dashboard", "d_dash", ["Opened from the grid icon in the header (or press D)", "Side panel from the first app: level and XP, menu with counts, Sources", "Delivery figures and launch health"]),
 ("Dashboard: sources", "d_dash_sources", ["Slack, Jira, GitHub, Email: open, need-action-now and done counts", "Top item per source; connect / disconnect (demo)", "Also connected: Figma, Google Sheets, Drive, Calendar"]),
 ("Needs you", "d_needs", ["Your own work, handoffs to your team, and unowned work"]),
 ("Done & snoozed", "d_done", ["Reopen finished work; bring back snoozed work"]),
 ("AI brief: insights", "d_insights", ["Confirmed facts vs inferred risks", "What happened, evidence, affected, why it matters, next step, responsible"]),
 ("Reports", "d_delivery", ["Delivery figures: tracks on track, handoff wait, blocked tasks, days of delay", "How is delivery going this week? Question, answer, at a glance, owner", "Stand-up copy and CSV download"]),
 ("Search", "d_search", ["Header search; results respect what the viewer may see"]),
 ("Empty state: no results", "d_search_empty", ["Says what happened and what to try"]),
 ("Error state: sync problem", "d_sync", ["Banner names the disconnected source; one-click reconnect"]),
 ("Empty state: all clear", "d_allclear", ["Calm message when nothing is open; headline turns green"]),
 ("Member view", "d_member", ["Rohan (member) sees only his own work"]),
 ("Updates and profile menu", "d_menu", ["Updates count; profile picture menu: theme, tour, install the phone app, reset, sign out"]),
 ("Dark theme", "d_dark", ["Full dark palette; toggle in the header or press T"]),
]

UX = BASE + """@page{size:A4 landscape;margin:0}body{font-size:12pt}
.pg{width:297mm;height:210mm;padding:12mm 14mm;page-break-after:always;display:flex;flex-direction:column;background:#EEF3FB}
.top{display:flex;justify-content:space-between;color:#5B6B85;font-size:9pt}
h2{font-size:20pt;margin:4px 0 6px;color:#0F1B33}.eb{color:#2563EB;font-weight:700;letter-spacing:.06em;font-size:9pt;text-transform:uppercase}
.row{display:flex;gap:9mm;flex:1;min-height:0;align-items:flex-start}.shot{flex:1.65;border-radius:10px;overflow:hidden;box-shadow:0 4px 18px rgba(0,0,0,.15);background:#fff}.shot img{width:100%;display:block}
.notes{flex:1}.notes li{margin:0 0 8px;font-size:11pt}.notes ul{padding-left:16px;margin:4px 0}
.cover{background:linear-gradient(160deg,#0B2A6B,#2563EB 60%,#2563EB);color:#EEF3FB;justify-content:center}
.cover h1{font-size:40pt;margin:8px 0}.cover p{font-size:14pt;color:#D5E2FF;max-width:180mm}
.sw{display:flex;gap:6mm;margin:8px 0}.sw div{width:36mm;border-radius:8px;overflow:hidden;background:#fff;font-size:9pt}.sw i{display:block;height:20mm}.sw span{display:block;padding:4px 6px}
.phones{display:flex;gap:6mm;justify-content:center}.phones img{height:118mm;border-radius:14px;border:5px solid #0B1530}"""
def ux_pdf(pg):
    pages = [f"""<div class='pg cover'><div class=eb style='color:#FFC247'>Work Radar · Skillnavora · UX design</div><h1>High-fidelity screens</h1>
<p>From sign-in to sign-out: the screens of the working app, with what each one does. Screens are captured from the live build at desktop (1440 px) and phone (390 px) size.</p>
<p style='font-size:11pt'>Live app: {LIVE}<br>Walkthrough video: {VIDEO}</p></div>"""]
    pages.append("""<div class=pg><div class=top><span>Work Radar · Skillnavora · UX design</span><span>Design system</span></div><div class=eb>Design system</div><h2>The first Work Radar's colours: one blue accent, colour only for urgency</h2>
<div class=sw><div><i style='background:#2563EB'></i><span>Blue #2563EB · brand, actions</span></div><div><i style='background:#EEF3FB'></i><span>Soft blue-grey #EEF3FB · page</span></div><div><i style='background:#DC2F45'></i><span>Red #DC2F45 · Now</span></div><div><i style='background:#C26A00'></i><span>Amber #C26A00 · Next</span></div><div><i style='background:#0E8FB8'></i><span>Teal #0E8FB8 · Later</span></div><div><i style='background:#070B14'></i><span>Night #070B14 · dark theme</span></div></div>
<div class=row><div class=notes><ul><li><b>Type:</b> Inter / Segoe UI; 34–40 px page titles, 15 px body, 12–13 px labels.</li><li><b>Shape:</b> 16 px cards, pill buttons, soft shadows, dashed dividers.</li><li><b>Layout:</b> top menu like the reference; photo banners; cards with people pictures; bottom tab bar and More sheet on phones; split sign-in.</li><li><b>Urgency:</b> red = Now, amber = Next, teal = Later, always with a word, never colour alone.</li><li><b>Pictures:</b> Skillnavora logo; 5 real team photos and 15 illustrated portraits; banner photos; radar drawn in code.</li><li><b>Accessibility:</b> visible focus rings, screen-reader announcements for every change, reduced motion respected, light and dark themes.</li></ul></div>
<div class=shot><img src='""" + img("d_dark", 1400) + "'></div></div></div>")
    for k, (title, shot, notes) in enumerate(SCREENS):
        lis = "".join(f"<li>{html.escape(n)}</li>" for n in notes)
        pages.append(f"<div class=pg><div class=top><span>Work Radar · Skillnavora · UX design</span><span>Screen {k+1} of {len(SCREENS)}</span></div><div class=eb>Screen {k+1}</div><h2>{html.escape(title)}</h2><div class=row><div class=shot><img src='{img(shot)}'></div><div class=notes><ul>{lis}</ul></div></div></div>")
    pages.append("<div class=pg><div class=top><span>Work Radar · Skillnavora · UX design</span><span>Phone</span></div><div class=eb>Phone layout</div><h2>The same app on a phone</h2><div class=phones>" +
                 "".join(f"<img src='{img(n, 780)}'>" for n in ["m_login", "m_today", "m_feed", "m_more", "m_install"]) + "</div><p style='text-align:center;color:#5B6B85;margin-top:10px'>Installable phone app: home-screen icon, full screen, works offline (manifest + offline helper).</p><div>" + "</div></div>")
    pg.set_content(f"<!doctype html><meta charset=utf-8><style>{UX}</style>" + "".join(pages)); pg.wait_for_timeout(400)
    pg.pdf(path=str(OUT / "Work-Radar-UX-Design.pdf"), width="297mm", height="210mm", print_background=True)
# ---------- Presentation deck (16:9), for recording a talk-through
DECK = BASE + """@page{size:1920px 1080px;margin:0}.s{width:1920px;height:1080px;page-break-after:always;position:relative;overflow:hidden;display:flex}
.g{background:linear-gradient(160deg,#0B2A6B,#2563EB 60%,#2563EB);color:#EEF3FB}.w{background:#EEF3FB;color:#0F1B33}
.l{width:760px;padding:90px 60px 80px 96px;display:flex;flex-direction:column;justify-content:center}.full{padding:86px 110px;width:100%}
.eb{font-size:24px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#FFC247}.w .eb{color:#2563EB}
h1{font-size:76px;line-height:1.05;margin:16px 0 28px}h2{font-size:60px;line-height:1.08;margin:14px 0 30px}
li{font-size:31px;line-height:1.35;margin:0 0 16px}ul{padding-left:30px;margin:0}
.r{flex:1;display:flex;align-items:center;justify-content:center;padding:60px 80px 60px 0}.r img{width:100%;border-radius:18px;box-shadow:0 30px 70px -20px rgba(0,0,0,.45)}
.ft{position:absolute;left:96px;bottom:34px;font-size:20px;opacity:.7}.pn{position:absolute;right:60px;bottom:34px;font-size:20px;opacity:.7}
table{border-collapse:collapse;width:100%;font-size:27px}td,th{border-bottom:2px solid #E1E8F2;padding:14px 16px;text-align:left;vertical-align:top}th{color:#2563EB}
.cols{display:flex;gap:60px}.cols>div{flex:1}.big{font-size:96px;font-weight:800;color:#2563EB;line-height:1}.cap{font-size:26px;color:#5B6B85}"""
def deck_pdf(pg):
    S = []
    def g(eb, title, bullets, shot=None, cls="g"):
        lis = "".join(f"<li>{b}</li>" for b in bullets)
        right = f"<div class=r><img src='{img(shot, 1500)}'></div>" if shot else ""
        S.append(f"<div class='s {cls}'><div class=l><div class=eb>{eb}</div><h2>{title}</h2><ul>{lis}</ul></div>{right}</div>")
    S.append(f"<div class='s g'><div class=l style='width:900px'><div class=eb>Skillnavora · Product case study</div><h1>Work Radar</h1><ul><li>Know what needs your decision before the day begins</li><li>Work stuck between teams, ranked by rules you can check</li><li>Varun Kumar · Skillnavora · 19 December 2026</li></ul></div><div class=r><img src='{img('d_login', 1400)}'></div></div>")
    g("The problem", "Work slips <i>between</i> teams", ["A price nobody approved", "A design waiting for someone on leave", "A handoff nobody accepted", "Each tool has its own list, so managers chase people all morning"], "d_chain", "w")
    S.append("<div class='s w'><div class=full><div class=eb>Users</div><h2>Who it is for</h2><table><tr><th>Persona</th><th>Who</th><th>Needs</th></tr><tr><td><b>Varun Jindal</b><br>Business Analyst (primary)</td><td>Tracks a launch across 7 teams for the CEO</td><td>One trusted answer: what needs a decision now, and what does it hold up?</td></tr><tr><td><b>Varun Kumar</b><br>Head &amp; CEO</td><td>Owns the launch date</td><td>A one-minute dashboard and report</td></tr><tr><td><b>Pooja Kulkarni</b><br>Product Designer</td><td>Her sign-off unblocks four tasks</td><td>See whose work her approvals hold up</td></tr><tr><td><b>Rohan Arora</b><br>Content Strategist</td><td>Waits on other teams</td><td>Only his own work; fast handoffs</td></tr></table></div></div>")
    g("User journey", "From sign-in to sign-out", ["Sign in with a work email", "Read the headline, health and AI brief", "Apply the recovery plan, or undo it", "Open the top task: why it ranks, what it holds up", "Assign, done, snooze, escalate; accept handoffs", "Copy the stand-up, then sign out"], "d_today")
    g("The solution", "One screen, clear reasons", ["Fixed rules rank every task into Now, Next and Later", "Every score lists its points", "Radar: closer to the centre is more urgent", "Role-based: manager, lead and member views"], "d_detail", "w")
    g("AI, with a guardrail", "AI writes; code checks; rules decide", ["Gemini (free) writes 3 sentences about the top 10", "Each task id and date checked before it is shown", "If it fails or is down, the rules write the brief", "The AI never re-ranks anything"], "d_brief")
    g("Features", "Built and tested", ["Launch tracks · recovery plan with undo · what-if", "Priority feed cards: assign, complete, defer", "Handoff cards · 20-person team · insight cards", "Dashboard: Slack, Jira, GitHub, Email · reports", "Light and dark themes · installable phone app"], "d_dash", "w")
    S.append("<div class='s w'><div class=full><div class=eb>Learning from a reference</div><h2>Gaps found, and filled</h2><table><tr><th>Reference app</th><th>Work Radar by Skillnavora</th></tr><tr><td>Password asked, never checked</td><td>Email sign-in, no password; create account; sign-out</td></tr><tr><td>No visible score breakdown</td><td>Every point listed</td></tr><tr><td>No recovery plan, no what-if</td><td>3 moves with undo; away preview</td></tr><tr><td>No stand-up text or export</td><td>Copy-ready stand-up; CSV</td></tr><tr><td>No dashboard of where work comes from</td><td>Dashboard: Slack, Jira, GitHub, Email</td></tr><tr><td>No theme toggle, no phone app</td><td>Light/dark; installable phone app, offline</td></tr><tr><td>AI with no checked fallback</td><td>Guardrail + rules-written brief</td></tr></table></div></div>")
    S.append("<div class='s g'><div class=full><div class=eb>Success metrics</div><h2>How we will know it works</h2><div class=cols><div><div class=big style='color:#FFC247'>&lt; 2 min</div><div class=cap style='color:#D5E2FF'>from sign-in to first action</div></div><div><div class=big style='color:#FFC247'>9 / 10</div><div class=cap style='color:#D5E2FF'>can explain why the top task is top</div></div><div><div class=big style='color:#FFC247'>80%</div><div class=cap style='color:#D5E2FF'>handoffs answered within a day</div></div></div></div></div>")
    S.append("<div class='s w'><div class=full><div class=eb>How AI helped</div><h2>AI built it; I made the calls</h2><div class=cols><div><ul><li>Claude Code: research, gap analysis, PRD, design, code, 40 tests, 180+ browser checks</li><li>Gemini free tier: the morning brief</li><li>Free voice and screen recording for the walkthrough</li></ul></div><div><ul><li>My calls: Skillnavora logo, team and job titles, 5 real photos</li><li>First app's colours; sign-in first; light and dark</li><li>Dashboard and phone app; rules decide, AI only writes</li></ul></div></div></div></div>")
    g("Phone app", "Install it on your phone", ["Add to home screen: full screen, Skillnavora icon", "Works offline", "Bottom tab bar and a More sheet"], None, "g")
    S[-1] = S[-1].replace("</ul></div></div>", "</ul></div><div class=r style='gap:30px'>" + "".join(f"<img src='{img(n, 700)}' style='width:300px'>" for n in ["m_today", "m_more", "m_install"]) + "</div></div>")
    S.append(f"<div class='s g'><div class=l style='width:1100px'><div class=eb>Next steps</div><h2>What comes next</h2><ul><li>Connect real tools, read-only</li><li>Shared accounts for the whole team</li><li>Test with 5 managers against the metrics</li><li>Live app: {LIVE}</li><li>Walkthrough video: {VIDEO}</li></ul></div></div>")
    S = [s.replace("</div>", f"<div class=pn>{k+1} / {len(S)}</div><div class=ft>Work Radar · Skillnavora</div></div>", 1) if False else s for k, s in enumerate(S)]
    pg.set_content(f"<!doctype html><meta charset=utf-8><style>{DECK}</style>" + "".join(S)); pg.wait_for_timeout(500)
    pg.pdf(path=str(OUT / "Work-Radar-Presentation.pdf"), width="1920px", height="1080px", print_background=True)
    return len(S)
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge"); pg = b.new_page()
    md_pdf(pg, V2 / "docs" / "PRD.md", "Work-Radar-PRD.pdf")
    md_pdf(pg, V2 / "docs" / "AI_WORKFLOW.md", "Work-Radar-AI-Workflow.pdf")
    if (V2 / "docs" / "DEMO_SCRIPT.md").exists(): md_pdf(pg, V2 / "docs" / "DEMO_SCRIPT.md", "Work-Radar-Demo-Script.pdf")
    ux_pdf(pg); n = deck_pdf(pg); b.close()
import fitz
for f in sorted(OUT.glob("*.pdf")): print(f.name, fitz.open(str(f)).page_count, "pages")
