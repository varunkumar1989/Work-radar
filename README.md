# Work Radar

> **New: Skillnavora Work Radar (v2)**, the version for submission. Work stuck between teams, sign-in to sign-out, light and dark themes, and a checked AI brief.  
> **Live:** https://work-radar-jxzu.vercel.app/work-radar-v2/ · **Video:** https://work-radar-jxzu.vercel.app/work-radar-v2/video/ · **Code and docs:** [`work-radar-v2/`](work-radar-v2/), PDFs in [`docs/submission-v2/`](docs/submission-v2/)

**Version 1 live:** https://work-radar-jxzu.vercel.app  
**Walkthrough video (5½ min, with voice-over):** https://work-radar-jxzu.vercel.app/video/

A manager's morning view: work from Slack, Jira, GitHub and Email, sorted into **Now, Next and Later**, with a visible reason for each. All data is made up.

- **Open it:** double-click `index.html`. No install.
- **On a phone:** open the live link. Bottom tab bar, a More sheet, and no sideways scrolling at 375 px wide.
- **AI summary:** Today shows a 3-sentence summary written by Google Gemini (free tier) from the top 10 ranked items. Fixed rules still rank the work. Every sentence is checked in code first; if a check fails, the AI is down or no key is set, you see a summary "Written by rules". To turn the AI on, add a free key from Google AI Studio as `GEMINI_API_KEY` in the Vercel project's Environment Variables. Never put the key in a file.
- **Test it:** `node --test test/*.test.js`

## Documents
- [Assignment brief](docs/ASSIGNMENT.md)
- [Product requirements](docs/PRD.md)
- [Design system](design/DESIGN.md) and [Stitch prompts](design/STITCH_PROMPTS.md)
- [AI workflow](docs/AI_WORKFLOW.md)
- [Screens, desktop and phone](design/screens/) (screenshots of the built app)
- Walkthrough videos (voice-over, free tools): `walkthrough/Work-Radar-Walkthrough.mp4` (90 s demo) and `walkthrough/full/Work-Radar-Full-Walkthrough.mp4` (4.5 min, how it was built). Rebuild with `walkthrough/full/build_full.py`.

## Two-minute demo
1. **Today:** read the headline and health score, then point at the radar: closer to the centre is more urgent.
2. **Recovery plan:** three moves take health from 30 to 68. Apply them, then show the single Undo.
3. **Risks & what-if tab:** choose "Arjun is off sick" to show the risk before it happens.
4. **Priority feed:** click a row to see why it ranks there. Press **Copy message** on a blocked item.
5. Mark **PR-207** done and the launch test unblocks itself.
6. **Search** "token", then press **Sync error** and **All done** to show those states.

Press **?** for the in-app tour. Start fresh with **Activity → Reset demo**.
