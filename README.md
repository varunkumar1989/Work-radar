# Work Radar

**Live:** https://work-radar-jxzu.vercel.app

A manager's morning view: work from Slack, Jira, GitHub and Email, sorted into **Now, Next and Later**, with a visible reason for each. All data is made up.

- **Open it:** double-click `index.html`. No install.
- **Test it:** `node --test test/*.test.js`
- **AI summary:** needs the app hosted on Vercel with a free Gemini key saved there as `GEMINI_API_KEY`. Without it, a rule-built summary is shown. Never put the key in a file.

## Documents
- [Assignment brief](docs/ASSIGNMENT.md)
- [Product requirements](docs/PRD.md)
- [Design system](design/DESIGN.md) and [Stitch prompts](design/STITCH_PROMPTS.md)
- [AI workflow](docs/AI_WORKFLOW.md)

## Two-minute demo
1. **Today:** read the headline and health score, then point at the radar: closer to the centre is more urgent.
2. **Recovery plan:** three moves take health from 30 to 68. Apply them.
3. **What if:** choose "Arjun is off sick" to show the risk before it happens.
4. **Noise to signal:** 38 open updates, only 5 need the manager.
5. **Priority feed:** click a row to see why it ranks there. Mark **PR-207** done and the launch test unblocks itself.
6. **Search** "token", then use **Preview a state** for the empty and error screens.

Start fresh with **Activity → Reset demo**.
