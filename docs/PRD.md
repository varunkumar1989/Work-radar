# Work Radar: Product Requirements Document

**Owner:** Varun Kumar · **Status:** Draft v1 · **Date:** 17 December 2026

## 1. Problem statement

An engineering manager starts the day by opening Slack, Jira, GitHub and email one by one to work out who is stuck, what is late and what needs a decision. Each tool orders work its own way, and none of them knows what matters most *today*. Urgent items hide among routine ones, and a blocked teammate can wait hours before anyone notices.

**Goal:** within two minutes of opening one screen, a manager knows what to do first, why, and can act on it.

## 2. Target users

Engineering managers and tech leads responsible for a team of 5–12 people, who work across several tools and are accountable for delivery.

## 3. User personas

| Persona | Who they are | What they need |
|---|---|---|
| **Priya, Engineering Manager** (primary) | Leads 7 engineers on a checkout team. Half the day in meetings. | A fast, trusted answer to "what needs me now?" |
| **Arjun, Tech Lead** (secondary) | Writes code and unblocks others. Reviews most pull requests. | To see which reviews and blockers hold others up. |
| **Meera, New Manager** (secondary) | Promoted three months ago. Still learning what counts as urgent. | Clear reasons behind each priority, not a mystery score. |

## 4. User journey

Priya's morning:

1. **Open** Work Radar with the first coffee.
2. **Read** a short summary of what changed and what is at risk.
3. **Scan** the *Now* list: each item says why it is there.
4. **Open** an item to see the history, who is waiting and the suggested next step.
5. **Act**: assign it, mark it done, or snooze it (with undo).
6. **Share** a ready-written standup update and get on with the day.

## 5. Key pain points

- Four tools to check, and no single order across them.
- Blockers are found late, often only at standup.
- Loud items (long chat threads) crowd out important quiet ones.
- Ownerless items sit because everyone assumes someone else has them.
- "Why is this urgent?" takes several clicks to answer.
- Writing the daily status update means collecting it all again.

## 6. Success metrics

Targets are starting assumptions, to be checked with real users.

| Metric | Target |
|---|---|
| Time from opening to first action | Under 2 minutes |
| Users who can explain why the top item is top (usability test) | 9 of 10 |
| *Now* items acted on the same day | At least 70% |
| Average time a blocker stays unowned | Halved within 4 weeks |
| Weekly use | 4 or more mornings a week |
| AI summary lines rated accurate | At least 90% |

## 7. MVP scope

**In**

- One web app, desktop and mobile, with no sign-in.
- Realistic made-up data standing in for Slack, Jira, GitHub and Email.
- Dashboard with AI summary, priority feed (*Now / Next / Later*), search and item detail.
- Actions: assign, mark done, snooze, each with undo.
- Empty and error states.

**Out (for now)**

- Live connections to real tools.
- Accounts, permissions and multiple teams.
- Sending messages or changing anything in the source tools.
- Notifications and a native mobile app.

**Version 1 limitations:** changes are saved only in the browser you use, so colleagues do not see them. The demo date is fixed so the story reads the same whenever it is opened. If the AI service is unavailable, a summary built from the same rules is shown and labelled as such.

## 8. Assumptions

- Managers will connect their tools if setup is read-only and quick (not tested in version 1).
- Due date, severity, blocked time, waiting people and ownership are enough to order work sensibly.
- Users trust a visible, fixed set of rules more than an order chosen by AI. So **rules rank; AI only summarises.**
- Three groups are easier to act on than one long ranked list.
- Made-up data is enough to judge usefulness at this stage.

## 9. Features (must-have vs nice-to-have)

| Must-have | Nice-to-have |
|---|---|
| Dashboard with headline counts, radar and top 3 | Team load view |
| AI summary that cites the items it used | Copy-ready standup update |
| Priority feed in *Now / Next / Later* | Point-by-point "why it ranks here" breakdown |
| Plain-language reason on every item | Keyboard shortcuts |
| Search with filters | Activity log |
| Item detail with history | Dark mode |
| Assign, mark done, snooze, undo | Launch progress tracker |
| Empty and error states | Launch health score with each penalty shown |
| Routine updates kept out of the feed | Recovery plan: suggested moves, previewed, then applied |
| | What-if preview, blocker chains and team board |
| | Focus mode and side-panel preview |
| | Real tool connections (after version 1) |
