# Skillnavora Work Radar (v2)

Know what needs your decision before the day begins. Work Radar shows a manager which work is stuck **between teams**, what it holds up, and who should act first. Fixed rules rank the work; the AI only writes a three-sentence brief, and code checks it before it is shown.

- **Live app:** https://work-radar-jxzu.vercel.app/work-radar-v2/
- **Walkthrough video (with voice-over):** https://work-radar-jxzu.vercel.app/work-radar-v2/video/

## Try it
Sign in with **varun@skillnavora.in** (manager), **pooja@skillnavora.in** (lead) or **rohan@skillnavora.in** (member), or create an account. It is a prototype: no password is asked for or stored, and changes stay in your browser. **Activity → Reset demo** starts the story again.

## What's inside
| Path | What |
|---|---|
| `index.html`, `css/style.css` | The page and its look (light and dark themes) |
| `js/data.js` | Made-up demo data: Brightwater Stores, Spring bundle launch, fixed date 18 Dec 2026 |
| `js/rules.js` | Ranking rules, health, recovery plan, what-if, roles. Pure functions with tests |
| `js/summary.js` | AI brief prompt, the guardrail check, and the rules-written brief |
| `js/app.js` | Screens, actions, sign-in, saving |
| `../api/summary-v2.js` | Vercel helper that calls Gemini's free tier. The key is only in Vercel's settings (`GEMINI_API_KEY`) |
| `test/` | 27 automated tests: `node --test test/*.test.js` |
| `docs/` | PRD, AI workflow, presenter script |

## Run it locally
Open `index.html`, or serve the folder (`python -m http.server`). Without the Vercel helper the brief is written by the rules, and says so.
