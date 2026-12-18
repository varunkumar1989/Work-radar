# What we learned building Work Radar

A plain-language record of the lessons from this project, so the next build starts smarter. Written 17 December 2026.

## 1. Product lessons

- **Start from one question.** The app answers "what needs me now, and why?" Every screen should help answer that, and anything that doesn't should be hidden or moved behind a tab.
- **Explain every ranking.** People trust an order they can read. Each item shows its points and the reason, and the health score shows each penalty.
- **Suggest, don't act.** The app proposes moves (recovery plan, copy message) but the manager clicks. Every action has Undo.
- **Show the effect before the decision.** The what-if preview shows the impact of a risk, changes nothing, and is clearly labelled as a preview.
- **Fold away noise.** Routine updates are kept out of the main list but are still searchable. Without this, the screen feels like a second inbox.
- **Keep a short first-run tour.** One to three steps, skippable, and replayable with the "?" key.

## 2. Design lessons (what made it look premium, and what made it look average)

- **Average looked like:** many boxes with heavy borders, gradient glows everywhere, a long page of equal-weight cards, and too many colours competing.
- **Premium looked like:**
  - A neutral base (white or near-black), with one accent colour (blue) used only for actions and selection.
  - Hairline dividers instead of boxed cards for lists.
  - A small, fixed type scale: 12, 13, 14, 16, 22, 28 pixels. Nothing smaller than 12.
  - Inter as the font family, in weights 400, 500 and 600.
  - Colour used only where it carries meaning: red for urgent, amber for next, teal or grey for later, green for done.
  - A short page: one headline, one strip of numbers, one main action. Everything else sits behind tabs.
- **Reference points:** Linear's public design writing (calm, neutral, precise). We studied their approach; we did not copy their visuals.
- **Test the look, not just the code.** Automated tests passed while the screens still looked wrong. Always take screenshots and read them.
- **A redesign can silently remove styles.** When rewriting a style file, check every screen afterwards. We lost the tab and tour styles once this way.

## 3. Technical lessons

- **Plain web files are the fastest start.** HTML, CSS and JavaScript need no install. Vercel hosts them for free from GitHub.
- **Keep rules separate from screens.** The ranking rules live in one file with no screen code, so they can be tested alone (8 tests now).
- **Test the connections, not only the rules.** A crawler that follows every link and checks every button found real problems the rule tests missed.
- **Check layout at real sizes.** Laptop and phone sizes were checked in a headless browser. Horizontal overflow is a common silent bug; the check looks for it.
- **Batch undo.** One Undo should reverse a whole action (such as the full recovery plan), not one item at a time.
- **Keep secrets out of files.** API keys live in the host's environment settings, never in the project. Scan the files before every upload.
- **Keep private work off the public site.** A `.vercelignore` file stops PRDs, notes and tests from being published.
- **Local storage is fine for a demo.** Changes are saved in the browser. The trade-off: colleagues can't see each other's changes.
- **AI features need a fallback and a check.** We removed the AI summary because it added cost and risk without clear value for the assignment. If it returns, check its output before showing it, and keep a rule-based fallback.
- **Model choice matters for speed.** A faster, lighter model answered in under 2 seconds where the larger one timed out. Use a fallback chain.
- **Timeouts need room.** An 8-second limit was too short for the AI. Set the limit with headroom and show a clear message when it is reached.

## 4. Process lessons

- **Ask for the reference, then judge it yourself.** Screenshots of the reference app showed what a finished product looks like; reading its code alone did not.
- **Check the live site, not just the local copy.** Every release was re-tested against the public address.
- **Small, separate commits.** Each change to the public site was committed and pushed separately, with the test results recorded.
- **Keep the documents current.** The PRD, AI workflow and README were updated whenever a feature changed. Some lines went stale; re-check them before submitting.
- **Be honest in self-reviews.** A critical score (8.5/10, not 9.5) told us what was still missing: real data, real users, phone and browser testing.

## 5. Video walkthrough lessons

- **Script first, then record.** A nine-scene script with the exact words and clicks made recording and editing simple.
- **Time clicks to the voice.** The recorder starts each click a moment before its spoken word, so the cursor lands when the word is said.
- **Use real screen recordings.** Recording the live app beats mock-ups; it shows what the viewer will actually see.
- **Check frames before rendering.** Contact sheets caught three problems: zoom-ins too close, step labels covering the headline, and captions covering the middle of the screen.
- **Two render workers, not five.** Too many capture workers stalled the render at 63%.
- **Keep sound credits.** Some reused sound effects are CC BY licensed and must be credited in the description.

## 6. Mistakes to avoid next time

- Don't remove a feature the assignment requires (the AI summary) without checking the brief first.
- Don't assume a test pass means a good look.
- Don't run several heavy processes at once on a laptop.
- Don't publish before checking for secrets and private files.
- Don't write "tested" for things we only saw in a simulation (phone size, other browsers).

## 7. Open items

- Real Slack, Jira, GitHub and email data (not built; demo data only).
- Testing on a real phone and in Safari and Firefox.
- Feedback from three real users.
- Finish the walkthrough video render, add the sound credit line, and write the Gemini and NotebookLM instructions.
- Design screens in Google Stitch or Figma (the assignment requires them).
- Manager's own edits in the AI workflow document.

## 7. Testing round, 18 December
- **A script that clicks everything is worth it.** Playwright (free) clicked every screen and button at 375 px and 1280 px, and read the console. No script errors, but it found layout faults a human glance missed: the Team table was clipped on phones and the Help page cards looked odd.
- **The live site can lag behind your folder.** The public site still ran the older commit without the phone tab bar. Always compare live against local before saying "fixed".
- **Screenshots from an emulated phone can lie.** The in-app browser's phone mode showed a zoomed, cropped page. Real 375 px renders (Playwright) were the trustworthy check.
