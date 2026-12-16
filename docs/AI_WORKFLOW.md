# AI workflow: Work Radar

**Owner:** Varun Kumar · **Date:** 17 December 2026

## 1. AI tools used

| Tool | Used for | Status |
|---|---|---|
| Claude Code (Claude Sonnet 5.5) | Studying the reference app, writing the PRD, design system, app, tests and this document | Used |
| Google Stitch | High-fidelity screen designs from written prompts | **Prompts written, screens not yet generated** |
| Google Gemini (free tier) | The morning summary inside the app | **Built and tested with a stand-in; not yet run with a real key** |

## 2. Key prompts

| Prompt (shortened) | What the AI produced |
|---|---|
| "A great, polished, feature-rich app that is easy to explain, with a good colour combination." | The "Now / Next / Later" idea, the radar, the colour system |
| "Learn from [the reference], but use our own idea, layout, wording and colours. Do not copy it." | A critique of the reference (too many blocks on one screen) and a different design: new story, data, layout and palette |
| "Act as senior product manager, product designer and head of the department… be your own critic." | A review round on real screenshots, followed by six fixes |
| The assignment guidelines, pasted in full | PRD, app screens, actions, empty and error states, this document |
| In-app prompt to Gemini: "Write 3 or 4 short sentences, most urgent first… use only the facts below… list the item ids" (`api/summary.js`) | The AI morning summary (not yet run live) |

The Stitch prompts are in `design/STITCH_PROMPTS.md`.

**What the AI generated:** all of the PRD draft, design system, Stitch prompts, demo data, ranking rules, app code and tests.

## 3. What I changed or decided myself

- Use free tools only.
- Use Google Stitch for design.
- Treat the reference app as a quality bar, not something to copy.
- Ask for a polished, feature-rich app that stays easy to explain.
- Rejected an earlier version built with another AI tool.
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
| Radar picture on the dashboard | Space for more lists and charts |

**Not yet tested:** real users, the live AI summary, the hosted version, browsers other than Chrome.

## 5. Technical concepts

- **Rules engine:** fixed point values that decide the order. In `js/engine.js`, and shown on "How ranking works".
- **Serverless function (planned to go live):** a small piece of code the host runs on request. `api/summary.js` uses it to call the AI.
- **Environment variable:** a setting stored on the host, not in the files. It will hold the AI key.
- **Fallback:** a backup when something fails. Here, the rule-built summary.
- **Output checking:** the app rejects an AI answer that names an item that does not exist.
- **Local storage:** the browser's own notebook, used to remember assign, done and snooze.
- **Automated tests:** small checks that rerun on demand. Six cover ranking, unblocking, snoozing and the AI checks.
