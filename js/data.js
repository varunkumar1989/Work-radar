/* Demo data. Every person, company and message here is made up. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.WR_DATA = factory();
})(typeof self !== "undefined" ? self : this, function () {
  // Times are India time. "d(15, '10:30')" means 15 December 2026, 10:30.
  const d = (day, time) => `2026-12-${String(day).padStart(2, "0")}T${time || "09:00"}:00+05:30`;
  const date = (day) => `2026-12-${String(day).padStart(2, "0")}`;
  const msg = (at, who, text) => ({ at, who, text });

  const people = [
    { id: "priya", skill: "lead", name: "Priya Nair", role: "Engineering Manager", color: "#4F46E5", manager: true },
    { id: "arjun", skill: "backend lead", name: "Arjun Mehta", role: "Tech Lead", color: "#0B6E86" },
    { id: "sana", skill: "backend", name: "Sana Iqbal", role: "Backend Engineer", color: "#9333EA" },
    { id: "omar", skill: "backend devops", name: "Omar Khan", role: "Backend Engineer", color: "#B45309" },
    { id: "leo", skill: "frontend", name: "Leo D'Souza", role: "Frontend Engineer", color: "#157A3C" },
    { id: "ananya", skill: "frontend design", name: "Ananya Rao", role: "Frontend Engineer", color: "#BE185D" },
    { id: "vikram", skill: "qa", name: "Vikram Shah", role: "QA Engineer", color: "#1D4ED8" },
    { id: "nisha", skill: "devops", name: "Nisha Menon", role: "DevOps Engineer", color: "#7C2D12", away: "On leave till Mon" }
  ];

  const items = [
    { id: "MAIL-31", skill: "backend", source: "Email", title: "Payment page fails for saved cards",
      summary: "Support reports that about 1 in 8 customers paying with a saved card see an error. It started after last night's release.",
      from: "Support desk", owner: null, status: "todo", severity: "critical", customer: true, due: date(17), created: d(17, "07:40"),
      next: "Assign a backend owner now. Every hour means more failed payments.",
      thread: [msg(d(17, "07:40"), "Support desk", "Twelve tickets since 6 am. All saved-card payments."),
               msg(d(17, "08:55"), "Support desk", "Now 27 tickets. Can someone confirm this is being looked at?")] },

    { id: "PAY-412", source: "Jira", title: "One-tap token API returns errors on retry", launch: true,
      summary: "A retried request creates a second token and then fails. Sana needs the database migration in PAY-418 before she can fix it.",
      from: "Sana Iqbal", owner: "sana", status: "blocked", severity: "high", due: date(18), created: d(15, "11:00"),
      blockedBy: "PAY-418", blockedSince: d(15, "16:00"),
      next: "PAY-418 is waiting on Nisha, who is on leave. Hand it to Omar.",
      thread: [msg(d(15, "16:00"), "Sana Iqbal", "Blocked: retry fix needs the new token table."),
               msg(d(16, "10:20"), "Sana Iqbal", "Still blocked. Nisha is out till Monday, who can run the migration?")] },

    { id: "PAY-418", skill: "backend", source: "Jira", title: "Database migration for the new token table", launch: true,
      summary: "The migration script is written but has not been run on staging. Nisha owns it and is on leave.",
      from: "Arjun Mehta", owner: "nisha", status: "todo", severity: "high", due: date(17), created: d(14, "15:00"),
      next: "Reassign to Omar, who has run migrations before.",
      thread: [msg(d(14, "15:00"), "Arjun Mehta", "Script is in the repo. Needs a staging run and a check."),
               msg(d(16, "18:00"), "Nisha Menon", "Out till Monday. I did not get to the staging run.")] },

    { id: "PR-207", source: "GitHub", title: "Review: checkout button double-charge guard", launch: true,
      summary: "Leo's change stops a second tap from charging twice. It has waited for review for two days and QA cannot start without it.",
      from: "Leo D'Souza", owner: "arjun", status: "review", severity: "high", due: date(17), created: d(15, "09:30"),
      reviewSince: d(15, "09:30"),
      next: "Ask Arjun to review before noon, or take the review yourself.",
      thread: [msg(d(15, "09:30"), "Leo D'Souza", "Ready for review. Small change, mostly tests."),
               msg(d(16, "17:45"), "Vikram Shah", "I need this merged before I can test checkout.")] },

    { id: "PAY-421", source: "Jira", title: "End-to-end test of one-tap checkout", launch: true,
      summary: "Vikram cannot start the launch test until the double-charge guard is merged.",
      from: "Vikram Shah", owner: "vikram", status: "blocked", severity: "high", due: date(18), created: d(16, "09:00"),
      blockedBy: "PR-207", blockedSince: d(16, "09:00"),
      next: "Unblocks itself once PR-207 is merged.",
      thread: [msg(d(16, "09:00"), "Vikram Shah", "Test plan ready. Waiting on the guard fix.")] },

    { id: "SL-88", skill: "lead", source: "Slack", title: "Product asks: ship one-tap without Apple Pay?", launch: true,
      summary: "Product wants a yes or no on leaving Apple Pay out of the Monday release. Design and QA plans depend on the answer.",
      from: "Product channel", owner: "priya", status: "todo", severity: "medium", due: date(17), created: d(16, "16:10"), asksManager: true,
      next: "Reply today. Leaving it out removes three days of testing.",
      thread: [msg(d(16, "16:10"), "Ritu (Product)", "Priya, can we cut Apple Pay from Monday? Need your call by tomorrow."),
               msg(d(17, "08:30"), "Ananya Rao", "I am holding the button layout until this is decided.")] },

    { id: "MAIL-35", skill: "lead", source: "Email", title: "Bank partner needs the signed security checklist", launch: true,
      summary: "The bank will not switch on one-tap for live traffic without the checklist. Due tomorrow.",
      from: "Bank partner", owner: null, status: "todo", severity: "high", due: date(18), created: d(16, "12:00"), asksManager: true,
      next: "Assign Arjun to fill it in; you sign.",
      thread: [msg(d(16, "12:00"), "Bank partner", "Please return the signed checklist by Friday to keep Monday's date.")] },

    { id: "PAY-415", source: "Jira", title: "Error messages on the one-tap screen", launch: true,
      summary: "Show a clear message when a bank declines, instead of a blank screen.",
      from: "Ananya Rao", owner: "ananya", status: "doing", severity: "medium", due: date(18), created: d(14, "10:00"),
      next: "On track. No action needed.",
      thread: [msg(d(16, "14:00"), "Ananya Rao", "Two of three messages done.")] },

    { id: "PR-211", source: "GitHub", title: "Review: log failed payments with a reason",
      summary: "Adds a reason code to failed payment logs so support can answer faster.",
      from: "Omar Khan", owner: "leo", status: "review", severity: "medium", due: date(18), created: d(16, "08:00"), reviewSince: d(16, "08:00"),
      next: "Leo can review after PR-207 is out of the way.",
      thread: [msg(d(16, "08:00"), "Omar Khan", "Would help with the saved-card errors too.")] },

    { id: "SL-91", skill: "devops", source: "Slack", title: "Staging server is slow since yesterday",
      summary: "Pages on the test server take 20 seconds to load. It slows everyone's testing.",
      from: "Engineering channel", owner: null, status: "todo", severity: "medium", created: d(16, "11:30"),
      next: "Give it to Omar for an hour of checking.",
      thread: [msg(d(16, "11:30"), "Vikram Shah", "Is it just me or is staging crawling?"),
               msg(d(16, "11:42"), "Leo D'Souza", "Same here.")] },

    { id: "PAY-409", source: "Jira", title: "Analytics events for the new checkout", launch: true,
      summary: "Track how many people use one-tap and where they drop off.",
      from: "Product channel", owner: "leo", status: "doing", severity: "medium", due: date(21), created: d(10, "10:00"),
      next: "On track. Needed by launch day.",
      thread: [msg(d(15, "12:00"), "Leo D'Souza", "Events defined, wiring them up.")] },

    { id: "MAIL-28", source: "Email", title: "Candidate interview feedback is due",
      summary: "Recruiting needs your notes on the backend candidate to reply this week.",
      from: "Recruiting", owner: "priya", status: "todo", severity: "low", due: date(18), created: d(15, "17:00"), asksManager: true,
      next: "Ten minutes after lunch.",
      thread: [msg(d(15, "17:00"), "Recruiting", "Could you send feedback by Friday?")] },

    { id: "PR-198", source: "GitHub", title: "Update the payment library to the latest version",
      summary: "A routine update with no security fix in it.",
      from: "Automated update", owner: "omar", status: "review", severity: "low", created: d(11, "02:00"), reviewSince: d(11, "02:00"),
      next: "Leave until after the launch.",
      thread: [msg(d(11, "02:00"), "Automated update", "A new version is available.")] },

    { id: "SL-84", source: "Slack", title: "Design asks for feedback on receipt email",
      summary: "New receipt layout. Comments welcome any time next week.",
      from: "Design channel", owner: "ananya", status: "todo", severity: "low", due: date(23), created: d(14, "14:00"),
      next: "No rush.",
      thread: [msg(d(14, "14:00"), "Design channel", "Mock-ups attached, tell us what you think.")] },

    { id: "PAY-398", source: "Jira", title: "Tidy up old checkout feature flags",
      summary: "Remove switches left over from the last release.",
      from: "Arjun Mehta", owner: "omar", status: "todo", severity: "low", created: d(3, "10:00"),
      next: "Good task for after the launch.", thread: [] },

    { id: "PR-203", source: "GitHub", title: "Faster loading for the order summary", launch: true,
      summary: "Cuts the order summary load time in half.",
      from: "Leo D'Souza", owner: "leo", status: "done", severity: "medium", created: d(14, "09:00"), doneAt: d(16, "18:20"),
      next: "", thread: [msg(d(16, "18:20"), "Arjun Mehta", "Approved and merged.")] },

    { id: "PAY-401", source: "Jira", title: "Save the customer's consent for one-tap", launch: true,
      summary: "Store the tick-box choice with the date.",
      from: "Arjun Mehta", owner: "sana", status: "done", severity: "high", created: d(8, "09:00"), doneAt: d(15, "17:00"),
      next: "", thread: [] },

    { id: "PAY-404", source: "Jira", title: "New one-tap button design in the app", launch: true,
      summary: "Button and loading states built.",
      from: "Ananya Rao", owner: "ananya", status: "done", severity: "medium", created: d(7, "09:00"), doneAt: d(14, "16:00"),
      next: "", thread: [] }
  ];

  // Everyday chatter. It is collected too, but never asks for attention.
  const noise = {
    Slack: ["Team lunch on Friday?", "Happy birthday, Leo", "New emoji for shipped", "Standup notes from Wednesday", "Coffee machine is fixed", "Who has the test phone?", "Reading list: payment retries"],
    Jira: ["Sprint board was tidied", "Comment added on an old ticket", "Estimate updated on a backlog item", "Label renamed across the project", "Old bug closed as duplicate"],
    GitHub: ["Weekly test coverage report", "Typo fixed in the README", "Branch cleanup finished", "Build cache was refreshed", "Dependency report generated", "Draft change opened"],
    Email: ["Holiday calendar for next year", "Office wifi maintenance on Saturday", "Cloud bill for November", "Webinar invite", "Expense claim reminder"]
  };
  Object.entries(noise).forEach(([source, titles]) => titles.forEach((title, n) => items.push({
    id: ({ Slack: "SL-", Jira: "PAY-", GitHub: "PR-", Email: "MAIL-" })[source] + (100 + n),
    source, title, summary: "For information only. No action is needed.", from: source === "Email" ? "Company mail" : "Team", owner: null,
    status: "todo", severity: "low", fyi: true, created: d(16, "1" + (n % 8) + ":00"), next: "", thread: []
  })));

  return {
    now: d(17, "09:15"),
    team: "Checkout team",
    company: "Kiteline",
    me: "priya",
    yesterday: { now: 3, blocked: 1, noOwner: 2, done: 2 }, // made-up counts from the day before, for the trend arrows
    launch: { name: "One-tap Checkout", date: date(21), label: "Mon 21 Dec" },
    sources: ["Slack", "Jira", "GitHub", "Email"],
    people,
    items
  };
});
