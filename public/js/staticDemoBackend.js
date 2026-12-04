// Client-side static hosting fallback for GitHub Pages preview mode.
// When hosted on Node.js + MongoDB + Python (localhost / Render / Railway), real /api routes are used instead.

const STORE_KEY = "vjf_static_demo_db_v1";

const TECH_SKILLS = [
  "python", "java", "javascript", "typescript", "react", "node", "express", "mongodb",
  "sql", "postgresql", "mysql", "docker", "kubernetes", "aws", "git", "html", "css",
  "tailwind", "nlp", "machine learning", "pytorch", "pandas", "tableau", "excel",
  "figma", "prototyping", "user research", "ui/ux", "wireframing", "rest api", "jwt",
  "pytest", "playwright", "ci/cd", "security", "linux", "terraform",
];

const SOFT_SKILLS = [
  "communication", "teamwork", "leadership", "problem solving", "agile",
  "analytical thinking", "presentation", "time management", "collaboration",
];

function createInitialDb() {
  const now = Date.now();
  const companies = [
    { _id: "c1", userId: "u_rec1", name: "Nimbus Cloud", tagline: "Zero-ops cloud infrastructure for high-growth startups", description: "Building distributed compute, managed PostgreSQL, and Kubernetes control planes.", industry: "Cloud Infrastructure", size: "150-300 employees", location: "Bengaluru", website: "https://nimbuscloud.example", brandColor: "#0f766e", verificationStatus: "verified" },
    { _id: "c2", userId: "u_rec2", name: "Pixel Pulse", tagline: "Design-led consumer fintech and creator tools", description: "Crafting fast, accessible web and mobile products used by 4M+ learners.", industry: "Consumer Tech", size: "60-150 employees", location: "Pune", website: "https://pixelpulse.example", brandColor: "#2563eb", verificationStatus: "verified" },
    { _id: "c3", userId: "u_rec3", name: "DataLoom AI", tagline: "Applied machine learning and analytics for retail", description: "Demand forecasting, NLP search, and real-time KPI intelligence.", industry: "Data & AI", size: "200-400 employees", location: "Hyderabad", website: "https://dataloom.example", brandColor: "#7c3aed", verificationStatus: "verified" },
    { _id: "c4", userId: "u_rec4", name: "FinStack Labs", tagline: "Embedded treasury & instant reconciliation APIs", description: "Financial ledger infrastructure powering automated payouts.", industry: "Fintech", size: "90-180 employees", location: "Bengaluru", website: "https://finstack.example", brandColor: "#b45309", verificationStatus: "verified" },
    { _id: "c5", userId: "u_rec5", name: "Kinetix Mobility", tagline: "Connected EV fleet telemetry & charging intelligence", description: "Maximizing electric vehicle battery health and uptime.", industry: "CleanTech & IoT", size: "250-500 employees", location: "Pune", website: "https://kinetix.example", brandColor: "#be123c", verificationStatus: "pending" },
  ];

  const users = [
    { _id: "u_stu1", name: "Aarav Sharma", email: "student@jobfair.demo", pass: "Student@123", role: "student", isActive: true },
    { _id: "u_stu2", name: "Priya Nair", email: "priya@jobfair.demo", pass: "Student@123", role: "student", isActive: true },
    { _id: "u_rec1", name: "Rohan Mehta", email: "recruiter@nimbus.demo", pass: "Recruiter@123", role: "company", isActive: true },
    { _id: "u_adm1", name: "Platform Admin", email: "admin@jobfair.demo", pass: "Admin@123", role: "admin", isActive: true },
  ];

  const fairs = [
    {
      _id: "f1",
      title: "AI, Cloud & Full-Stack Virtual Job Fair 2026",
      theme: "Engineering, Data Science & Cloud",
      description: "Connect directly with verified engineering hiring managers, explore live company booths, and attend 1-on-1 screening interviews.",
      startDate: new Date(now + 2 * 86400000).toISOString(),
      endDate: new Date(now + 3 * 86400000).toISOString(),
      status: "live",
      schedule: [
        { time: "10:00 AM IST", title: "Opening Keynote: Hiring Trends in AI & Cloud", speaker: "Rohan Mehta (VP Eng, Nimbus)", track: "Main Stage" },
        { time: "11:30 AM IST", title: "Live Resume Clinics & ATS Scoring Workshop", speaker: "Ananya Verma (Pixel Pulse)", track: "Career Lab" },
        { time: "02:00 PM IST", title: "Virtual Booth Interviews & Technical Screens", speaker: "All Participating Booths", track: "Booth Rooms" },
      ],
    },
    {
      _id: "f2",
      title: "Campus & Internship Mega Hiring Fair 2026",
      theme: "Internships & Entry-Level Graduate Roles",
      description: "Dedicated virtual career expo for 2026/2027 graduates seeking paid internships and associate engineering roles.",
      startDate: new Date(now + 10 * 86400000).toISOString(),
      endDate: new Date(now + 11 * 86400000).toISOString(),
      status: "upcoming",
      schedule: [
        { time: "10:30 AM IST", title: "How Startups Evaluate Student Projects", speaker: "Sneha Kulkarni (FinStack)", track: "Main Stage" },
        { time: "01:00 PM IST", title: "Mock Coding & System Design Walkthrough", speaker: "Tech Mentors Panel", track: "Career Lab" },
      ],
    },
  ];

  const jobs = [
    { _id: "j1", companyId: "c1", title: "Full-Stack Software Engineer Intern", description: "Build customer-facing React dashboards, Node.js REST APIs, and SQL queries alongside senior platform engineers.", location: "Bengaluru", workMode: "Hybrid", jobType: "Internship", experienceLevel: "Internship", salaryMin: 420000, salaryMax: 600000, salaryDisplay: "₹35K – ₹50K / mo", skills: ["react", "node", "javascript", "sql", "git"], status: "active", jobFairId: "f1" },
    { _id: "j2", companyId: "c1", title: "Backend Cloud Engineer", description: "Design resilient microservices in Node.js and TypeScript with Docker, Kubernetes, AWS, and PostgreSQL.", location: "Bengaluru", workMode: "Hybrid", jobType: "Full-time", experienceLevel: "Mid-level", salaryMin: 1800000, salaryMax: 2800000, salaryDisplay: "₹18L – ₹28L", skills: ["node", "typescript", "postgresql", "docker", "aws", "kubernetes"], status: "active", jobFairId: "f1" },
    { _id: "j3", companyId: "c2", title: "Frontend Developer (React & UI)", description: "Craft responsive, accessible web interfaces with React, JavaScript, modern CSS, and Chart.js visualizations.", location: "Remote", workMode: "Remote", jobType: "Full-time", experienceLevel: "Entry-level", salaryMin: 900000, salaryMax: 1500000, salaryDisplay: "₹9L – ₹15L", skills: ["react", "javascript", "html", "css", "typescript"], status: "active", jobFairId: "f1" },
    { _id: "j4", companyId: "c2", title: "UI/UX Design Intern", description: "Create wireframes, interactive Figma prototypes, and conduct user research sessions.", location: "Pune", workMode: "Hybrid", jobType: "Internship", experienceLevel: "Internship", salaryMin: 300000, salaryMax: 420000, salaryDisplay: "₹25K – ₹35K / mo", skills: ["figma", "prototyping", "user research", "ui/ux", "wireframing"], status: "active", jobFairId: "f2" },
    { _id: "j5", companyId: "c3", title: "Junior Data Analyst", description: "Analyze retail KPIs using SQL, Python, Pandas, and Tableau to deliver actionable merchandising insights.", location: "Hyderabad", workMode: "Hybrid", jobType: "Full-time", experienceLevel: "Entry-level", salaryMin: 700000, salaryMax: 1200000, salaryDisplay: "₹7L – ₹12L", skills: ["python", "sql", "pandas", "excel", "tableau"], status: "active", jobFairId: "f1" },
    { _id: "j6", companyId: "c3", title: "Applied NLP & ML Engineer", description: "Train and deploy text classification, semantic matching, and forecasting models in Python, PyTorch, and Docker.", location: "Remote", workMode: "Remote", jobType: "Full-time", experienceLevel: "Mid-level", salaryMin: 2200000, salaryMax: 3400000, salaryDisplay: "₹22L – ₹34L", skills: ["python", "nlp", "machine learning", "pytorch", "docker"], status: "active", jobFairId: "f1" },
    { _id: "j7", companyId: "c4", title: "Associate Backend Engineer", description: "Develop high-integrity financial APIs with Node.js, Express, MongoDB, JWT authentication, and tests.", location: "Bengaluru", workMode: "On-site", jobType: "Full-time", experienceLevel: "Entry-level", salaryMin: 1000000, salaryMax: 1600000, salaryDisplay: "₹10L – ₹16L", skills: ["node", "express", "mongodb", "rest api", "jwt", "javascript"], status: "active", jobFairId: "f1" },
    { _id: "j8", companyId: "c4", title: "QA & Test Automation Intern", description: "Write end-to-end API and UI test suites with Playwright, Pytest, and CI/CD pipelines.", location: "Remote", workMode: "Remote", jobType: "Internship", experienceLevel: "Internship", salaryMin: 360000, salaryMax: 480000, salaryDisplay: "₹30K – ₹40K / mo", skills: ["python", "pytest", "playwright", "git", "ci/cd"], status: "active", jobFairId: "f2" },
  ];

  const resumes = [
    {
      _id: "r1",
      studentId: "u_stu1",
      fileName: "aarav-sharma-resume.txt",
      resumeScore: 86,
      scoreBreakdown: {
        contact: { score: 15, max: 15 },
        education: { score: 15, max: 15 },
        skills: { score: 22, max: 25 },
        experienceAndProjects: { score: 18, max: 25 },
        structure: { score: 16, max: 20 },
      },
      strengths: ["Complete contact details and developer links.", "Strong technical skill coverage across React, Node.js, Python & SQL."],
      suggestions: ["Quantify additional project outcomes with measurable percentages or latency improvements."],
      extractedData: {
        personalInfo: { name: "Aarav Sharma", email: "student@jobfair.demo", phone: "+91 98765 43210", location: "Bengaluru" },
        skills: { technical: ["react", "node", "javascript", "typescript", "python", "sql", "mongodb", "docker", "git"], soft: ["teamwork", "communication", "problem solving"] },
      },
    },
  ];

  const studentProfiles = [
    {
      _id: "sp1",
      userId: "u_stu1",
      headline: "B.Tech / BCA '26 · Full-Stack & AI Enthusiast",
      phone: "+91 98765 43210",
      location: "Bengaluru",
      linkedin: "https://linkedin.com/in/aarav-sharma",
      github: "https://github.com/aaravsharma",
      summary: "Final-year CS student skilled in React, Node.js, MongoDB, Python, and Docker.",
      education: [{ degree: "BCA / B.Tech CS", institution: "Gulzar Group of Institutes", year: "2026", grade: "8.8/10" }],
      skills: ["react", "node", "javascript", "typescript", "python", "sql", "mongodb", "docker", "git"],
      softSkills: ["teamwork", "communication", "problem solving"],
      experience: [{ title: "Software Engineering Intern", company: "CloudScale Systems", duration: "May 2025 - Aug 2025", highlights: ["Reduced dashboard load time by 38%."] }],
      projects: [{ name: "Virtual Career Portal", techStack: ["react", "node", "mongodb"], description: "AI resume matching prototype and interview scheduler." }],
      totalYearsExperience: 1,
      savedJobs: ["j1", "j3"],
      latestResumeId: "r1",
    },
    {
      _id: "sp2",
      userId: "u_stu2",
      headline: "Data Science & Applied NLP Graduate",
      phone: "+91 98111 22334",
      location: "Hyderabad",
      summary: "Experienced in Python, NLP, PyTorch, SQL, and Tableau.",
      education: [{ degree: "M.Sc Data Science", institution: "IIIT Hyderabad", year: "2025", grade: "9.1/10" }],
      skills: ["python", "nlp", "machine learning", "pytorch", "sql", "pandas", "tableau", "docker"],
      softSkills: ["analytical thinking", "communication"],
      experience: [{ title: "Data Science Intern", company: "RetailPulse", duration: "Jan 2025 - Jun 2025", highlights: [] }],
      projects: [],
      totalYearsExperience: 1,
      savedJobs: [],
      latestResumeId: null,
    },
  ];

  const applications = [
    { _id: "app1", jobId: "j1", companyId: "c1", studentId: "u_stu1", resumeId: "r1", coverNote: "Excited to contribute to Nimbus Cloud!", matchPercent: 92, matchedSkills: ["react", "node", "javascript", "sql", "git"], missingSkills: [], matchReasons: ["Matches 5 of 5 required skills.", "Ideal fit for students and early-career candidates."], status: "interview_scheduled", createdAt: new Date(now - 86400000).toISOString() },
    { _id: "app2", jobId: "j6", companyId: "c3", studentId: "u_stu2", resumeId: null, coverNote: "Built NLP matching pipelines.", matchPercent: 94, matchedSkills: ["python", "nlp", "machine learning", "pytorch", "docker"], missingSkills: [], matchReasons: ["Matches 5 of 5 required skills."], status: "shortlisted", createdAt: new Date(now - 43200000).toISOString() },
  ];

  const fairRegistrations = [
    { _id: "fr1", jobFairId: "f1", userId: "u_rec1", role: "company", companyId: "c1", boothCode: "BOOTH-A1", boothTagline: "Cloud & Backend Hiring Live" },
    { _id: "fr2", jobFairId: "f1", userId: "u_rec2", role: "company", companyId: "c2", boothCode: "BOOTH-A2", boothTagline: "Frontend & Design Portfolios" },
    { _id: "fr3", jobFairId: "f1", userId: "u_rec3", role: "company", companyId: "c3", boothCode: "BOOTH-B1", boothTagline: "ML & Data Analytics Team" },
    { _id: "fr4", jobFairId: "f1", userId: "u_stu1", role: "student" },
  ];

  const interviews = [
    { _id: "iv1", applicationId: "app1", jobId: "j1", companyId: "c1", studentId: "u_stu1", jobFairId: "f1", scheduledAt: new Date(now + 26 * 3600000).toISOString(), durationMinutes: 30, meetingLink: "https://meet.jit.si/nimbus-cloud-booth-a1-aarav", notes: "Live Virtual Job Fair Technical Screening", status: "scheduled" },
  ];

  const notifications = [
    { _id: "n1", userId: "u_stu1", title: "Interview Scheduled with Nimbus Cloud", message: "Your interview for Full-Stack Software Engineer Intern is confirmed for Booth A1.", type: "interview", read: false },
    { _id: "n2", userId: "u_rec1", title: "New AI-Matched Applicant", message: "Aarav Sharma applied with 92% skill match.", type: "success", read: false },
  ];

  const reports = [
    { _id: "rep1", reporterId: "u_stu2", targetType: "job", targetId: "j8", targetLabel: "QA & Test Automation Intern — FinStack Labs", reason: "Clarification requested on weekly part-time hours.", status: "open" },
  ];

  return { users, companies, fairs, jobs, resumes, studentProfiles, applications, fairRegistrations, interviews, notifications, reports };
}

function loadDb() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore corrupted store
  }
  const initial = createInitialDb();
  saveDb(initial);
  return initial;
}

function saveDb(db) {
  localStorage.setItem(STORE_KEY, JSON.stringify(db));
}

function computeMatch(profile, job) {
  const have = new Set([...(profile?.skills || []), ...(profile?.softSkills || [])].map((s) => s.toLowerCase()));
  const req = (job.skills || []).map((s) => s.toLowerCase());
  const matched = req.filter((s) => have.has(s));
  const missing = req.filter((s) => !have.has(s));
  const ratio = req.length ? matched.length / req.length : 0;
  const isEntry = ["Internship", "Entry-level"].includes(job.experienceLevel) || job.jobType === "Internship";
  const pct = Math.min(100, Math.round(ratio * 78 + (isEntry ? 16 : 10)));
  const reasons = matched.length
    ? [`Matches ${matched.length} of ${req.length} required skills (${matched.slice(0, 4).join(", ")}).`]
    : ["Partial domain overlap; upskilling on core requirements recommended."];
  if (isEntry) reasons.push("Ideal fit for students and early-career candidates.");
  return { jobId: job._id, matchPercent: pct, matchedSkills: matched, missingSkills: missing, isEntryOrInternship: isEntry, reasons };
}

function parseTextBrowser(text, filename, user) {
  const email = (text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/) || [""])[0];
  const phone = (text.match(/(\+?\d[\d\s()-]{8,16}\d)/) || [""])[0].trim();
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const name = lines.find((l) => !l.includes("@") && l.length <= 55) || user.name;
  const lower = text.toLowerCase();
  const tech = TECH_SKILLS.filter((s) => lower.includes(s));
  const soft = SOFT_SKILLS.filter((s) => lower.includes(s));
  const contactPts = (name ? 4 : 0) + (email ? 4 : 0) + (phone ? 3 : 0) + (lower.includes("github") || lower.includes("linkedin") ? 4 : 0);
  const eduPts = /\b(b\.?tech|bca|mca|b\.?sc|m\.?sc|bachelor|master)\b/i.test(text) ? 15 : 0;
  const skillPts = Math.min(18, tech.length * 2) + Math.min(7, soft.length * 2);
  const expPts = (lower.includes("intern") || lower.includes("experience") ? 12 : 0) + (lower.includes("project") ? 7 : 0) + (/\d+%/.test(text) ? 4 : 0);
  const structPts = (lower.includes("summary") ? 7 : 0) + (text.split(/\s+/).length >= 80 ? 9 : 4);
  const score = Math.min(100, contactPts + eduPts + skillPts + expPts + structPts);

  return {
    fileName: filename,
    resumeScore: score,
    scoreBreakdown: {
      contact: { score: contactPts, max: 15 },
      education: { score: eduPts, max: 15 },
      skills: { score: skillPts, max: 25 },
      experienceAndProjects: { score: expPts, max: 25 },
      structure: { score: structPts, max: 20 },
    },
    strengths: tech.length >= 4 ? [`Identified ${tech.length} technical skills.`] : [],
    suggestions: [
      ...(!phone ? ["Add a valid phone number at the top of your resume."] : []),
      ...(soft.length < 2 ? ["Highlight 2–3 soft skills like communication or teamwork."] : []),
      ...(!/\d+%/.test(text) ? ["Quantify project impact with measurable metrics (e.g., 30% faster)."] : []),
    ],
    extractedData: {
      personalInfo: { name, email, phone, location: "" },
      skills: { technical: tech, soft },
      education: eduPts ? [{ degree: "Degree detected from uploaded resume", institution: "", year: "", grade: "" }] : [],
      experience: [],
      projects: [],
    },
  };
}

export async function handleStaticApi(path, options = {}, token = "") {
  const db = loadDb();
  const method = (options.method || "GET").toUpperCase();
  const [pathname, queryStr] = path.split("?");
  const params = new URLSearchParams(queryStr || "");
  const body = options.body && !(options.body instanceof FormData) ? JSON.parse(options.body) : {};

  const currentUser = token ? db.users.find((u) => `demo_${u._id}` === token) : null;
  const companyMap = new Map(db.companies.map((c) => [c._id, c]));
  const jobMap = new Map(db.jobs.map((j) => [j._id, j]));
  const userMap = new Map(db.users.map((u) => [u._id, u]));

  const populateJob = (j) => ({ ...j, companyId: companyMap.get(j.companyId) || null });

  // Auth routes
  if (pathname === "/auth/login" && method === "POST") {
    const user = db.users.find((u) => u.email.toLowerCase() === String(body.email || "").trim().toLowerCase());
    if (!user || user.pass !== body.password) throw new Error("Invalid email or password.");
    const profile = user.role === "student" ? db.studentProfiles.find((p) => p.userId === user._id) : db.companies.find((c) => c.userId === user._id);
    return { token: `demo_${user._id}`, user: { id: user._id, name: user.name, email: user.email, role: user.role }, profile };
  }

  if (pathname === "/auth/register" && method === "POST") {
    if (db.users.some((u) => u.email === body.email)) throw new Error("Email already exists.");
    const id = `u_${Date.now()}`;
    const role = body.role === "company" ? "company" : "student";
    const user = { _id: id, name: body.name, email: body.email, pass: body.password, role, isActive: true };
    db.users.push(user);
    let profile = null;
    if (role === "student") {
      profile = { _id: `sp_${id}`, userId: id, headline: "Student", skills: [], softSkills: [], education: [], experience: [], projects: [], savedJobs: [], totalYearsExperience: 0 };
      db.studentProfiles.push(profile);
    } else {
      profile = { _id: `c_${id}`, userId: id, name: body.companyName || `${body.name} Tech`, industry: "Technology", location: "Bengaluru", size: "10-50", verificationStatus: "pending", brandColor: "#0f766e" };
      db.companies.push(profile);
    }
    saveDb(db);
    return { token: `demo_${id}`, user: { id, name: user.name, email: user.email, role }, profile };
  }

  if (pathname === "/auth/logout") return { ok: true };
  if (pathname === "/auth/me") {
    if (!currentUser) throw new Error("Authentication required.");
    const profile = currentUser.role === "student" ? db.studentProfiles.find((p) => p.userId === currentUser._id) : db.companies.find((c) => c.userId === currentUser._id);
    return { user: { id: currentUser._id, name: currentUser.name, email: currentUser.email, role: currentUser.role }, profile };
  }

  // Public overview
  if (pathname === "/overview") {
    const verified = db.companies.filter((c) => c.verificationStatus === "verified");
    return {
      stats: {
        students: db.users.filter((u) => u.role === "student").length,
        companies: verified.length,
        jobs: db.jobs.filter((j) => j.status === "active").length,
        applications: db.applications.length,
      },
      fairs: db.fairs,
      featuredJobs: db.jobs.filter((j) => j.status === "active").slice(0, 6).map(populateJob),
      featuredCompanies: verified.map((c) => ({ ...c, openJobsCount: db.jobs.filter((j) => j.companyId === c._id && j.status === "active").length })),
    };
  }

  if (pathname === "/jobs") {
    let list = db.jobs.filter((j) => j.status === "active").map(populateJob);
    const q = (params.get("q") || "").toLowerCase();
    const loc = (params.get("location") || "").toLowerCase();
    const wm = params.get("workMode");
    const jt = params.get("jobType");
    const el = params.get("experienceLevel");
    const sal = Number(params.get("minSalary") || 0);
    const sk = (params.get("skill") || "").toLowerCase();
    if (q) list = list.filter((j) => j.title.toLowerCase().includes(q) || j.description.toLowerCase().includes(q) || j.skills.some((s) => s.includes(q)) || (j.companyId?.name || "").toLowerCase().includes(q));
    if (loc && loc !== "all") list = list.filter((j) => j.location.toLowerCase().includes(loc));
    if (wm && wm !== "all") list = list.filter((j) => j.workMode === wm);
    if (jt && jt !== "all") list = list.filter((j) => j.jobType === jt);
    if (el && el !== "all") list = list.filter((j) => j.experienceLevel === el);
    if (sal > 0) list = list.filter((j) => j.salaryMax >= sal);
    if (sk) {
      const reqs = sk.split(",").map((s) => s.trim()).filter(Boolean);
      list = list.filter((j) => reqs.some((r) => j.skills.includes(r)));
    }
    if (currentUser?.role === "student") {
      const sp = db.studentProfiles.find((p) => p.userId === currentUser._id);
      list = list.map((j) => ({ ...j, aiMatch: computeMatch(sp, j) }));
    }
    return list;
  }

  if (pathname.startsWith("/jobs/")) {
    const id = pathname.split("/")[2];
    const job = jobMap.get(id);
    if (!job) throw new Error("Job not found.");
    const sp = currentUser?.role === "student" ? db.studentProfiles.find((p) => p.userId === currentUser._id) : null;
    return { ...populateJob(job), aiMatch: sp ? computeMatch(sp, job) : null };
  }

  if (pathname === "/companies") {
    return db.companies.map((c) => ({ ...c, openJobsCount: db.jobs.filter((j) => j.companyId === c._id && j.status === "active").length }));
  }

  if (pathname.startsWith("/companies/")) {
    const id = pathname.split("/")[2];
    const c = companyMap.get(id);
    if (!c) throw new Error("Company not found.");
    return { ...c, jobs: db.jobs.filter((j) => j.companyId === c._id && j.status === "active") };
  }

  if (pathname === "/fairs") {
    return db.fairs.map((f) => {
      const regs = db.fairRegistrations.filter((r) => r.jobFairId === f._id);
      return {
        ...f,
        boothsCount: regs.filter((r) => r.role === "company").length,
        participantsCount: regs.length,
        isRegistered: currentUser ? regs.some((r) => r.userId === currentUser._id) : false,
      };
    });
  }

  if (pathname.startsWith("/fairs/")) {
    const id = pathname.split("/")[2];
    const f = db.fairs.find((x) => x._id === id);
    if (!f) throw new Error("Fair not found.");
    const regs = db.fairRegistrations.filter((r) => r.jobFairId === f._id);
    const booths = regs.filter((r) => r.role === "company").map((r) => ({
      boothCode: r.boothCode,
      boothTagline: r.boothTagline,
      company: companyMap.get(r.companyId),
      jobs: db.jobs.filter((j) => j.companyId === r.companyId && j.status === "active"),
    })).filter((b) => b.company);
    const participants = regs.map((r) => ({ name: userMap.get(r.userId)?.name || "Participant", role: r.role, boothCode: r.boothCode || "" }));
    return { ...f, booths, participants, isRegistered: currentUser ? regs.some((r) => r.userId === currentUser._id) : false };
  }

  if (pathname === "/contact" && method === "POST") return { ok: true };
  if (pathname === "/reports" && method === "POST") {
    db.reports.push({ _id: `rep_${Date.now()}`, reporterId: currentUser?._id, ...body, status: "open" });
    saveDb(db);
    return { ok: true };
  }

  // Student routes
  if (pathname === "/student/profile") {
    const sp = db.studentProfiles.find((p) => p.userId === currentUser._id);
    if (method === "GET") {
      const latestResumeId = sp.latestResumeId ? db.resumes.find((r) => r._id === sp.latestResumeId) : null;
      return { user: currentUser, profile: { ...sp, latestResumeId } };
    }
    Object.assign(sp, {
      ...body,
      skills: String(body.skills || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean),
      softSkills: String(body.softSkills || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean),
    });
    saveDb(db);
    return { ok: true, profile: sp };
  }

  if (pathname === "/student/resume" && method === "POST") {
    const file = options.body?.get?.("resume");
    const text = file ? await file.text() : "React Node Python SQL";
    const analyzed = parseTextBrowser(text, file?.name || "resume.txt", currentUser);
    const resume = { _id: `r_${Date.now()}`, studentId: currentUser._id, ...analyzed };
    db.resumes.unshift(resume);
    const sp = db.studentProfiles.find((p) => p.userId === currentUser._id);
    sp.latestResumeId = resume._id;
    if (analyzed.extractedData.skills.technical.length) sp.skills = analyzed.extractedData.skills.technical;
    if (analyzed.extractedData.skills.soft.length) sp.softSkills = analyzed.extractedData.skills.soft;
    if (analyzed.extractedData.personalInfo.phone) sp.phone = analyzed.extractedData.personalInfo.phone;
    saveDb(db);
    const matches = db.jobs.filter((j) => j.status === "active").map((j) => ({ ...computeMatch(sp, j), job: populateJob(j) })).sort((a, b) => b.matchPercent - a.matchPercent);
    return { resume, profile: sp, matches };
  }

  if (pathname === "/student/recommendations") {
    const sp = db.studentProfiles.find((p) => p.userId === currentUser._id);
    const allMatches = db.jobs.filter((j) => j.status === "active").map((j) => ({ ...computeMatch(sp, j), job: populateJob(j) })).sort((a, b) => b.matchPercent - a.matchPercent);
    return { allMatches, entryAndInternships: allMatches.filter((m) => m.isEntryOrInternship) };
  }

  if (pathname === "/student/saved-jobs") {
    const sp = db.studentProfiles.find((p) => p.userId === currentUser._id);
    return (sp.savedJobs || []).map((id) => jobMap.get(id)).filter(Boolean).map(populateJob);
  }

  if (pathname.startsWith("/student/saved-jobs/") && method === "POST") {
    const jobId = pathname.split("/")[3];
    const sp = db.studentProfiles.find((p) => p.userId === currentUser._id);
    const has = sp.savedJobs.includes(jobId);
    sp.savedJobs = has ? sp.savedJobs.filter((id) => id !== jobId) : [...sp.savedJobs, jobId];
    saveDb(db);
    return { saved: !has, savedJobIds: sp.savedJobs };
  }

  if (pathname === "/student/apply" && method === "POST") {
    if (db.applications.some((a) => a.jobId === body.jobId && a.studentId === currentUser._id)) throw new Error("You have already applied to this job.");
    const job = jobMap.get(body.jobId);
    const sp = db.studentProfiles.find((p) => p.userId === currentUser._id);
    const m = computeMatch(sp, job);
    const app = { _id: `app_${Date.now()}`, jobId: job._id, companyId: job.companyId, studentId: currentUser._id, resumeId: sp.latestResumeId, coverNote: body.coverNote || "", ...m, status: "applied", createdAt: new Date().toISOString() };
    db.applications.push(app);
    saveDb(db);
    return { ok: true, application: app };
  }

  if (pathname === "/student/applications") {
    return db.applications.filter((a) => a.studentId === currentUser._id).map((a) => ({ ...a, jobId: jobMap.get(a.jobId), companyId: companyMap.get(a.companyId) }));
  }

  if (pathname.startsWith("/student/fairs/") && method === "POST") {
    const fairId = pathname.split("/")[3];
    if (!db.fairRegistrations.some((r) => r.jobFairId === fairId && r.userId === currentUser._id)) {
      db.fairRegistrations.push({ _id: `fr_${Date.now()}`, jobFairId: fairId, userId: currentUser._id, role: "student" });
      saveDb(db);
    }
    return { ok: true };
  }

  if (pathname === "/student/interviews") {
    return db.interviews.filter((iv) => iv.studentId === currentUser._id).map((iv) => ({ ...iv, jobId: jobMap.get(iv.jobId), companyId: companyMap.get(iv.companyId) }));
  }

  if (pathname === "/student/interviews/book" && method === "POST") {
    const job = jobMap.get(body.jobId);
    const iv = { _id: `iv_${Date.now()}`, jobId: job._id, companyId: job.companyId, studentId: currentUser._id, jobFairId: body.jobFairId || null, scheduledAt: new Date(Date.now() + 86400000).toISOString(), durationMinutes: 25, meetingLink: `https://meet.jit.si/vjf-booth-${Date.now().toString(36)}`, notes: "Virtual Job Fair Booth Slot", status: "scheduled" };
    db.interviews.push(iv);
    saveDb(db);
    return { ok: true, interview: iv };
  }

  if (pathname === "/student/notifications") return db.notifications.filter((n) => n.userId === currentUser._id);
  if (pathname.startsWith("/student/notifications/") && method === "PATCH") {
    const id = pathname.split("/")[3];
    const n = db.notifications.find((x) => x._id === id);
    if (n) n.read = true;
    saveDb(db);
    return { ok: true };
  }

  // Company routes
  const myComp = currentUser ? db.companies.find((c) => c.userId === currentUser._id) : null;
  if (pathname === "/company/profile") {
    if (method === "GET") return { user: currentUser, company: myComp };
    Object.assign(myComp, body);
    saveDb(db);
    return { ok: true, company: myComp };
  }
  if (pathname === "/company/jobs") {
    if (method === "GET") return db.jobs.filter((j) => j.companyId === myComp._id).map((j) => ({ ...j, applicantCount: db.applications.filter((a) => a.jobId === j._id).length }));
    const job = { _id: `j_${Date.now()}`, companyId: myComp._id, ...body, skills: String(body.skills || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean), status: "active" };
    db.jobs.unshift(job);
    saveDb(db);
    return { ok: true, job };
  }
  if (pathname.startsWith("/company/jobs/")) {
    const id = pathname.split("/")[3];
    if (method === "DELETE") { db.jobs = db.jobs.filter((j) => j._id !== id); saveDb(db); return { ok: true }; }
    const job = jobMap.get(id);
    if (job) Object.assign(job, { ...body, skills: Array.isArray(body.skills) ? body.skills : String(body.skills || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean) });
    saveDb(db);
    return { ok: true, job };
  }
  if (pathname === "/company/applicants") {
    return db.applications.filter((a) => a.companyId === myComp._id).map((a) => ({
      ...a,
      jobId: jobMap.get(a.jobId),
      studentId: userMap.get(a.studentId),
      resumeId: db.resumes.find((r) => r._id === a.resumeId) || null,
      studentProfile: db.studentProfiles.find((p) => p.userId === a.studentId) || null,
    }));
  }
  if (pathname.startsWith("/company/applications/") && method === "PATCH") {
    const id = pathname.split("/")[3];
    const app = db.applications.find((a) => a._id === id);
    if (app) app.status = body.status;
    saveDb(db);
    return { ok: true, application: app };
  }
  if (pathname === "/company/candidates") {
    const job = jobMap.get(params.get("jobId")) || db.jobs.find((j) => j.companyId === myComp._id);
    return {
      targetJob: job,
      candidates: db.studentProfiles.map((sp) => ({ ...sp, userId: userMap.get(sp.userId), aiMatch: job ? computeMatch(sp, job) : null })),
    };
  }
  if (pathname === "/company/interviews") {
    if (method === "GET") return db.interviews.filter((iv) => iv.companyId === myComp._id).map((iv) => ({ ...iv, jobId: jobMap.get(iv.jobId), studentId: userMap.get(iv.studentId) }));
    const app = db.applications.find((a) => a._id === body.applicationId);
    const iv = { _id: `iv_${Date.now()}`, applicationId: app?._id, jobId: app.jobId, companyId: myComp._id, studentId: app.studentId, scheduledAt: body.scheduledAt, durationMinutes: body.durationMinutes || 30, meetingLink: body.meetingLink || `https://meet.jit.si/vjf-${Date.now().toString(36)}`, notes: body.notes || "", status: "scheduled" };
    if (app) app.status = "interview_scheduled";
    db.interviews.push(iv);
    saveDb(db);
    return { ok: true, interview: iv };
  }
  if (pathname === "/company/analytics") {
    const cJobs = db.jobs.filter((j) => j.companyId === myComp._id);
    const cApps = db.applications.filter((a) => a.companyId === myComp._id);
    const statusCounts = { applied: 0, reviewing: 0, shortlisted: 0, interview_scheduled: 0, offered: 0, rejected: 0 };
    cApps.forEach((a) => { statusCounts[a.status] = (statusCounts[a.status] || 0) + 1; });
    return {
      totals: { jobs: cJobs.length, activeJobs: cJobs.filter((j) => j.status === "active").length, applications: cApps.length, interviews: db.interviews.filter((i) => i.companyId === myComp._id).length, avgMatchPercent: cApps.length ? Math.round(cApps.reduce((s, a) => s + a.matchPercent, 0) / cApps.length) : 0 },
      statusCounts,
      applicationsPerJob: cJobs.map((j) => ({ title: j.title, count: cApps.filter((a) => a.jobId === j._id).length })),
    };
  }
  if (pathname === "/company/notifications") return db.notifications.filter((n) => n.userId === currentUser._id);

  // Admin routes
  if (pathname === "/admin/overview") {
    const appsByStatus = { applied: 0, reviewing: 0, shortlisted: 0, interview_scheduled: 0, offered: 0, rejected: 0 };
    db.applications.forEach((a) => { appsByStatus[a.status] = (appsByStatus[a.status] || 0) + 1; });
    const jobsByWorkMode = { Remote: 0, Hybrid: 0, "On-site": 0 };
    const jobsByType = { "Full-time": 0, "Part-time": 0, Internship: 0 };
    db.jobs.forEach((j) => { jobsByWorkMode[j.workMode] = (jobsByWorkMode[j.workMode] || 0) + 1; jobsByType[j.jobType] = (jobsByType[j.jobType] || 0) + 1; });
    return {
      totals: {
        users: db.users.length,
        students: db.users.filter((u) => u.role === "student").length,
        companies: db.companies.length,
        verifiedCompanies: db.companies.filter((c) => c.verificationStatus === "verified").length,
        pendingCompanies: db.companies.filter((c) => c.verificationStatus === "pending").length,
        jobs: db.jobs.length,
        activeJobs: db.jobs.filter((j) => j.status === "active").length,
        applications: db.applications.length,
        fairs: db.fairs.length,
        openReports: db.reports.filter((r) => r.status === "open").length,
      },
      charts: { appsByStatus, jobsByWorkMode, jobsByType },
    };
  }
  if (pathname === "/admin/users") return db.users;
  if (pathname.startsWith("/admin/users/") && method === "PATCH") {
    const u = db.users.find((x) => x._id === pathname.split("/")[3]);
    if (u) u.isActive = body.isActive;
    saveDb(db);
    return { ok: true };
  }
  if (pathname === "/admin/companies") return db.companies.map((c) => ({ ...c, userId: userMap.get(c.userId) }));
  if (pathname.startsWith("/admin/companies/") && method === "PATCH") {
    const c = db.companies.find((x) => x._id === pathname.split("/")[3]);
    if (c) c.verificationStatus = body.verificationStatus;
    saveDb(db);
    return { ok: true };
  }
  if (pathname === "/admin/jobs") return db.jobs.map(populateJob);
  if (pathname.startsWith("/admin/jobs/")) {
    const id = pathname.split("/")[3];
    if (method === "DELETE") { db.jobs = db.jobs.filter((j) => j._id !== id); saveDb(db); return { ok: true }; }
    const j = jobMap.get(id);
    if (j) j.status = body.status;
    saveDb(db);
    return { ok: true };
  }
  if (pathname === "/admin/fairs") {
    if (method === "GET") return db.fairs.map((f) => ({ ...f, registrations: db.fairRegistrations.filter((r) => r.jobFairId === f._id).length }));
    const f = { _id: `f_${Date.now()}`, ...body, endDate: body.startDate, schedule: [] };
    db.fairs.push(f);
    saveDb(db);
    return { ok: true, fair: f };
  }
  if (pathname === "/admin/applications") return db.applications.map((a) => ({ ...a, jobId: jobMap.get(a.jobId), companyId: companyMap.get(a.companyId), studentId: userMap.get(a.studentId) }));
  if (pathname === "/admin/reports") return db.reports.map((r) => ({ ...r, reporterId: userMap.get(r.reporterId) }));
  if (pathname.startsWith("/admin/reports/") && method === "PATCH") {
    const r = db.reports.find((x) => x._id === pathname.split("/")[3]);
    if (r) r.status = body.status;
    saveDb(db);
    return { ok: true };
  }

  return { ok: true };
}
