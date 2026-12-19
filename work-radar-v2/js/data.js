/* Made-up demo data for Brightwater Stores. The date is fixed so the story always reads the same. */
var DEMO = {
  today: "2026-12-18",
  company: "Brightwater Stores",
  viewer: "varun",
  project: { name: "Spring bundle launch", goes_live: "2026-12-21", owner: "pooja" },

  /* Three launch tracks inside the Spring bundle launch. Each task belongs to one. */
  tracks: [
    { id: "build", name: "Bundle price and build", goes_live: "2026-12-21", owner: "pooja" },
    { id: "stores", name: "Store and support readiness", goes_live: "2026-12-21", owner: "dhruvshree" },
    { id: "sales", name: "Sales and stock", goes_live: "2026-12-22", owner: "karan" }
  ],

  people: [
    { id: "varunk", name: "Varun Kumar", title: "Head & CEO", team: "Leadership", role: "manager", email: "varun.kumar@skillnavora.in", away: false },
    { id: "varun", name: "Varun Jindal", title: "Business Analyst", team: "Product", role: "manager", email: "varun@skillnavora.in", away: false },
    { id: "pooja", name: "Pooja Kulkarni", title: "Product Designer", team: "Product", role: "lead", away: false },
    { id: "rohan", name: "Rohan Arora", title: "Content Strategist", team: "Marketing", role: "member", away: false },
    { id: "mohit", name: "Mohit Sethi", title: "Marketing Manager", team: "Marketing", role: "lead", away: false },
    { id: "archit", name: "Archit Chaudhary", title: "Senior Software Engineer", team: "Engineering", role: "lead", away: false },
    { id: "anagha", name: "Anagha Dhande", title: "Social Media Manager", team: "Design", role: "member", away: true, awayNote: "On leave until 4 Jan" },
    { id: "dhruvshree", name: "Dhruvshree Mukharjee", title: "AI Developer", team: "Support", role: "lead", away: false },
    { id: "karan", name: "Karan Mehta", title: "Sales Executive", team: "Sales", role: "member", away: false },
    { id: "neha", name: "Neha Iyer", title: "Finance Manager", team: "Finance", role: "lead", away: false },
    /* Virtual team members: part of the 20-person team, with no tasks of their own in this demo. */
    { id: "aarav", name: "Aarav Malhotra", title: "Full-stack Developer", team: "Engineering", role: "member", away: false },
    { id: "ishita", name: "Ishita Verma", title: "QA Engineer", team: "Engineering", role: "member", away: false },
    { id: "kabir", name: "Kabir Singh", title: "Data Analyst", team: "Product", role: "member", away: false },
    { id: "meera", name: "Meera Joshi", title: "UX Researcher", team: "Design", role: "member", away: false },
    { id: "tanvi", name: "Tanvi Desai", title: "Graphic Designer", team: "Design", role: "member", away: false },
    { id: "sana", name: "Sana Qureshi", title: "Support Executive", team: "Support", role: "member", away: false },
    { id: "vikram", name: "Vikram Nair", title: "Customer Success Lead", team: "Support", role: "member", away: false },
    { id: "divya", name: "Divya Menon", title: "Sales Manager", team: "Sales", role: "lead", away: false },
    { id: "rahul", name: "Rahul Bose", title: "Accounts Executive", team: "Finance", role: "member", away: false },
    { id: "ananya", name: "Ananya Rao", title: "Content Writer", team: "Marketing", role: "member", away: false }
  ],


  /* status: todo | doing | done. blockedBy: id of the task it waits for.
     handoff: { to, since, status } where status is waiting | changes | submitted | accepted.
     source: where the work was first seen (demo only). */
  tasks: [
    { id: "T1", track: "build", title: "Approve the bundle price", team: "Product", owner: "pooja", due: "2026-12-18", status: "doing", critical: true, customer: true, source: "Jira", acceptance: "Price signed off by Finance and Product", evidence: "confirmed" },
    { id: "T2", track: "build", title: "Approve discount limits", team: "Finance", owner: "neha", due: "2026-12-18", status: "doing", critical: true, source: "Email", evidence: "confirmed" },
    { id: "T3", track: "build", title: "Write the store-page copy", team: "Marketing", owner: "rohan", due: "2026-12-19", status: "todo", customer: true, blockedBy: "T1", source: "Slack", evidence: "confirmed" },
    { id: "T4", track: "build", title: "Build the bundle banner", team: "Engineering", owner: "archit", due: "2026-12-20", status: "todo", blockedBy: "T1", handoff: { to: "Design", since: "2026-12-17", status: "waiting" }, source: "GitHub", acceptance: "Banner shows on mobile and desktop", evidence: "confirmed" },
    { id: "T5", track: "build", title: "Review the bundle banner design", team: "Design", owner: null, due: "2026-12-19", status: "todo", blockedBy: "T4", source: "Figma", evidence: "inferred" },
    { id: "T6", track: "stores", title: "Brief store staff on bundle returns", team: "Support", owner: "dhruvshree", due: "2026-12-17", status: "todo", customer: true, blockedBy: "T1", source: "Email", evidence: "confirmed" },
    { id: "T7", track: "build", title: "Launch readiness checklist", team: "Product", owner: "pooja", due: "2026-12-21", status: "todo", critical: true, blockedBy: "T2", source: "Jira", evidence: "confirmed" },
    { id: "T8", track: "sales", title: "Update the supplier stock sheet", team: "Sales", owner: "karan", due: "2026-12-23", status: "todo", source: "Google Sheets", evidence: "confirmed" },
    { id: "T9", track: "sales", title: "Pick the launch photos", team: "Marketing", owner: "rohan", due: "2026-12-22", status: "done", source: "Drive", evidence: "confirmed" },
    { id: "T10", track: "build", title: "Fix the checkout coupon bug", team: "Engineering", owner: "archit", due: "2026-12-18", status: "doing", critical: true, customer: true, source: "GitHub", acceptance: "Coupon applies once and totals match", evidence: "confirmed" },
    { id: "T11", track: "sales", title: "Send the launch email to Sales", team: "Marketing", owner: "mohit", due: "2026-12-19", status: "todo", handoff: { to: "Sales", since: "2026-12-16", status: "changes", note: "Add the discount limit to the email" }, source: "Email", evidence: "confirmed" },
    { id: "T12", track: "stores", title: "Confirm support rota for launch week", team: "Support", owner: "dhruvshree", due: "2026-12-20", status: "todo", handoff: { to: "Product", since: "2026-12-18", status: "submitted" }, source: "Calendar", evidence: "confirmed" }
  ],

  /* Today's meetings. "raise" is the task each meeting should move forward. */
  meetings: [
    { time: "09:30", title: "Standup", who: "Team", state: "done" },
    { time: "11:00", title: "Payments sync", who: "Archit Chaudhary +4, You", raise: "T2", state: "next" },
    { time: "13:00", title: "1:1 with Pooja Kulkarni", who: "Pooja Kulkarni, You", raise: "T7", state: "" },
    { time: "15:00", title: "Release review", who: "Ines Costa (Finance) +1, You", raise: "T1", state: "" }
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
