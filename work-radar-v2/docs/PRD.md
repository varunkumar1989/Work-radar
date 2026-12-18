# Work Radar by Skillnavora: Product Requirements Document

**Owner:** Varun Kumar · **Status:** v3 · **Date:** 19 December 2026 · **Live app:** work-radar-jxzu.vercel.app/work-radar-v2/ (also installs as a phone app)

## 1. Problem statement

When a launch involves several teams, the work that slips is rarely inside one team. It slips **between** teams: a price nobody has approved, a design waiting for someone on leave, a handoff nobody accepted. Slack, Jira, GitHub and email each show their own list, so a manager spends the morning chasing people to learn what is stuck, what it holds up and who should act.

**Goal:** within two minutes of signing in, a manager knows what to do first, why, and what it unblocks, and can act on it from one screen, on a laptop or a phone.

## 2. Target users

Managers, analysts and team leads who run work that crosses teams (product, engineering, design, marketing, support, sales, finance) on a dated launch, with 10–40 people involved.

## 3. User personas

| Persona | Who they are | What they need |
|---|---|---|
| **Varun Jindal, Business Analyst** (primary) | Tracks the Spring bundle launch across seven teams for the CEO. Half the day in meetings. | One trusted answer to "what needs a decision now, and what does it hold up?" |
| **Varun Kumar, Head & CEO** | Owns the launch date. Checks in once a day. | A dashboard and plain-English report he can read in a minute. |
| **Pooja Kulkarni, Product Designer** | Signs off the bundle price; her approval unblocks four tasks. | To see which of her tasks hold others up, before people chase her. |
| **Rohan Arora, Content Strategist** | Writes launch copy; waits on approvals from other teams. | Only his own work, and a fast way to hand work over. |

## 4. User journey

Sign in with a work email → greeting, headline, launch health and radar → three **launch tracks** with the next decision → **AI morning brief** (checked) → **recovery plan** (apply, undo) → **priority feed** cards: assign, complete, defer, change status → **item page**: why it ranks, what it holds up → accept or return **handoffs** → **team** status → **reports** and stand-up → **dashboard** → sign out. Same flow on the phone app.

## 5. Key pain points

- Work stuck between teams is found late, often at the launch meeting.
- One blocked task silently holds up three or four others.
- Handoffs are sent but nobody confirms they were received.
- Owners go on leave and their work sits unowned.
- "Why is this urgent?" has no clear answer, so priorities are argued about.
- Status updates are rebuilt by hand every morning.

## 6. Success metrics

Starting targets, to be checked with real users.

| Metric | Target |
|---|---|
| Time from sign-in to first action | Under 2 minutes |
| Users who can explain why the top task is top (usability test) | 9 of 10 |
| Handoffs accepted or returned within one working day | 80% |
| Blocked tasks with someone acting on the blocker | 100% by midday |
| Weekly use (laptop or phone app) | 4 or more mornings a week |

## 7. MVP scope

**In:** email sign-in (no password, demo), create account, sign-out; manager, lead and member views; 20-person team with job titles and pictures; Today (greeting, radar, launch tracks, checked **AI brief**, recovery plan, what-if); priority feed cards; item page; handoffs; dependencies; team grid and department health; AI brief insights; reports (delivery figures, question table, stand-up, CSV); dashboard (level, sources: Slack, Jira, GitHub, Email); search; light/dark; installable phone app that works offline; empty, error and all-clear states.

**Out (for now):** real Slack, Jira, GitHub or Google connections; shared accounts across devices; sending messages for the user; push notifications; app-store apps.

**Limitations:** changes live in the browser in use; demo date fixed (Fri 18 Dec, launch Mon 21 Dec) so the story always reads the same.

## 8. Assumptions

- Due date, criticality, customer impact, blockers, what a task holds up, ownership and handoff state are enough to order work sensibly.
- Managers trust a visible, fixed set of rules more than an order chosen by AI. **Rules rank; the AI only writes three sentences about the top 10**, checked in code (real task ids, dates that match due dates or the launch); otherwise the rules write the brief.
- Showing each viewer only what they can act on reduces noise.
- A phone app installed from the browser is enough for version 1; no app store needed.

## 9. Features (must-have vs nice-to-have)

| Must-have | Nice-to-have (built) |
|---|---|
| Sign-in, create account, sign-out; role-based views | Dashboard with level, sources and launch progress |
| Today: greeting, headline, counts, launch health, radar | Launch tracks with "next decision" |
| **AI morning brief, checked in code, rules fallback, Refresh** | Recovery plan (preview, apply, undo) and what-if |
| Priority feed with point-by-point reasons and filters | AI brief insight cards (fact vs risk, evidence, owner) |
| Search | Reports: delivery figures and question table |
| Item details page with history | Team grid with status; department health |
| Assign, complete, defer (bring back), change status and date | Stand-up copy, CSV export, activity, Updates count |
| Handoffs: accept, request changes, resubmit | Light/dark themes; keyboard shortcuts (/ D N T ?) |
| Flag, resolve and escalate blockers | Installable phone app, offline |
| Empty, error (sync) and all-clear states | Game layer: XP and levels |
