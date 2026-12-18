# Work Radar by Skillnavora: walkthrough notes

Read these notes instead of watching, or while you watch. Each step matches a part of the video, and the time in brackets is where that part starts.

## Links
- **Live app (laptop and phone):** https://work-radar-jxzu.vercel.app/work-radar-v2/
- **Walkthrough video page:** https://work-radar-jxzu.vercel.app/work-radar-v2/video/
- **Walkthrough video file (MP4):** https://work-radar-jxzu.vercel.app/work-radar-v2/video/walkthrough.mp4
- **Source code (GitHub):** https://github.com/varunkumar1989/Work-radar (folder `work-radar-v2`)

## What it is
Work Radar shows which work is stuck **between teams**, what it holds up, and who should act first. Fixed rules rank the work. The AI only writes a three-sentence morning brief, and code checks it before it is shown. It's a prototype with made-up data for a fictional company, Brightwater Stores.

## Sign in
1. **[0:14] The sign-in page.** Two halves: the team radar on the left, and the sign-in card on the right. No password is asked for or stored.
2. **[0:26] Sign in.** Type a work email, for example **varun@skillnavora.in**, and press **Continue**. Use any of these demo emails:
   - varun@skillnavora.in: Varun Jindal, Business Analyst (manager view)
   - varun.kumar@skillnavora.in: Varun Kumar, Head & CEO (sees and assigns every team)
   - pooja@skillnavora.in: Pooja Kulkarni, Product Designer (lead)
   - rohan@skillnavora.in: Rohan Arora, Content Strategist (sees only his own work)
   - Or press **Create an account** to add your own.
3. **[0:31] Quick tour.** Three short steps. Press **Skip** at any time.

## Today (the morning page)
4. **[0:37] Today.** The greeting uses the signed-in name. The headline says whether the launch is at risk, how many urgent tasks there are, how many have no owner, and how many are waiting on something else. Launch health is a score out of 100.
5. **[0:50] The radar.** Each person sits by their most urgent task. The closer to the centre, the more urgent. Colours: red = act now, amber = plan next, teal = later.
6. **[0:58] Launch tracks.** The launch is split into three tracks. Each shows its lead, go-live date, status (on track or at risk), progress, and the **next decision**.
7. **[1:10] Morning brief.** Three short sentences about the top ten tasks. The label says **AI-written · checked** when Gemini's answer passed the checks, or **Written by rules** when the rules wrote it. The rules always decide the order; the AI never does.
8. **[1:24] Recovery plan.** Up to three suggested moves, with the launch health they lead to. **Apply** makes the changes; **Undo last change** reverses them.
9. **[1:34] What-if.** Pick a person, for example Pooja Kulkarni, to see the effect of them being away. Health and urgent work change. Nothing is saved until you act.

## Priority feed
10. **[1:45] Priority feed cards.** Every open task is a card with the owner's picture and job title, the due date, the track, a score in the corner, and a status menu. Filter by Show, Priority, Type, Team and Owner.
11. **[1:53] Status and assign.** On a card, **Assign** opens a list of all 20 people with their titles. Varun Kumar (CEO) can assign any task to anyone. **Complete** finishes the task. **Defer** hides it until you bring it back.
12. **[2:02] Item page.** Open a task's title for the full picture: why it ranks where it does, point by point; what it waits on and what it holds up; and its history.

## Handoffs, team and insights
13. **[2:11] Handoffs.** Each card shows who hands work to whom, the status, how many days it has waited, and how many tasks depend on it. Only the receiving team can **Accept** or **Request changes**. The sender can **Resubmit**.
14. **[2:23] The 20-person team.** Every person's picture, job title, team, and what they are dealing with: blocked, holding others up, away, or not blocked. Department health is listed below.
15. **[2:31] Who is blocked.** Set **Show** to Blocked to see only the people who are stuck.
16. **[2:37] AI brief insights.** Cards marked **Confirmed fact** (from the records) or **Inferred risk** (a forecast). Each card gives what happened, the evidence, what is affected, why it matters, the next step, and who is responsible.

## Reports and dashboard
17. **[2:48] Reports.** Four delivery figures, a table answering common questions (is the launch on time, which handover has waited longest, what holds up the most work), a **stand-up update** you can copy, and **Download all tasks (CSV)**.
18. **[3:01] Dashboard.** Open it from the grid icon in the header, or press **D**. It shows your level and XP, the menu with counts, where the work comes from (Slack, Jira, GitHub and Email), and launch progress.

## Other things
19. **[3:12] Dark mode.** Press the moon icon, or press **T**.
20. **[3:17] Sign out.** Open your profile picture (top right) and choose **Sign out**.

## Phone app
21. **[3:23] Phone sign-in.** On a phone the top menu becomes a tab bar at the bottom. The **More** button holds the rest.
22. **[3:31] Phone pages.** Feed, handoffs and team fit the screen with no sideways scrolling.
23. **[3:38] Install to the home screen.** Open the profile menu (or **More**) and choose **Install the phone app**. On iPhone (Safari): tap Share, then **Add to Home Screen**. On Android (Chrome): tap the menu, then **Install app**. It opens full screen with the W icon and keeps working offline.

## Keyboard shortcuts (laptop)
- **/** search · **D** dashboard · **N** new task · **T** dark mode · **?** quick tour · **Esc** close a pop-up

## Notes for reviewers
- All names, companies, tasks and numbers are made up for the demo. The date is fixed to 18 December 2026, with the launch on Monday 21 December.
- Changes are saved in the browser you use, so colleagues do not see them. **Profile picture → Reset demo** starts the story again.
- The AI brief uses Gemini's free tier. If the AI is not available, the rules write the brief and the label says so.
- Video length: about 4 minutes.
