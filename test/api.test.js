const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("../src/app");

describe("Virtual Job Fair Platform E2E API", () => {
  let appCtx;
  let server;
  let baseUrl;

  before(async () => {
    process.env.NODE_ENV = "test";
    appCtx = await createApp({ port: 0, mongodbUri: "" });
    await new Promise((resolve) => {
      server = appCtx.app.listen(0, "127.0.0.1", () => {
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await appCtx.close();
  });

  async function loginAs(email, password) {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    assert.equal(res.status, 200);
    return res.json();
  }

  it("serves public overview, filtered jobs, companies, and virtual job fairs", async () => {
    const ovRes = await fetch(`${baseUrl}/api/overview`);
    assert.equal(ovRes.status, 200);
    const overview = await ovRes.json();
    assert.ok(overview.stats.jobs >= 10);
    assert.ok(overview.fairs.length >= 2);

    const internRes = await fetch(`${baseUrl}/api/jobs?jobType=Internship&workMode=Remote`);
    assert.equal(internRes.status, 200);
    const interns = await internRes.json();
    assert.ok(interns.length >= 1);
    for (const j of interns) {
      assert.equal(j.jobType, "Internship");
      assert.equal(j.workMode, "Remote");
    }
  });

  it("enforces authentication and role-based access control", async () => {
    const unauth = await fetch(`${baseUrl}/api/student/profile`);
    assert.equal(unauth.status, 401);

    const stu = await loginAs("student@jobfair.demo", "Student@123");
    const forbiddenAdmin = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Authorization: `Bearer ${stu.token}` },
    });
    assert.equal(forbiddenAdmin.status, 403);
  });

  it("parses a student resume with Python NLP, scores transparently without inventing info, and matches jobs", async () => {
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Meera Joshi",
        email: "meera.test@example.com",
        password: "Password123",
        role: "student",
      }),
    });
    assert.equal(regRes.status, 201);
    const { token } = await regRes.json();

    const resumeText = [
      "Meera Joshi",
      "meera.test@example.com",
      "Skills: Python, SQL, Pandas, Tableau",
      "Education: B.Sc Data Science, Mumbai University, 2025",
    ].join("\n");

    const form = new FormData();
    form.append("resume", new Blob([resumeText], { type: "text/plain" }), "meera.txt");

    const parseRes = await fetch(`${baseUrl}/api/student/resume`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });
    assert.equal(parseRes.status, 201);
    const parsedData = await parseRes.json();

    assert.equal(parsedData.resume.extractedData.personalInfo.name, "Meera Joshi");
    // Missing phone must stay empty (never invented)
    assert.equal(parsedData.resume.extractedData.personalInfo.phone, "");
    assert.ok(parsedData.resume.extractedData.skills.technical.includes("python"));
    assert.ok(parsedData.resume.resumeScore > 0 && parsedData.resume.resumeScore <= 100);
    assert.ok(parsedData.matches.length > 0);
  });

  it("runs complete student apply -> recruiter shortlist & interview -> admin verify flow", async () => {
    const stu = await loginAs("student@jobfair.demo", "Student@123");
    const rec = await loginAs("recruiter@nimbus.demo", "Recruiter@123");
    const adm = await loginAs("admin@jobfair.demo", "Admin@123");

    // Recruiter posts a new job
    const jobRes = await fetch(`${baseUrl}/api/company/jobs`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${rec.token}`,
      },
      body: JSON.stringify({
        title: "Junior Node.js API Engineer",
        description: "Build MongoDB and Express REST APIs with automated tests and Docker.",
        location: "Bengaluru",
        workMode: "Hybrid",
        jobType: "Full-time",
        experienceLevel: "Entry-level",
        salaryDisplay: "₹10L – ₹14L",
        skills: ["node", "express", "mongodb", "docker"],
      }),
    });
    assert.equal(jobRes.status, 201);
    const { job } = await jobRes.json();

    // Student applies
    const appRes = await fetch(`${baseUrl}/api/student/apply`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${stu.token}`,
      },
      body: JSON.stringify({ jobId: job._id, coverNote: "Strong Node/Mongo background." }),
    });
    assert.equal(appRes.status, 201);
    const { application } = await appRes.json();
    assert.ok(application.matchPercent >= 50);

    // Duplicate apply blocked
    const dupRes = await fetch(`${baseUrl}/api/student/apply`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${stu.token}`,
      },
      body: JSON.stringify({ jobId: job._id }),
    });
    assert.equal(dupRes.status, 409);

    // Recruiter searches candidates and schedules interview
    const candRes = await fetch(`${baseUrl}/api/company/candidates?skills=react&education=B.Tech`, {
      headers: { Authorization: `Bearer ${rec.token}` },
    });
    assert.equal(candRes.status, 200);
    const candData = await candRes.json();
    assert.ok(candData.candidates.length >= 1);

    const ivRes = await fetch(`${baseUrl}/api/company/interviews`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${rec.token}`,
      },
      body: JSON.stringify({
        applicationId: application._id,
        scheduledAt: new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
        durationMinutes: 30,
      }),
    });
    assert.equal(ivRes.status, 201);
    const { interview } = await ivRes.json();
    assert.ok(interview.meetingLink.startsWith("https://"));

    // Admin verifies pending company
    const compRes = await fetch(`${baseUrl}/api/admin/companies`, {
      headers: { Authorization: `Bearer ${adm.token}` },
    });
    const companies = await compRes.json();
    const pending = companies.find((c) => c.verificationStatus === "pending");
    assert.ok(pending);

    const verRes = await fetch(`${baseUrl}/api/admin/companies/${pending._id}/verify`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adm.token}`,
      },
      body: JSON.stringify({ verificationStatus: "verified" }),
    });
    assert.equal(verRes.status, 200);
  });
});
