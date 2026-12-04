const bcrypt = require("bcryptjs");
const {
  User,
  StudentProfile,
  CompanyProfile,
  Resume,
  Job,
  Application,
  JobFair,
  FairRegistration,
  Interview,
  Notification,
  Report,
} = require("./models");
const { analyzeResumeBuffer } = require("./services/pythonAi");

async function seedDatabase() {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0) return;

  const [studentHash, recruiterHash, adminHash] = await Promise.all([
    bcrypt.hash("Student@123", 10),
    bcrypt.hash("Recruiter@123", 10),
    bcrypt.hash("Admin@123", 10),
  ]);

  const adminUser = await User.create({
    name: "Platform Admin",
    email: "admin@jobfair.demo",
    passwordHash: adminHash,
    role: "admin",
  });

  const studentUser1 = await User.create({
    name: "Aarav Sharma",
    email: "student@jobfair.demo",
    passwordHash: studentHash,
    role: "student",
  });

  const studentUser2 = await User.create({
    name: "Priya Nair",
    email: "priya@jobfair.demo",
    passwordHash: studentHash,
    role: "student",
  });

  const companyAccounts = await Promise.all([
    User.create({ name: "Rohan Mehta", email: "recruiter@nimbus.demo", passwordHash: recruiterHash, role: "company" }),
    User.create({ name: "Ananya Verma", email: "talent@pixelpulse.demo", passwordHash: recruiterHash, role: "company" }),
    User.create({ name: "Vikram Rao", email: "hiring@dataloom.demo", passwordHash: recruiterHash, role: "company" }),
    User.create({ name: "Sneha Kulkarni", email: "careers@finstack.demo", passwordHash: recruiterHash, role: "company" }),
    User.create({ name: "Kabir Singh", email: "jobs@kinetix.demo", passwordHash: recruiterHash, role: "company" }),
  ]);

  const companies = await CompanyProfile.insertMany([
    {
      userId: companyAccounts[0]._id,
      name: "Nimbus Cloud",
      tagline: "Zero-ops cloud infrastructure for high-growth startups",
      description: "Building distributed compute, managed PostgreSQL, and Kubernetes control planes across APAC.",
      industry: "Cloud Infrastructure",
      size: "150-300 employees",
      location: "Bengaluru",
      website: "https://nimbuscloud.example",
      brandColor: "#0f766e",
      verificationStatus: "verified",
    },
    {
      userId: companyAccounts[1]._id,
      name: "Pixel Pulse",
      tagline: "Design-led consumer fintech and creator tools",
      description: "Crafting fast, accessible web and mobile products used by 4M+ learners and creators.",
      industry: "Consumer Tech",
      size: "60-150 employees",
      location: "Pune",
      website: "https://pixelpulse.example",
      brandColor: "#2563eb",
      verificationStatus: "verified",
    },
    {
      userId: companyAccounts[2]._id,
      name: "DataLoom AI",
      tagline: "Applied machine learning and analytics for retail",
      description: "Demand forecasting, NLP search, and real-time KPI intelligence for modern commerce.",
      industry: "Data & AI",
      size: "200-400 employees",
      location: "Hyderabad",
      website: "https://dataloom.example",
      brandColor: "#7c3aed",
      verificationStatus: "verified",
    },
    {
      userId: companyAccounts[3]._id,
      name: "FinStack Labs",
      tagline: "Embedded treasury & instant reconciliation APIs",
      description: "Financial ledger infrastructure powering automated payouts and compliance workflows.",
      industry: "Fintech",
      size: "90-180 employees",
      location: "Bengaluru",
      website: "https://finstack.example",
      brandColor: "#b45309",
      verificationStatus: "verified",
    },
    {
      userId: companyAccounts[4]._id,
      name: "Kinetix Mobility",
      tagline: "Connected EV fleet telemetry & charging intelligence",
      description: "Maximizing commercial electric vehicle battery health, route planning, and uptime.",
      industry: "CleanTech & IoT",
      size: "250-500 employees",
      location: "Pune",
      website: "https://kinetix.example",
      brandColor: "#be123c",
      verificationStatus: "pending",
    },
  ]);

  const now = Date.now();
  const fairs = await JobFair.insertMany([
    {
      title: "AI, Cloud & Full-Stack Virtual Job Fair 2026",
      theme: "Engineering, Data Science & Cloud",
      description: "Connect directly with verified engineering hiring managers, explore live company booths, and attend 1-on-1 screening interviews.",
      startDate: new Date(now + 2 * 24 * 3600 * 1000),
      endDate: new Date(now + 3 * 24 * 3600 * 1000),
      status: "live",
      schedule: [
        { time: "10:00 AM IST", title: "Opening Keynote: Hiring Trends in AI & Cloud", speaker: "Rohan Mehta (VP Eng, Nimbus)", track: "Main Stage" },
        { time: "11:30 AM IST", title: "Live Resume Clinics & ATS Scoring Workshop", speaker: "Ananya Verma (Pixel Pulse)", track: "Career Lab" },
        { time: "02:00 PM IST", title: "Virtual Booth Interviews & Technical Screens", speaker: "All Participating Booths", track: "Booth Rooms" },
        { time: "04:30 PM IST", title: "AMA: Breaking into ML & Data Engineering", speaker: "Vikram Rao (DataLoom AI)", track: "Main Stage" },
      ],
    },
    {
      title: "Campus & Internship Mega Hiring Fair 2026",
      theme: "Internships & Entry-Level Graduate Roles",
      description: "Dedicated virtual career expo for 2026/2027 graduates seeking paid internships, apprenticeships, and associate engineering roles.",
      startDate: new Date(now + 10 * 24 * 3600 * 1000),
      endDate: new Date(now + 11 * 24 * 3600 * 1000),
      status: "upcoming",
      schedule: [
        { time: "10:30 AM IST", title: "How Startups Evaluate Student Projects", speaker: "Sneha Kulkarni (FinStack)", track: "Main Stage" },
        { time: "01:00 PM IST", title: "Mock Coding & System Design Walkthrough", speaker: "Tech Mentors Panel", track: "Career Lab" },
      ],
    },
  ]);

  const jobs = await Job.insertMany([
    {
      companyId: companies[0]._id,
      title: "Full-Stack Software Engineer Intern",
      description: "Build customer-facing React dashboards, Node.js REST APIs, and PostgreSQL queries alongside senior platform engineers.",
      location: "Bengaluru",
      workMode: "Hybrid",
      jobType: "Internship",
      experienceLevel: "Internship",
      salaryMin: 420000,
      salaryMax: 600000,
      salaryDisplay: "₹35K – ₹50K / mo",
      skills: ["react", "node", "javascript", "sql", "git"],
      jobFairId: fairs[0]._id,
    },
    {
      companyId: companies[0]._id,
      title: "Backend Cloud Engineer",
      description: "Design resilient microservices in Node.js and TypeScript with Docker, Kubernetes, AWS, and PostgreSQL.",
      location: "Bengaluru",
      workMode: "Hybrid",
      jobType: "Full-time",
      experienceLevel: "Mid-level",
      salaryMin: 1800000,
      salaryMax: 2800000,
      salaryDisplay: "₹18L – ₹28L",
      skills: ["node", "typescript", "postgresql", "docker", "aws", "kubernetes"],
      jobFairId: fairs[0]._id,
    },
    {
      companyId: companies[1]._id,
      title: "Frontend Developer (React & UI)",
      description: "Craft responsive, accessible web interfaces with React, JavaScript, modern CSS, and Chart.js visualizations.",
      location: "Remote",
      workMode: "Remote",
      jobType: "Full-time",
      experienceLevel: "Entry-level",
      salaryMin: 900000,
      salaryMax: 1500000,
      salaryDisplay: "₹9L – ₹15L",
      skills: ["react", "javascript", "html", "css", "typescript"],
      jobFairId: fairs[0]._id,
    },
    {
      companyId: companies[1]._id,
      title: "UI/UX Design Intern",
      description: "Create wireframes, interactive Figma prototypes, and conduct user research sessions for consumer mobile apps.",
      location: "Pune",
      workMode: "Hybrid",
      jobType: "Internship",
      experienceLevel: "Internship",
      salaryMin: 300000,
      salaryMax: 420000,
      salaryDisplay: "₹25K – ₹35K / mo",
      skills: ["figma", "prototyping", "user research", "ui/ux", "wireframing"],
      jobFairId: fairs[1]._id,
    },
    {
      companyId: companies[2]._id,
      title: "Junior Data Analyst",
      description: "Analyze retail KPIs using SQL, Python, Pandas, and Power BI/Tableau to deliver actionable merchandising insights.",
      location: "Hyderabad",
      workMode: "Hybrid",
      jobType: "Full-time",
      experienceLevel: "Entry-level",
      salaryMin: 700000,
      salaryMax: 1200000,
      salaryDisplay: "₹7L – ₹12L",
      skills: ["python", "sql", "pandas", "excel", "tableau"],
      jobFairId: fairs[0]._id,
    },
    {
      companyId: companies[2]._id,
      title: "Applied NLP & ML Engineer",
      description: "Train and deploy text classification, semantic matching, and forecasting models in Python, PyTorch, and Docker.",
      location: "Remote",
      workMode: "Remote",
      jobType: "Full-time",
      experienceLevel: "Mid-level",
      salaryMin: 2200000,
      salaryMax: 3400000,
      salaryDisplay: "₹22L – ₹34L",
      skills: ["python", "nlp", "machine learning", "pytorch", "docker"],
      jobFairId: fairs[0]._id,
    },
    {
      companyId: companies[3]._id,
      title: "Associate Backend Engineer",
      description: "Develop high-integrity financial APIs with Node.js, Express, MongoDB, JWT authentication, and automated test suites.",
      location: "Bengaluru",
      workMode: "On-site",
      jobType: "Full-time",
      experienceLevel: "Entry-level",
      salaryMin: 1000000,
      salaryMax: 1600000,
      salaryDisplay: "₹10L – ₹16L",
      skills: ["node", "express", "mongodb", "rest api", "jwt", "javascript"],
      jobFairId: fairs[0]._id,
    },
    {
      companyId: companies[3]._id,
      title: "QA & Test Automation Intern",
      description: "Write end-to-end API and UI test suites with Playwright, Pytest, and CI/CD pipelines.",
      location: "Remote",
      workMode: "Remote",
      jobType: "Internship",
      experienceLevel: "Internship",
      salaryMin: 360000,
      salaryMax: 480000,
      salaryDisplay: "₹30K – ₹40K / mo",
      skills: ["python", "pytest", "playwright", "git", "ci/cd"],
      jobFairId: fairs[1]._id,
    },
    {
      companyId: companies[0]._id,
      title: "Senior Platform Security Architect",
      description: "Lead cloud security posture, zero-trust IAM, Kubernetes hardening, and threat modeling across multi-region clusters.",
      location: "Remote",
      workMode: "Remote",
      jobType: "Full-time",
      experienceLevel: "Senior",
      salaryMin: 3200000,
      salaryMax: 4500000,
      salaryDisplay: "₹32L – ₹45L",
      skills: ["aws", "kubernetes", "security", "linux", "terraform"],
      jobFairId: fairs[0]._id,
    },
    {
      companyId: companies[1]._id,
      title: "Associate Product Engineer",
      description: "Ship full-stack features across React, Node.js, MongoDB, and Tailwind CSS in a fast-paced product squad.",
      location: "Pune",
      workMode: "Hybrid",
      jobType: "Full-time",
      experienceLevel: "Entry-level",
      salaryMin: 950000,
      salaryMax: 1450000,
      salaryDisplay: "₹9.5L – ₹14.5L",
      skills: ["react", "node", "mongodb", "tailwind", "javascript"],
      jobFairId: fairs[1]._id,
    },
  ]);

  const sampleResumeText1 = `Aarav Sharma
aarav.sharma@example.com | +91 98765 43210 | Bengaluru
https://linkedin.com/in/aarav-sharma | https://github.com/aaravsharma

Summary
Final-year Computer Science student and Full-Stack Developer skilled in React, Node.js, MongoDB, Python, and Docker. Built production-grade web apps with 99.9% uptime.

Education
B.Tech in Computer Science - NIT Pune - 2026 | CGPA: 8.8/10

Skills
Technical: JavaScript, TypeScript, React, Node.js, Express, MongoDB, Python, SQL, Docker, Git, HTML, CSS
Soft Skills: Teamwork, Communication, Problem Solving, Agile

Experience
Software Engineering Intern | CloudScale Systems | May 2025 - Aug 2025
- Built REST APIs in Node.js and Express serving 2,500+ active student users.
- Reduced dashboard load time by 38% using React code splitting and caching.

Projects
Virtual Career Portal | React, Node.js, MongoDB
- Developed an AI resume matching prototype and real-time interview scheduler.`;

  const analyzed1 = await analyzeResumeBuffer({
    buffer: Buffer.from(sampleResumeText1, "utf8"),
    originalname: "aarav-sharma-resume.txt",
    jobs: jobs.map((j) => ({
      id: j._id.toString(),
      title: j.title,
      description: j.description,
      skills: j.skills,
      jobType: j.jobType,
      experienceLevel: j.experienceLevel,
    })),
  });

  const resume1 = await Resume.create({
    studentId: studentUser1._id,
    fileName: "aarav-sharma-resume.txt",
    mimeType: "text/plain",
    fileSize: sampleResumeText1.length,
    rawText: analyzed1.rawText,
    extractedData: analyzed1.parsed,
    resumeScore: analyzed1.parsed.resumeScore,
    scoreBreakdown: analyzed1.parsed.scoreBreakdown,
    strengths: analyzed1.parsed.strengths,
    suggestions: analyzed1.parsed.suggestions,
  });

  await StudentProfile.create({
    userId: studentUser1._id,
    headline: "B.Tech CS '26 · Full-Stack & AI Enthusiast",
    phone: analyzed1.parsed.personalInfo.phone,
    location: "Bengaluru",
    linkedin: analyzed1.parsed.personalInfo.linkedin,
    github: analyzed1.parsed.personalInfo.github,
    summary: analyzed1.parsed.summary,
    education: analyzed1.parsed.education,
    skills: analyzed1.parsed.skills.technical,
    softSkills: analyzed1.parsed.skills.soft,
    experience: analyzed1.parsed.experience,
    projects: analyzed1.parsed.projects,
    totalYearsExperience: analyzed1.parsed.totalYearsExperience,
    savedJobs: [jobs[0]._id, jobs[2]._id],
    latestResumeId: resume1._id,
  });

  await StudentProfile.create({
    userId: studentUser2._id,
    headline: "Data Science & Applied NLP Graduate",
    phone: "+91 98111 22334",
    location: "Hyderabad",
    linkedin: "https://linkedin.com/in/priya-nair",
    github: "https://github.com/priyanair",
    summary: "M.Sc Data Science graduate experienced in Python, NLP, PyTorch, SQL, and Tableau.",
    education: [{ degree: "M.Sc Data Science", institution: "IIIT Hyderabad", year: "2025", grade: "9.1/10" }],
    skills: ["python", "nlp", "machine learning", "pytorch", "sql", "pandas", "tableau", "docker"],
    softSkills: ["analytical thinking", "communication", "presentation"],
    experience: [
      { title: "Data Science Intern", company: "RetailPulse", duration: "Jan 2025 - Jun 2025", highlights: ["Trained forecasting pipelines improving accuracy by 18%."] },
    ],
    projects: [{ name: "Resume Topic Modeler", techStack: ["python", "nlp"], description: "TF-IDF and embedding ranker for campus placements." }],
    totalYearsExperience: 1,
  });

  await FairRegistration.insertMany([
    { jobFairId: fairs[0]._id, userId: companyAccounts[0]._id, role: "company", companyId: companies[0]._id, boothCode: "BOOTH-A1", boothTagline: "Cloud & Backend Hiring Live" },
    { jobFairId: fairs[0]._id, userId: companyAccounts[1]._id, role: "company", companyId: companies[1]._id, boothCode: "BOOTH-A2", boothTagline: "Frontend & Design Portfolios" },
    { jobFairId: fairs[0]._id, userId: companyAccounts[2]._id, role: "company", companyId: companies[2]._id, boothCode: "BOOTH-B1", boothTagline: "ML & Data Analytics Team" },
    { jobFairId: fairs[0]._id, userId: companyAccounts[3]._id, role: "company", companyId: companies[3]._id, boothCode: "BOOTH-B2", boothTagline: "Fintech Platform Engineering" },
    { jobFairId: fairs[0]._id, userId: studentUser1._id, role: "student" },
    { jobFairId: fairs[0]._id, userId: studentUser2._id, role: "student" },
  ]);

  const topMatch = analyzed1.matches[0] || { matchPercent: 85, matchedSkills: ["react", "node"], missingSkills: [], reasons: ["Strong skill match."] };
  const app1 = await Application.create({
    jobId: jobs[0]._id,
    companyId: companies[0]._id,
    studentId: studentUser1._id,
    resumeId: resume1._id,
    coverNote: "Excited to contribute to Nimbus Cloud's developer platform!",
    matchPercent: topMatch.matchPercent,
    matchedSkills: topMatch.matchedSkills,
    missingSkills: topMatch.missingSkills,
    matchReasons: topMatch.reasons,
    status: "interview_scheduled",
  });

  await Application.create({
    jobId: jobs[5]._id,
    companyId: companies[2]._id,
    studentId: studentUser2._id,
    coverNote: "Built NLP matching pipelines during my M.Sc research.",
    matchPercent: 92,
    matchedSkills: ["python", "nlp", "machine learning", "pytorch", "docker"],
    missingSkills: [],
    matchReasons: ["Matches 5 of 5 required skills.", "Strong NLP profile alignment."],
    status: "shortlisted",
  });

  await Interview.create({
    applicationId: app1._id,
    jobId: jobs[0]._id,
    companyId: companies[0]._id,
    studentId: studentUser1._id,
    jobFairId: fairs[0]._id,
    scheduledAt: new Date(now + 26 * 3600 * 1000),
    durationMinutes: 30,
    meetingLink: "https://meet.jit.si/nimbus-cloud-booth-a1-aarav",
    notes: "Live Virtual Job Fair Technical Screening — bring 1 project walkthrough.",
    status: "scheduled",
  });

  await Notification.insertMany([
    {
      userId: studentUser1._id,
      title: "Interview Scheduled with Nimbus Cloud",
      message: "Your interview for Full-Stack Software Engineer Intern is confirmed for Booth A1.",
      type: "interview",
      link: "#dashboard",
    },
    {
      userId: companyAccounts[0]._id,
      title: "New AI-Matched Applicant",
      message: "Aarav Sharma applied to Full-Stack Software Engineer Intern with a high skill match.",
      type: "success",
      link: "#dashboard",
    },
    {
      userId: adminUser._id,
      title: "Company Verification Pending",
      message: "Kinetix Mobility registered and is awaiting admin verification.",
      type: "warning",
      link: "#dashboard",
    },
  ]);

  await Report.create({
    reporterId: studentUser2._id,
    targetType: "job",
    targetId: jobs[7]._id.toString(),
    targetLabel: "QA & Test Automation Intern — FinStack Labs",
    reason: "Clarification requested on weekly part-time hours and stipend schedule.",
    status: "open",
  });
}

module.exports = { seedDatabase };
