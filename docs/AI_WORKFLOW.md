# AI workflow: Work Radar

**Owner:** Varun Kumar · **Date:** 17 December 2026

## 1. AI tools used

| Tool | Used for | Status |
|---|---|---|
| Claude Code (Claude Sonnet 5.5) | Studying the reference app, writing the PRD, design system, app, tests and this document | Used |
| Google Stitch | High-fidelity screen designs from written prompts | **Prompts written, screens not yet generated** |
| Google Gemini (free tier) | The morning summary inside the app | **Live** (Flash-Lite model, with the Flash model as backup) |

## 2. Key prompts

| Prompt (shortened) | What the AI produced |
|---|---|
| "A great, polished, feature-rich app that is easy to explain, with a good colour combination." | The "Now / Next / Later" idea, the radar, the colour system |
| "Learn from [the reference], but use our own idea, layout, wording and colours. Do not copy it." | A critique of the reference (too many blocks on one screen) and a different design: new story, data, layout and palette |
| "Act as senior product manager, product designer and head of the department… be your own critic." | A review round on real screenshots, followed by six fixes |
| "It's still nowhere near [the reference]", then "fill the gap, make it aesthetic and easy to explain" | A second design round: hero with health score, recovery plan, what-if, blocker chains, team board, focus mode, noise filtering |
| The assignment guidelines, pasted in full | PRD, app screens, actions, empty and error states, this document |
| In-app prompt to Gemini: "Write 3 or 4 short sentences, most urgent first… use only the facts below… list the item ids" (`api/summary.js`) | The AI morning summary, running live |

The Stitch prompts are in `design/STITCH_PROMPTS.md`.

**What the AI generated:** all of the PRD draft, design system, Stitch prompts, demo data, ranking rules, app code and tests.

## 3. What I changed or decided myself

- Use free tools only.
- Use Google Stitch for design.
- Treat the reference app as a quality bar, not something to copy.
- Ask for a polished, feature-rich app that stays easy to explain.
- Rejected an earlier version built with another AI tool.
- Rejected the first version of this app as too plain next to the reference.
- Asked for the plain dropdown in the sidebar to be fixed.
- *To add after review: my own edits to the PRD, design and app.*

**Choices the AI made that I have not yet challenged:** the persona (Priya), the fictional company and team, the point values, the Now (60+) and Next (30+) cut-offs, the success targets, the colours and building without a framework.

## 4. Key trade-offs

| Chosen | Given up |
|---|---|
| Fixed rules rank the work; AI only summarises | Smarter ordering that learns from behaviour, but nobody could explain it |
| Three groups plus a visible score | A single simple list |
| Made-up data | Proof that it works with real, messy tool data |
| Saved in the browser, no sign-in | Sharing changes with colleagues |
| Summary built from rules when AI fails | Nothing, but the fallback reads more mechanically |
| Plain web files, no install | Conveniences a framework gives as the app grows |
| The lighter Gemini model first, after the larger one was slow or overloaded | Some writing quality; one test answer wrongly said "today's release" |
| Radar picture on the dashboard | Space for more lists and charts |

**Live at:** work-radar-jxzu.vercel.app

**Not yet tested:** real users and browsers other than Chrome. The AI can still get a detail wrong: the app checks which items it names, not whether each sentence is true.

## 5. Technical concepts

- **Rules engine:** fixed point values that decide the order. In `js/engine.js`, and shown on "How ranking works".
- **Serverless function:** a small piece of code the host runs on request. `api/summary.js` uses it to call the AI.
- **Environment variable:** a setting stored on the host, not in the files. It holds the AI key.
- **Fallback:** a backup when something fails. Here, the rule-built summary.
- **Output checking:** the app rejects an AI answer that names an item that does not exist.
- **Local storage:** the browser's own notebook, used to remember assign, done and snooze.
- **Automated tests:** small checks that rerun on demand. Eight cover ranking, unblocking, snoozing and the AI checks.
