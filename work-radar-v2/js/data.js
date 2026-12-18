/* Made-up demo data for Brightwater Stores. The date is fixed so the story always reads the same. */
var DEMO = {
  today: "2026-12-18",
  company: "Brightwater Stores",
  viewer: "varun",
  project: { name: "Spring bundle launch", goes_live: "2026-12-21", owner: "pooja" },

  people: [
    { id: "varun", name: "Varun Jindal", team: "Product", role: "manager", away: false },
    { id: "pooja", name: "Pooja Kulkarni", team: "Product", role: "lead", away: false },
    { id: "rohan", name: "Rohan Arora", team: "Marketing", role: "member", away: false },
    { id: "archit", name: "Archit Chaudhary", team: "Engineering", role: "lead", away: false },
    { id: "anagha", name: "Anagha Dhande", team: "Design", role: "member", away: true, awayNote: "On leave until 4 Jan" },
    { id: "dhruvshree", name: "Dhruvshree Mukharjee", team: "Support", role: "lead", away: false },
    { id: "karan", name: "Karan Mehta", team: "Sales", role: "member", away: false },
    { id: "neha", name: "Neha Iyer", team: "Finance", role: "lead", away: false }
  ],

  /* status: todo | doing | done. blockedBy: id of the task it waits for.
     handoff: { to, since, status } where status is waiting | changes | submitted | accepted.
     source: where the work was first seen (demo only). */
  tasks: [
    { id: "T1", title: "Approve the bundle price", team: "Product", owner: "pooja", due: "2026-12-18", status: "doing", critical: true, customer: true, source: "Jira", acceptance: "Price signed off by Finance and Product", evidence: "confirmed" },
    { id: "T2", title: "Approve discount limits", team: "Finance", owner: "neha", due: "2026-12-18", status: "doing", critical: true, source: "Email", evidence: "confirmed" },
    { id: "T3", title: "Write the store-page copy", team: "Marketing", owner: "rohan", due: "2026-12-19", status: "todo", customer: true, blockedBy: "T1", source: "Slack", evidence: "confirmed" },
    { id: "T4", title: "Build the bundle banner", team: "Engineering", owner: "archit", due: "2026-12-20", status: "todo", blockedBy: "T1", handoff: { to: "Design", since: "2026-12-17", status: "waiting" }, source: "GitHub", acceptance: "Banner shows on mobile and desktop", evidence: "confirmed" },
    { id: "T5", title: "Review the bundle banner design", team: "Design", owner: null, due: "2026-12-19", status: "todo", blockedBy: "T4", source: "Figma", evidence: "inferred" },
    { id: "T6", title: "Brief store staff on bundle returns", team: "Support", owner: "dhruvshree", due: "2026-12-17", status: "todo", customer: true, blockedBy: "T1", source: "Email", evidence: "confirmed" },
    { id: "T7", title: "Launch readiness checklist", team: "Product", owner: "pooja", due: "2026-12-21", status: "todo", critical: true, blockedBy: "T2", source: "Jira", evidence: "confirmed" },
    { id: "T8", title: "Update the supplier stock sheet", team: "Sales", owner: "karan", due: "2026-12-23", status: "todo", source: "Google Sheets", evidence: "confirmed" },
    { id: "T9", title: "Pick the launch photos", team: "Marketing", owner: "rohan", due: "2026-12-22", status: "done", source: "Drive", evidence: "confirmed" },
    { id: "T10", title: "Fix the checkout coupon bug", team: "Engineering", owner: "archit", due: "2026-12-18", status: "doing", critical: true, customer: true, source: "GitHub", acceptance: "Coupon applies once and totals match", evidence: "confirmed" },
    { id: "T11", title: "Send the launch email to Sales", team: "Marketing", owner: "rohan", due: "2026-12-19", status: "todo", handoff: { to: "Sales", since: "2026-12-16", status: "changes", note: "Add the discount limit to the email" }, source: "Email", evidence: "confirmed" },
    { id: "T12", title: "Confirm support rota for launch week", team: "Support", owner: "dhruvshree", due: "2026-12-20", status: "todo", handoff: { to: "Product", since: "2026-12-18", status: "submitted" }, source: "Calendar", evidence: "confirmed" }
  ],

  todos: [
    { id: "d1", text: "Reply to Pooja about the price", done: false },
    { id: "d2", text: "Check the coupon fix on staging", done: false },
    { id: "d3", text: "Review the launch checklist", done: true }
  ],

  sources: [
    { id: "Gmail", connected: true }, { id: "Google Sheets", connected: true },
    { id: "Calendar", connected: true }, { id: "Drive", connected: true }
  ]
};

if (typeof module !== "undefined") module.exports = DEMO;
