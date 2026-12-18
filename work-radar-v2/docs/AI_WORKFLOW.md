# AI workflow: Skillnavora Work Radar

**Owner:** Varun Kumar · **Date:** 19 December 2026

## 1. AI tools used

| Tool | Used for |
|---|---|
| Claude Code (Claude Opus 5.5) | Studying the reference app, gap analysis, PRD, design, app code, tests, PDFs and the demo video |
| Google Gemini (free tier) | The three-sentence morning brief inside the app. The key lives only in Vercel's settings |
| Microsoft Edge text-to-speech (free) | The voice-over of the demo video |
| Playwright (free) | Clicking every button in a real browser, at desktop and phone size |

## 2. Key prompts

| Prompt (shortened) | What the AI produced |
|---|---|
| "Create the same clean set-up as this link, or better" (a peer's reference app) | A feature list of the reference, then our own version with our own code, name, colours and pictures |
| "Change the character names and image… mention Good morning Varun… make it top notch" | Indian names for the demo team, a new radar picture, the greeting |
| "Test every button… see the gaps the website has and fill them… take everything from my previous app" | A gap analysis, 86 browser checks, and the original app's best parts (radar, recovery plan, what-if, reasons, stand-up) |
| "It should start from sign in: fill details, then enter… keep light and dark theme" | Email sign-in, create account, sign-out, role-based views, light/dark themes |
| "Add my business name Skillnavora" | Skillnavora branding across the app |
| The assignment list (PRD, AI workflow, UX design, source code, demo video) | These documents, the UX design PDF, the source ZIP and the voiced video |
| In-app prompt to Gemini: "Write exactly 3 short sentences… use only the facts below… do not re-rank… no dates except the go-live day… list the task ids" | The AI morning brief, checked in code before it is shown |

**What the AI generated:** the code, tests, demo data, documents, pictures (drawn in code), video and voice-over.

## 3. What I decided or changed myself

- Learn from a peer's reference app, but build our own version, not a copy.
- Brand it **Skillnavora**, use Indian names, and greet me: "Good morning, Varun."
- Keep the radar picture and colour palette I liked (deep green, warm paper, clay and gold).
- Start from sign-in, where people enter details, and end with sign-out.
- Keep both light and dark themes.
- Keep fixed rules in charge of the order; the AI may only write the brief.
- Free tools only; no password is asked for or stored in the demo.

## 4. Gaps found in the reference, and how this version fills them

| Reference app | This version |
|---|---|
| Asks for a password it never checks | Email sign-in with no password; create account; sign-out |
| No visible breakdown of why a task ranks where it does | Every score lists its points ("Due today +20") |
| No recovery plan or undo for bulk changes | Up to 3 suggested moves, previewed, applied, undone |
| No what-if | "If Pooja is away" preview of health and urgent work |
| No stand-up text or spreadsheet export | Copy-ready stand-up and CSV download |
| No theme toggle or keyboard shortcuts | Light/dark themes; / search, N new task, T theme, ? tour |
| No phone tab bar | Bottom tab bar and More sheet on phones |
| AI features need a key, with no checked fallback | AI brief checked in code; rules write it when the AI is off or wrong |

## 5. Key trade-offs

| Chosen | Given up |
|---|---|
| Fixed rules rank the work | Smarter ordering nobody could explain |
| AI writes, code checks, rules fall back | Showing every AI answer; some good answers are rejected by the strict date check |
| Demo sign-in in the browser | Real accounts shared across devices |
| Plain web files, no framework | Conveniences a framework gives as the app grows |
| Pictures drawn in code | Photographs of real people |

## 6. Technical concepts

- **Rules engine:** fixed point values decide the order (`js/rules.js`).
- **Guardrail:** code that checks each AI sentence (task ids and dates) before anyone sees it (`js/summary.js`).
- **Server helper:** a small Vercel function that talks to Gemini and keeps the key secret (`api/summary-v2.js`).
- **Local storage:** the browser's notebook, used to remember sign-in and changes.
- **Automated tests:** 27 rule and brief tests, plus more than 100 browser checks of every screen and button.
