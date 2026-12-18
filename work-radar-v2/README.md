# Work Radar by Skillnavora

Know what needs your decision before the day begins. Work Radar shows which work is stuck **between teams**, what it holds up, and who should act first. Fixed rules rank the work; Gemini only writes a three-sentence brief, and code checks it before it is shown.

- **Live app:** https://work-radar-jxzu.vercel.app/work-radar-v2/
- **Walkthrough video (screen recording with voice-over):** https://work-radar-jxzu.vercel.app/work-radar-v2/video/
- **Phone app:** open the live app on a phone and choose **Install the phone app** (profile menu or More). It goes on your home screen, opens full screen, and works offline.

## Try it
Sign in with **varun@skillnavora.in** (Varun Jindal, Business Analyst, manager view), **varun.kumar@skillnavora.in** (Head & CEO), **pooja@skillnavora.in** (lead) or **rohan@skillnavora.in** (member), or create an account. No password is asked for or stored; changes stay in your browser. **Profile picture → Reset demo** starts the story again.

## Pages
Today (greeting, radar, launch tracks, AI brief, recovery plan, what-if) · Priority feed (cards: assign, complete, defer, status) · Handoffs · Team (20 people, department health) · AI brief (insights, how ranking works) · Reports (delivery figures, stand-up, CSV) · **Dashboard** (grid icon or **D**: level, menu, Slack / Jira / GitHub / Email sources, launch progress) · Needs you · Done & snoozed · Dependencies · Search · Updates. Light and dark themes. Shortcuts: / D N T ?.

## What's inside
| Path | What |
|---|---|
| `index.html`, `css/style.css` | The page and its look (the first Work Radar's blue palette; light and dark) |
| `js/data.js` | Made-up demo data: 20 people with job titles, 12 tasks in 3 launch tracks, fixed date 18 Dec 2026 |
| `js/rules.js` | Ranking, health, tracks, recovery plan, what-if, roles, people status, insights, delivery, sources, XP |
| `js/summary.js` | AI brief prompt, the guardrail check, and the rules-written brief |
| `js/app.js` | Screens, actions, sign-in, phone-app install, saving |
| `manifest.webmanifest`, `sw.js` | The installable phone app and its offline helper |
| `assets/` | Skillnavora logo, app icons, 5 team photos + 15 illustrated portraits, banner photos |
| `../api/summary-v2.js` | Vercel helper that calls Gemini's free tier; the key is only in Vercel's settings (`GEMINI_API_KEY`) |
| `test/` | 40 automated tests: `node --test test/*.test.js` |
| `docs/` | PRD, AI workflow, presenter script |

## Run it locally
Serve the folder (`python -m http.server`) and open it. Without the Vercel helper the brief is written by the rules, and says so.
