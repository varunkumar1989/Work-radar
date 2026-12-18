# AI workflow: Work Radar

**Owner:** Varun Kumar · **Date:** 17 December 2026

## 1. AI tools used

| Tool | Used for | Status |
|---|---|---|
| Claude Code (Claude Sonnet 5.5) | Studying the reference app, writing the PRD, design system, app, tests and this document | Used |
| Google Stitch | High-fidelity screen designs from written prompts | **Prompts written, screens not yet generated** |
| Google Gemini (free tier) | A 3-sentence morning summary inside the app | **Back in the app (18 December).** Built, removed on 17 December, then restored with a code check. It runs once the free `GEMINI_API_KEY` is set in Vercel's settings; until then the app shows a summary written by the rules, labelled "Written by rules". Tested with simulated Gemini answers; not yet run against the live Gemini service |

## 2. Key prompts

| Prompt (shortened) | What the AI produced |
|---|---|
| "A great, polished, feature-rich app that is easy to explain, with a good colour combination." | The "Now / Next / Later" idea, the radar, the colour system |
| "Learn from [the reference], but use our own idea, layout, wording and colours. Do not copy it." | A critique of the reference (too many blocks on one screen) and a different design: new story, data, layout and palette |
| "Act as senior product manager, product designer and head of the department… be your own critic." | A review round on real screenshots, followed by six fixes |
| "It's still nowhere near [the reference]", then "fill the gap, make it aesthetic and easy to explain" | A second design round: hero with health score, recovery plan, what-if, blocker chains, team board, focus mode, noise filtering |
| The assignment guidelines, pasted in full | PRD, app screens, actions, empty and error states, this document |
| In-app prompt to Gemini: "Write exactly 3 short sentences, most urgent first… use only the facts below… do not re-rank… any day you mention must be that item's own due date… list the item ids" (`api/summary.js`, text in `js/summary.js`) | The AI morning summary. First version removed on 17 December; restored on 18 December with the guardrail below |
| "Bring back the AI morning summary… the AI only writes 3 short sentences from the top 10 and never reorders anything… check ids and dates in code before showing it… show a rules-written summary if a check fails" | `js/summary.js` (the check and the rules-written summary), the restored `api/summary.js`, the summary card, once-a-day saving, and 7 new tests |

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
- Removed the AI summary on 17 December, because one test answer wrongly said "today's release".
- Brought it back on 18 December, because the assignment requires an AI-generated summary. My rules: free tier only, the key only in Vercel's settings, fixed rules still rank the work, and the app must check every sentence before showing it.
- Chose the guardrail myself: cited items must be in the top 10, and any day mentioned must match that item's due date or the Monday 21 December launch. If a check fails, the AI is down or there is no key, the app shows a rules-written summary.
- *To add after review: my own edits to the PRD, design and app.*

**Choices the AI made that I have not yet challenged:** the persona (Priya), the fictional company and team, the point values, the Now (60+) and Next (30+) cut-offs, the success targets, the colours and building without a framework.

## 4. Key trade-offs

| Chosen | Given up |
|---|---|
| Fixed rules rank the work | Smarter ordering that learns from behaviour, but nobody could explain it |
| Three groups plus a visible score | A single simple list |
| Made-up data | Proof that it works with real, messy tool data |
| Saved in the browser, no sign-in | Sharing changes with colleagues |
| Plain web files, no install | Conveniences a framework gives as the app grows |
| AI summary, checked in code, with a rules-written fallback; saved once a day in the browser | Showing every AI answer as written. Strict checks mean some good answers are rejected (the check is deliberately cautious about launch and date words), and the daily save means a summary can be a few hours old until Refresh |
| Radar picture on the dashboard | Space for more lists and charts |

**Live at:** work-radar-jxzu.vercel.app

**Not yet tested:** real users and browsers other than Chrome.

## 5. Technical concepts

- **Rules engine:** fixed point values that decide the order. In `js/engine.js`, and shown on "How ranking works".
- **Local storage:** the browser's own notebook, used to remember assign, done and snooze.
- **Automated tests:** small checks that rerun on demand. Fourteen now cover ranking, unblocking, snoozing, the recovery plan, what-if, and the AI summary check (unknown item, wrong day, correct answer, rules fallback, request safety).
- **Guardrail:** a check written in code that runs on the AI's answer before anyone sees it. If the answer fails, it is thrown away. In `js/summary.js`.
