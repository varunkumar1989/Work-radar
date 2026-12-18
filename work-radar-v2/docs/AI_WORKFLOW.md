# AI workflow: Work Radar by Skillnavora

**Owner:** Varun Kumar · **Date:** 19 December 2026

## 1. AI tools used

| Tool | Used for |
|---|---|
| Claude Code (Claude Opus 5.5) | Studying a peer's reference app, gap analysis, PRD, design, code, tests, portraits, PDFs, video |
| Google Gemini (free tier) | The three-sentence morning brief inside the app; the key lives only in Vercel's settings |
| Microsoft Edge text-to-speech (free) | The walkthrough voice ("Andrew", the voice from the first video) |
| Playwright (free) | Clicking every button in a real browser, screenshots, and the screen-recorded walkthrough |

## 2. Key prompts

| Prompt (shortened) | What the AI produced |
|---|---|
| "Create the same clean set-up as this link, or better" (a peer's reference) | A feature list of the reference and a gap list; then our own version |
| "Follow the same tabs and pages… use the colour combination of my first app" | Top menu (Today, Priority feed, Handoffs, Team, AI brief, Reports) in the first app's blue palette |
| "Use the Skillnavora logo only; Work Radar large, Skillnavora small below" | Header and sign-in branding with the real logo |
| "Add Varun Kumar as Head and CEO, Varun Jindal as Business Analyst… [photos]… create the others" | 20-person team: 5 real photos, 15 illustrated portraits, job titles |
| "Use this kind of image" (banner photos) | Photo banners on Priority feed, Handoffs, Team, AI brief, Reports |
| "Add a dashboard icon… Jira, Slack and the other details" | Dashboard modelled on the first app's side panel: level, menu, sources, launch |
| "Make it a phone app as well" | Installable phone app: home-screen icon, full screen, works offline |
| "Test every button… fill the gaps… don't miss anything" | 40 rule tests, 170 browser checks, 13 phone-app checks |
| In-app prompt to Gemini: "3 short sentences… only the facts below… do not re-rank… list the task ids" | The AI brief, checked in code before it is shown |

**What the AI generated:** code, tests, demo data, illustrated portraits, PDFs, the recorded walkthrough and its voice-over.

## 3. What I decided or changed myself

- Learn from a peer's reference, but build our own; brand it **Skillnavora** with the real logo.
- Use the first app's colours; keep light and dark themes; keep the radar picture.
- My team and titles: Varun Kumar (Head & CEO), Varun Jindal (Business Analyst), Pooja Kulkarni (Product Designer), Dhruvshree Mukharjee (AI Developer), Anagha Dhande (Social Media), Mohit Sethi (Marketing); I supplied five photos.
- Start at sign-in where people enter details; end with sign-out.
- Add a dashboard and a phone app; ask for a natural, "real person exploring" walkthrough.
- Fixed rules decide the order; the AI may only write the brief. Free tools only; no passwords stored.

## 4. Gaps found in the reference, and how this version fills them

| Reference app | This version |
|---|---|
| Asks for a password it never checks | Email sign-in with no password; create account; sign-out |
| No visible breakdown of a score | Every score lists its points |
| No recovery plan, undo or what-if | 3 moves with undo; "if Pooja is away" preview |
| No dashboard of sources | Dashboard: Slack, Jira, GitHub, Email counts and top items |
| No theme toggle, shortcuts or phone tab bar | Light/dark; / D N T ? shortcuts; tab bar; installable phone app |
| AI with no checked fallback | Guardrail plus a rules-written brief |

## 5. Key trade-offs

| Chosen | Given up |
|---|---|
| Fixed rules rank the work | Smarter ordering nobody could explain |
| AI writes, code checks, rules fall back | Some good AI answers rejected by the strict date check |
| Demo sign-in in the browser | Real accounts shared across devices |
| Phone app from the browser (PWA) | App-store presence and push notifications |
| Plain web files, no framework | Conveniences a framework gives as the app grows |

## 6. Technical concepts

- **Rules engine:** fixed points decide the order (`js/rules.js`).
- **Guardrail:** code that checks each AI sentence before anyone sees it (`js/summary.js`).
- **Server helper:** a small Vercel function that talks to Gemini and keeps the key secret (`api/summary-v2.js`).
- **Phone app (PWA):** a manifest and an offline helper (`manifest.webmanifest`, `sw.js`) let it install and run without a connection.
- **Automated tests:** 40 rule tests plus 183 browser checks.
