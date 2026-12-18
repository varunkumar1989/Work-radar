# Skillnavora Work Radar: Product Requirements Document

**Owner:** Varun Kumar · **Status:** v2 · **Date:** 19 December 2026 · **Live app:** work-radar-jxzu.vercel.app/work-radar-v2/

## 1. Problem statement

When a launch involves several teams, the work that slips is rarely inside one team. It slips **between** teams: a price nobody has approved, a design waiting for a reviewer who is on leave, a handoff nobody accepted. Each team's tool shows its own list, so a manager spends the morning chasing people to find out what is stuck, what it holds up and who should act.

**Goal:** within two minutes of signing in, a manager knows what to do first, why, and what it unblocks, and can act on it from one screen.

## 2. Target users

Managers and team leads who run work that crosses teams (product, engineering, design, marketing, support, sales, finance), usually on a dated launch, with 5–40 people involved.

## 3. User personas

| Persona | Who they are | What they need |
|---|---|---|
| **Varun Jindal, Product Manager** (primary) | Runs the Spring bundle launch across seven teams. Half the day in meetings. | One trusted answer to "what needs me now, and what does it hold up?" |
| **Pooja Kulkarni, Product Lead** (secondary) | Owns pricing and the launch checklist. Her approvals unblock three teams. | To see which of her tasks block others, before people chase her. |
| **Rohan Arora, Marketing** (secondary) | Writes launch copy; waits on approvals from other teams. | A clear list of only his own work, and a fast way to hand work over. |

## 4. User journey

Varun's morning: **sign in** with his work email → read the **greeting, headline and launch health** → read the **morning brief** (three sentences, AI-written and checked) → **apply the recovery plan** or undo it → open the top task to see **why it ranks here** and **what it holds up** → **assign, mark done, snooze, escalate** → accept or return **handoffs** → copy the **stand-up update** → **sign out**.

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
| Blocked tasks with an owner acting on the blocker | 100% by midday |
| Weekly use | 4 or more mornings a week |

## 7. MVP scope

**In:** sign-in (demo, no password) and sign-out; role-based views (manager, lead, member); Today dashboard with radar, launch health and an **AI-written morning brief checked in code**; recovery plan with undo; what-if; priority feed (Now / Next / Later) with filters; item detail panel and full page; handoffs (accept, request changes, resubmit); dependency chains; team and people; search; project page; stand-up and CSV export; activity log; light and dark themes; phone layout; empty, error and all-clear states.

**Out (for now):** real Google Workspace, Jira or Slack connections; shared accounts across devices; sending messages for the user; notifications; native apps.

**Limitations:** changes live in the browser in use; the demo date is fixed (Friday 18 December, launch Monday 21 December) so the story always reads the same.

## 8. Assumptions

- Due date, criticality, customer impact, blockers, what a task holds up, ownership and handoff state are enough to order work sensibly.
- Managers trust a visible, fixed set of rules more than an order chosen by AI. So **rules rank; the AI only writes three sentences about the top 10** and never reorders anything. Each sentence is checked (real task ids, dates that match due dates or the launch) before it is shown; otherwise the rules write the brief.
- Showing each viewer only what they can act on reduces noise (managers: all teams; leads: their team; members: their own work).
- Made-up data is enough to judge usefulness at this stage.

## 9. Features (must-have vs nice-to-have)

| Must-have | Nice-to-have (built) |
|---|---|
| Sign-in and sign-out, with role-based views | Recovery plan: up to 3 moves, previewed, applied, undone |
| Today dashboard: greeting, headline, counts, launch health, radar | What-if: "if Pooja is away" preview |
| **AI morning brief, checked in code, rules fallback, Refresh** | Dependency chain view |
| Priority feed in Now / Next / Later with point-by-point reasons | Team and people view; mark someone away |
| Search with filters | Personal to-dos and connected-sources panel |
| Item detail (panel and full page) with history | Stand-up copy and CSV export |
| Assign, mark done, snooze (and bring back), change due date | Light and dark themes; keyboard shortcuts (/ N T ?) |
| Handoffs: accept, request changes, resubmit | Phone tab bar and More sheet |
| Flag, resolve and escalate blockers | Quick tour; activity log; reset demo |
| Empty, error (sync problem) and all-clear states | Real tool connections (after v2) |
