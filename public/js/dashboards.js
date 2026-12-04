import { api } from "./api.js";
import {
  esc,
  formatDate,
  formatDateTime,
  statusPill,
  showToast,
  openDialog,
  closeDialog,
  renderChart,
} from "./ui.js";

const SAMPLE_STUDENT_RESUME = `Kiran Patel
kiran.patel@example.com | +91 98200 11223 | Pune
https://linkedin.com/in/kiran-patel | https://github.com/kiranpatel

Summary
Computer Science undergraduate with internship experience in React, Node.js, Python, SQL, and Docker. Passionate about building scalable web platforms and AI tools.

Education
B.Tech in Computer Engineering - COEP Pune - 2026 | CGPA: 8.6/10

Skills
Technical: Python, JavaScript, TypeScript, React, Node.js, Express, MongoDB, SQL, Docker, Git, HTML, CSS
Soft Skills: Communication, Teamwork, Problem Solving, Agile

Experience
Full-Stack Intern | FinEdge Tech | Jun 2025 - Aug 2025
- Built responsive React components and Express REST APIs serving 1,200+ daily users.
- Reduced database query latency by 30% through indexing and query refactoring.

Projects
Smart Campus Job Matcher | Python, React, MongoDB
- Implemented TF-IDF resume scoring and skill gap recommendations for 500+ students.`;

export async function renderDashboard({ user, onOpenJob, onNavigate }) {
  const root = document.getElementById("dashboardRoot");
  if (!user) {
    root.innerHTML = `<div class="card"><p class="muted">Please log in to access your dashboard.</p></div>`;
    return;
  }
  if (user.role === "student") {
    await renderStudentDashboard(root, { onOpenJob, onNavigate });
  } else if (user.role === "company") {
    await renderCompanyDashboard(root, { onNavigate });
  } else if (user.role === "admin") {
    await renderAdminDashboard(root);
  }
}

/* ==========================================================================
   A. STUDENT / JOB SEEKER DASHBOARD
   ========================================================================== */
async function renderStudentDashboard(root, { onOpenJob, onNavigate }) {
  let activeTab = "overview";
  let data = await loadStudentData();

  async function loadStudentData() {
    const [profRes, recs, saved, apps, interviews, notifications, fairs] = await Promise.all([
      api("/student/profile"),
      api("/student/recommendations"),
      api("/student/saved-jobs"),
      api("/student/applications"),
      api("/student/interviews"),
      api("/student/notifications"),
      api("/fairs"),
    ]);
    return {
      user: profRes.user,
      profile: profRes.profile,
      latestResume: profRes.profile?.latestResumeId || null,
      recs,
      saved,
      apps,
      interviews,
      notifications,
      fairs,
    };
  }

  function draw() {
    const { profile, latestResume, recs, saved, apps, interviews, notifications } = data;
    const score = latestResume?.resumeScore ?? 0;
    const unreadCount = notifications.filter((n) => !n.read).length;

    root.innerHTML = `
      <div class="section-header">
        <div>
          <h1>Student &amp; Job Seeker Dashboard</h1>
          <p class="muted">Welcome back, <strong>${esc(data.user.name)}</strong> · ${esc(profile?.headline || "Complete your profile & upload your resume")}</p>
        </div>
        <button type="button" class="btn btn-teal" id="stuQuickUploadBtn">Upload Resume for AI Scan</button>
      </div>

      <div class="dash-shell">
        <aside class="card dash-sidebar" aria-label="Student Dashboard Navigation">
          ${[
            ["overview", "AI Resume & Overview"],
            ["upload", "Upload Resume (PDF/DOCX)"],
            ["recommendations", `AI Job Matches (${recs.allMatches.length})`],
            ["profile", "Manage Profile"],
            ["saved", `Saved Jobs (${saved.length})`],
            ["applications", `Applications (${apps.length})`],
            ["fairs", `Fairs & Interviews (${interviews.length})`],
            ["notifications", `Notifications (${unreadCount})`],
          ]
            .map(
              ([id, label]) => `
            <button type="button" class="dash-tab ${activeTab === id ? "is-active" : ""}" data-tab="${id}">${label}</button>`
            )
            .join("")}
        </aside>

        <div id="stuTabBody"></div>
      </div>`;

    root.querySelectorAll(".dash-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = btn.dataset.tab;
        draw();
      });
    });

    document.getElementById("stuQuickUploadBtn").addEventListener("click", () => {
      activeTab = "upload";
      draw();
    });

    const body = document.getElementById("stuTabBody");

    if (activeTab === "overview") {
      const bd = latestResume?.scoreBreakdown || {};
      const extracted = latestResume?.extractedData || {};
      const personal = extracted.personalInfo || {};

      body.innerHTML = `
        <div class="kpi-grid">
          <div class="card kpi-card"><strong>${score}/100</strong><span>AI Resume Score</span></div>
          <div class="card kpi-card"><strong>${(profile?.skills || []).length}</strong><span>Extracted Skills</span></div>
          <div class="card kpi-card"><strong>${apps.length}</strong><span>Jobs Applied</span></div>
          <div class="card kpi-card"><strong>${interviews.length}</strong><span>Scheduled Interviews</span></div>
        </div>

        <div class="charts-row">
          <div class="card">
            <h3>Resume Score Breakdown</h3>
            ${
              latestResume
                ? `<div class="chart-box"><canvas id="stuScoreChart"></canvas></div>`
                : `<p class="muted">Upload a PDF or DOCX resume to generate your transparent score breakdown.</p>`
            }
          </div>
          <div class="card">
            <h3>AI Improvement Suggestions</h3>
            ${
              latestResume
                ? `
                  ${(latestResume.strengths || []).map((s) => `<p class="pill pill-green" style="display:block;margin-block:0 6px;white-space:normal">✓ ${esc(s)}</p>`).join("")}
                  <ul class="contact-list" style="margin-block-start:10px">
                    ${(latestResume.suggestions || []).map((s) => `<li>${esc(s)}</li>`).join("") || "<li>Great job! Your resume covers all core quality criteria.</li>"}
                  </ul>`
                : `<p class="muted">No resume analyzed yet. Click <strong>Upload Resume</strong> to get personalized tips.</p>`
            }
          </div>
        </div>

        <div class="card">
          <div class="card-top-row">
            <h3>Structured Resume Extraction</h3>
            <span class="pill pill-teal">${latestResume ? esc(latestResume.fileName) : "Pending Upload"}</span>
          </div>
          <div class="meta-row" style="margin-block:10px">
            <span><strong>Name:</strong> ${esc(personal.name || data.user.name)}</span> ·
            <span><strong>Email:</strong> ${esc(personal.email || data.user.email)}</span> ·
            <span><strong>Phone:</strong> ${esc(profile?.phone || personal.phone || "Not listed")}</span> ·
            <span><strong>Exp:</strong> ${profile?.totalYearsExperience || 0} yrs</span>
          </div>
          <p class="muted">${esc(profile?.summary || "No summary extracted yet.")}</p>

          <h4>Technical Skills</h4>
          <div class="tag-row" style="margin-block-end:12px">
            ${(profile?.skills || []).map((s) => `<span class="tag hit">${esc(s)}</span>`).join("") || '<span class="muted">None extracted yet</span>'}
          </div>

          <h4>Soft Skills</h4>
          <div class="tag-row" style="margin-block-end:12px">
            ${(profile?.softSkills || []).map((s) => `<span class="tag">${esc(s)}</span>`).join("") || '<span class="muted">None extracted yet</span>'}
          </div>

          <div class="charts-row" style="margin-block-end:0">
            <div>
              <h4>Education</h4>
              ${(profile?.education || []).map((e) => `<p style="margin:4px 0"><strong>${esc(e.degree)}</strong><br><span class="muted">${esc(e.institution)} ${esc(e.year)} ${esc(e.grade)}</span></p>`).join("") || '<p class="muted">Not detected in resume.</p>'}
            </div>
            <div>
              <h4>Experience &amp; Projects</h4>
              ${(profile?.experience || []).map((e) => `<p style="margin:4px 0"><strong>${esc(e.title)}</strong> ${e.company ? `@ ${esc(e.company)}` : ""} <span class="muted">${esc(e.duration)}</span></p>`).join("")}
              ${(profile?.projects || []).map((p) => `<p style="margin:4px 0"><strong>Project:</strong> ${esc(p.name)} <span class="muted">(${esc((p.techStack || []).join(", "))})</span></p>`).join("")}
              ${!(profile?.experience?.length || profile?.projects?.length) ? '<p class="muted">Not detected in resume.</p>' : ""}
            </div>
          </div>
        </div>`;

      if (latestResume) {
        renderChart("stuScoreChart", {
          type: "doughnut",
          data: {
            labels: ["Contact (15)", "Education (15)", "Skills (25)", "Exp & Projects (25)", "Structure (20)"],
            datasets: [
              {
                data: [
                  bd.contact?.score || 0,
                  bd.education?.score || 0,
                  bd.skills?.score || 0,
                  bd.experienceAndProjects?.score || 0,
                  bd.structure?.score || 0,
                ],
                backgroundColor: ["#0f766e", "#2563eb", "#7c3aed", "#d97706", "#0f172a"],
              },
            ],
          },
        });
      }
      return;
    }

    if (activeTab === "upload") {
      body.innerHTML = `
        <div class="card">
          <div class="card-top-row">
            <div>
              <h3>Upload Resume for Python AI &amp; NLP Analysis</h3>
              <p class="muted">Supports PDF and DOCX (plus TXT), up to 5 MB. Extracts skills, education, projects, score, and job matches.</p>
            </div>
            <button type="button" class="btn btn-outline btn-sm" id="stuUseSampleBtn">Test with Sample Resume</button>
          </div>
          <div class="dropzone" id="stuDropzone" tabindex="0" role="button" style="margin-block:14px">
            <input type="file" id="stuResumeFile" accept=".pdf,.docx,.txt" class="visually-hidden">
            <strong id="stuDropLabel">Click or drag &amp; drop your PDF / DOCX resume here</strong>
            <p class="muted" id="stuDropSub" style="margin:4px 0 0">We never invent data that is missing from your resume.</p>
          </div>
          <button type="button" class="btn btn-primary" id="stuAnalyzeBtn">Analyze Resume with AI</button>
          <div id="stuUploadStatus" style="margin-block-start:12px"></div>
        </div>`;

      const drop = document.getElementById("stuDropzone");
      const fileInput = document.getElementById("stuResumeFile");
      const setLabel = (file) => {
        if (!file) return;
        document.getElementById("stuDropLabel").textContent = file.name;
        document.getElementById("stuDropSub").textContent = `${(file.size / 1024).toFixed(1)} KB ready for AI parsing`;
      };

      drop.addEventListener("click", () => fileInput.click());
      drop.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          fileInput.click();
        }
      });
      fileInput.addEventListener("change", () => setLabel(fileInput.files[0]));
      drop.addEventListener("dragover", (e) => {
        e.preventDefault();
        drop.classList.add("is-dragover");
      });
      drop.addEventListener("dragleave", () => drop.classList.remove("is-dragover"));
      drop.addEventListener("drop", (e) => {
        e.preventDefault();
        drop.classList.remove("is-dragover");
        const f = e.dataTransfer?.files?.[0];
        if (f) {
          const dt = new DataTransfer();
          dt.items.add(f);
          fileInput.files = dt.files;
          setLabel(f);
        }
      });

      const uploadFile = async (file) => {
        const statusEl = document.getElementById("stuUploadStatus");
        const btn = document.getElementById("stuAnalyzeBtn");
        btn.disabled = true;
        statusEl.innerHTML = `<span class="pill pill-blue">Running Python NLP parser &amp; TF-IDF job matcher…</span>`;
        try {
          const fd = new FormData();
          fd.append("resume", file);
          const result = await api("/student/resume", { method: "POST", body: fd });
          data = await loadStudentData();
          showToast(`Resume scored ${result.resume.resumeScore}/100! Recommendations updated.`);
          activeTab = "overview";
          draw();
        } catch (err) {
          statusEl.innerHTML = `<span class="pill pill-red">${esc(err.message)}</span>`;
          btn.disabled = false;
        }
      };

      document.getElementById("stuAnalyzeBtn").addEventListener("click", () => {
        const f = fileInput.files[0];
        if (!f) {
          document.getElementById("stuUploadStatus").innerHTML = `<span class="pill pill-red">Choose a PDF, DOCX, or TXT file first.</span>`;
          return;
        }
        uploadFile(f);
      });

      document.getElementById("stuUseSampleBtn").addEventListener("click", () => {
        const file = new File([new Blob([SAMPLE_STUDENT_RESUME], { type: "text/plain" })], "kiran-patel-resume.txt", {
          type: "text/plain",
        });
        setLabel(file);
        uploadFile(file);
      });
      return;
    }

    if (activeTab === "recommendations") {
      const renderMatchList = (list) =>
        list
          .filter((m) => m.job)
          .map(
            (m) => `
          <article class="card job-card">
            <div class="card-top-row">
              <div>
                <h3>${esc(m.job.title)}</h3>
                <div class="meta-row">${esc(m.job.companyId?.name || "Company")} · ${esc(m.job.location)} · ${esc(m.job.jobType)}</div>
              </div>
              <span class="pill pill-teal">${m.matchPercent}% match</span>
            </div>
            <p class="muted" style="margin:0;font-size:0.86rem">${esc((m.reasons || []).join(" "))}</p>
            <div class="tag-row">
              ${(m.matchedSkills || []).map((s) => `<span class="tag hit">✓ ${esc(s)}</span>`).join("")}
              ${(m.missingSkills || []).map((s) => `<span class="tag miss">Missing: ${esc(s)}</span>`).join("")}
            </div>
            <div class="card-footer-row">
              <strong>${esc(m.job.salaryDisplay)}</strong>
              <button type="button" class="btn btn-primary btn-sm rec-open-job" data-job-id="${esc(m.job._id)}">Inspect &amp; Apply</button>
            </div>
          </article>`
          )
          .join("");

      body.innerHTML = `
        <div class="card" style="margin-block-end:18px">
          <h3>Internships &amp; Entry-Level Spotlight</h3>
          <p class="muted">AI-ranked roles tailored for students and early-career graduates.</p>
          <div class="cards-grid cols-2">${renderMatchList(recs.entryAndInternships) || '<p class="muted">No entry-level matches yet.</p>'}</div>
        </div>
        <h3>All AI Job Recommendations</h3>
        <div class="cards-grid cols-2">${renderMatchList(recs.allMatches) || '<p class="muted">Upload your resume to see AI matches.</p>'}</div>`;

      body.querySelectorAll(".rec-open-job").forEach((btn) => {
        btn.addEventListener("click", () => onOpenJob(btn.dataset.jobId));
      });
      return;
    }

    if (activeTab === "profile") {
      body.innerHTML = `
        <form id="stuProfileForm" class="card">
          <h3>Personal Profile Management</h3>
          <div class="charts-row">
            <div class="field"><label for="spHeadline">Headline</label><input type="text" id="spHeadline" value="${esc(profile?.headline || "")}"></div>
            <div class="field"><label for="spPhone">Phone</label><input type="text" id="spPhone" value="${esc(profile?.phone || "")}"></div>
            <div class="field"><label for="spLocation">Location</label><input type="text" id="spLocation" value="${esc(profile?.location || "")}"></div>
            <div class="field"><label for="spExp">Years of Experience</label><input type="number" id="spExp" min="0" max="40" step="0.5" value="${profile?.totalYearsExperience || 0}"></div>
            <div class="field"><label for="spLinkedin">LinkedIn URL</label><input type="url" id="spLinkedin" value="${esc(profile?.linkedin || "")}"></div>
            <div class="field"><label for="spGithub">GitHub URL</label><input type="url" id="spGithub" value="${esc(profile?.github || "")}"></div>
          </div>
          <div class="field"><label for="spSkills">Technical Skills (comma-separated)</label><input type="text" id="spSkills" value="${esc((profile?.skills || []).join(", "))}"></div>
          <div class="field"><label for="spSoftSkills">Soft Skills (comma-separated)</label><input type="text" id="spSoftSkills" value="${esc((profile?.softSkills || []).join(", "))}"></div>
          <div class="field"><label for="spSummary">Professional Summary</label><textarea id="spSummary" rows="3">${esc(profile?.summary || "")}</textarea></div>
          <button type="submit" class="btn btn-primary">Save Profile</button>
        </form>`;

      document.getElementById("stuProfileForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        try {
          await api("/student/profile", {
            method: "PUT",
            body: JSON.stringify({
              headline: document.getElementById("spHeadline").value,
              phone: document.getElementById("spPhone").value,
              location: document.getElementById("spLocation").value,
              totalYearsExperience: Number(document.getElementById("spExp").value) || 0,
              linkedin: document.getElementById("spLinkedin").value,
              github: document.getElementById("spGithub").value,
              skills: document.getElementById("spSkills").value,
              softSkills: document.getElementById("spSoftSkills").value,
              summary: document.getElementById("spSummary").value,
            }),
          });
          data = await loadStudentData();
          showToast("Student profile saved!");
        } catch (err) {
          showToast(err.message, "err");
        }
      });
      return;
    }

    if (activeTab === "saved") {
      body.innerHTML = saved.length
        ? `<div class="cards-grid cols-2">${saved
            .map(
              (j) => `
          <article class="card job-card">
            <h3>${esc(j.title)}</h3>
            <div class="meta-row">${esc(j.companyId?.name || "")} · ${esc(j.location)} · ${esc(j.workMode)}</div>
            <div class="card-footer-row">
              <strong>${esc(j.salaryDisplay)}</strong>
              <div style="display:flex;gap:8px">
                <button type="button" class="btn btn-outline btn-sm unsave-btn" data-id="${esc(j._id)}">Remove</button>
                <button type="button" class="btn btn-primary btn-sm saved-open-btn" data-id="${esc(j._id)}">View &amp; Apply</button>
              </div>
            </div>
          </article>`
            )
            .join("")}</div>`
        : `<div class="card"><p class="muted">No saved jobs yet. Browse the <button type="button" class="btn btn-outline btn-sm" id="goJobsFromSaved">Jobs Portal</button> to bookmark roles.</p></div>`;

      document.getElementById("goJobsFromSaved")?.addEventListener("click", () => onNavigate("jobs"));
      body.querySelectorAll(".saved-open-btn").forEach((b) => b.addEventListener("click", () => onOpenJob(b.dataset.id)));
      body.querySelectorAll(".unsave-btn").forEach((b) =>
        b.addEventListener("click", async () => {
          await api(`/student/saved-jobs/${b.dataset.id}`, { method: "POST" });
          data = await loadStudentData();
          draw();
        })
      );
      return;
    }

    if (activeTab === "applications") {
      body.innerHTML = `
        <div class="card table-wrap">
          <h3>My Job Applications</h3>
          ${
            apps.length
              ? `<table><thead><tr><th>Role</th><th>Company</th><th>AI Match</th><th>Status</th><th>Applied</th></tr></thead><tbody>
                ${apps
                  .map(
                    (a) => `<tr>
                    <td><strong>${esc(a.jobId?.title || "Role")}</strong></td>
                    <td>${esc(a.companyId?.name || "")}</td>
                    <td><span class="pill pill-teal">${a.matchPercent}%</span></td>
                    <td>${statusPill(a.status)}</td>
                    <td>${formatDate(a.createdAt)}</td>
                  </tr>`
                  )
                  .join("")}
              </tbody></table>`
              : `<p class="muted">You haven't applied to any roles yet.</p>`
          }
        </div>`;
      return;
    }

    if (activeTab === "fairs") {
      body.innerHTML = `
        <div class="card" style="margin-block-end:18px">
          <h3>Scheduled Online Interviews</h3>
          ${
            interviews.length
              ? interviews
                  .map(
                    (iv) => `
              <div class="schedule-item">
                <strong>${esc(iv.jobId?.title || "Interview")} — ${esc(iv.companyId?.name || "")}</strong>
                <div class="meta-row">${formatDateTime(iv.scheduledAt)} · ${iv.durationMinutes} mins · ${statusPill(iv.status)}</div>
                <div style="margin-block-start:6px">
                  <a class="btn btn-teal btn-sm" href="${esc(iv.meetingLink)}" target="_blank" rel="noopener noreferrer">Join Online Meeting</a>
                  <span class="muted" style="margin-inline-start:8px">${esc(iv.notes)}</span>
                </div>
              </div>`
                  )
                  .join("")
              : `<p class="muted">No interviews scheduled yet. Register for a Virtual Job Fair or apply to jobs!</p>`
          }
        </div>
        <div class="card">
          <h3>Virtual Job Fair Registrations</h3>
          ${data.fairs
            .map(
              (f) => `
            <div class="card-footer-row" style="border-top:0;border-bottom:1px solid var(--line);padding-block:10px">
              <div><strong>${esc(f.title)}</strong><div class="meta-row">${formatDate(f.startDate)} · ${statusPill(f.status)}</div></div>
              ${
                f.isRegistered
                  ? `<button type="button" class="btn btn-outline btn-sm go-fair-btn">Registered ✓</button>`
                  : `<button type="button" class="btn btn-primary btn-sm reg-fair-btn" data-id="${esc(f._id)}">Register</button>`
              }
            </div>`
            )
            .join("")}
        </div>`;

      body.querySelectorAll(".reg-fair-btn").forEach((b) =>
        b.addEventListener("click", async () => {
          await api(`/student/fairs/${b.dataset.id}/register`, { method: "POST" });
          data = await loadStudentData();
          showToast("Registered for Virtual Job Fair!");
          draw();
        })
      );
      body.querySelectorAll(".go-fair-btn").forEach((b) => b.addEventListener("click", () => onNavigate("fairs")));
      return;
    }

    if (activeTab === "notifications") {
      body.innerHTML = `
        <div class="card">
          <h3>Notifications</h3>
          ${
            notifications.length
              ? notifications
                  .map(
                    (n) => `
              <div class="card-footer-row" style="border-top:0;border-bottom:1px solid var(--line);padding-block:10px">
                <div>
                  <strong>${esc(n.title)}</strong> ${n.read ? "" : '<span class="pill pill-blue">New</span>'}
                  <p class="muted" style="margin:3px 0 0">${esc(n.message)}</p>
                </div>
                ${
                  n.read
                    ? ""
                    : `<button type="button" class="btn btn-ghost btn-sm mark-read-btn" data-id="${esc(n._id)}">Mark Read</button>`
                }
              </div>`
                  )
                  .join("")
              : `<p class="muted">No notifications yet.</p>`
          }
        </div>`;
      body.querySelectorAll(".mark-read-btn").forEach((b) =>
        b.addEventListener("click", async () => {
          await api(`/student/notifications/${b.dataset.id}/read`, { method: "PATCH" });
          data = await loadStudentData();
          draw();
        })
      );
    }
  }

  draw();
}

/* ==========================================================================
   B. COMPANY / RECRUITER DASHBOARD
   ========================================================================== */
async function renderCompanyDashboard(root) {
  let activeTab = "analytics";
  let data = await loadCompanyData();

  async function loadCompanyData() {
    const [profRes, jobs, applicants, interviews, analytics, fairs] = await Promise.all([
      api("/company/profile"),
      api("/company/jobs"),
      api("/company/applicants"),
      api("/company/interviews"),
      api("/company/analytics"),
      api("/fairs"),
    ]);
    return {
      company: profRes.company,
      jobs,
      applicants,
      interviews,
      analytics,
      fairs,
    };
  }

  function draw() {
    const { company, jobs, applicants, interviews, analytics, fairs } = data;

    root.innerHTML = `
      <div class="section-header">
        <div>
          <h1>Recruiter &amp; Company Dashboard</h1>
          <p class="muted"><strong>${esc(company.name)}</strong> · ${esc(company.industry)} · ${statusPill(company.verificationStatus)}</p>
        </div>
        <button type="button" class="btn btn-primary" id="compPostJobQuickBtn">+ Post New Vacancy</button>
      </div>

      <div class="dash-shell">
        <aside class="card dash-sidebar" aria-label="Recruiter Dashboard Navigation">
          ${[
            ["analytics", "Recruitment Analytics"],
            ["jobs", `Job Vacancies (${jobs.length})`],
            ["applicants", `Applicants (${applicants.length})`],
            ["candidates", "AI Candidate Search"],
            ["fairs", `Virtual Fairs & Interviews (${interviews.length})`],
            ["profile", "Company Profile"],
          ]
            .map(([id, label]) => `<button type="button" class="dash-tab ${activeTab === id ? "is-active" : ""}" data-tab="${id}">${label}</button>`)
            .join("")}
        </aside>
        <div id="compTabBody"></div>
      </div>`;

    root.querySelectorAll(".dash-tab").forEach((btn) =>
      btn.addEventListener("click", () => {
        activeTab = btn.dataset.tab;
        draw();
      })
    );

    document.getElementById("compPostJobQuickBtn").addEventListener("click", () => openJobEditorModal(null));

    const body = document.getElementById("compTabBody");

    if (activeTab === "analytics") {
      const t = analytics.totals;
      body.innerHTML = `
        <div class="kpi-grid">
          <div class="card kpi-card"><strong>${t.activeJobs}</strong><span>Active Jobs</span></div>
          <div class="card kpi-card"><strong>${t.applications}</strong><span>Total Applicants</span></div>
          <div class="card kpi-card"><strong>${t.avgMatchPercent}%</strong><span>Avg AI Match Score</span></div>
          <div class="card kpi-card"><strong>${t.interviews}</strong><span>Scheduled Interviews</span></div>
        </div>
        <div class="charts-row">
          <div class="card"><h3>Applications per Job</h3><div class="chart-box"><canvas id="compJobsChart"></canvas></div></div>
          <div class="card"><h3>Applicant Pipeline</h3><div class="chart-box"><canvas id="compPipelineChart"></canvas></div></div>
        </div>`;

      renderChart("compJobsChart", {
        type: "bar",
        data: {
          labels: analytics.applicationsPerJob.map((x) => x.title.slice(0, 22)),
          datasets: [{ label: "Applicants", data: analytics.applicationsPerJob.map((x) => x.count), backgroundColor: "#0f766e" }],
        },
      });
      const sc = analytics.statusCounts;
      renderChart("compPipelineChart", {
        type: "doughnut",
        data: {
          labels: ["Applied", "Reviewing", "Shortlisted", "Interview", "Offered", "Rejected"],
          datasets: [
            {
              data: [sc.applied, sc.reviewing, sc.shortlisted, sc.interview_scheduled, sc.offered, sc.rejected],
              backgroundColor: ["#94a3b8", "#2563eb", "#d97706", "#0f766e", "#16a34a", "#dc2626"],
            },
          ],
        },
      });
      return;
    }

    if (activeTab === "jobs") {
      body.innerHTML = `
        <div class="card table-wrap">
          <div class="card-top-row" style="margin-block-end:12px">
            <h3>Posted Job Vacancies</h3>
            <button type="button" class="btn btn-primary btn-sm" id="compAddJobBtn">+ New Vacancy</button>
          </div>
          <table>
            <thead><tr><th>Title</th><th>Details</th><th>Applicants</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              ${jobs
                .map(
                  (j) => `<tr>
                  <td><strong>${esc(j.title)}</strong><div class="muted">${esc(j.salaryDisplay)}</div></td>
                  <td>${esc(j.location)} · ${esc(j.workMode)} · ${esc(j.jobType)}</td>
                  <td>${j.applicantCount || 0}</td>
                  <td>${statusPill(j.status)}</td>
                  <td>
                    <button type="button" class="btn btn-outline btn-sm edit-job-btn" data-id="${esc(j._id)}">Edit</button>
                    <button type="button" class="btn btn-danger btn-sm del-job-btn" data-id="${esc(j._id)}">Delete</button>
                  </td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>`;

      document.getElementById("compAddJobBtn").addEventListener("click", () => openJobEditorModal(null));
      body.querySelectorAll(".edit-job-btn").forEach((b) => {
        b.addEventListener("click", () => {
          const job = jobs.find((x) => x._id === b.dataset.id);
          openJobEditorModal(job);
        });
      });
      body.querySelectorAll(".del-job-btn").forEach((b) => {
        b.addEventListener("click", async () => {
          await api(`/company/jobs/${b.dataset.id}`, { method: "DELETE" });
          data = await loadCompanyData();
          showToast("Job posting deleted.");
          draw();
        });
      });
      return;
    }

    if (activeTab === "applicants") {
      body.innerHTML = `
        <div class="card">
          <h3>Applicants &amp; Parsed Resumes</h3>
          ${
            applicants.length
              ? applicants
                  .map(
                    (a) => `
              <article class="card" style="margin-block-top:12px;margin-block-end:12px;background:var(--surface-soft)">
                <div class="card-top-row">
                  <div>
                    <strong>${esc(a.studentId?.name || "Student")}</strong>
                    <div class="meta-row">${esc(a.jobId?.title || "")} · ${esc(a.studentId?.email || "")}</div>
                  </div>
                  <div style="display:flex;gap:8px;align-items:center">
                    <span class="pill pill-teal">${a.matchPercent}% AI match</span>
                    ${statusPill(a.status)}
                  </div>
                </div>
                <p class="muted" style="margin:6px 0">${esc(a.coverNote || "No cover note provided.")}</p>
                <div class="tag-row" style="margin-block-end:10px">
                  ${(a.matchedSkills || []).map((s) => `<span class="tag hit">✓ ${esc(s)}</span>`).join("")}
                  ${(a.missingSkills || []).map((s) => `<span class="tag miss">Missing: ${esc(s)}</span>`).join("")}
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:8px">
                  <button type="button" class="btn btn-outline btn-sm view-resume-btn" data-id="${esc(a._id)}">View Parsed Resume</button>
                  <button type="button" class="btn btn-teal btn-sm status-act-btn" data-id="${esc(a._id)}" data-status="shortlisted">Shortlist</button>
                  <button type="button" class="btn btn-primary btn-sm sched-iv-btn" data-id="${esc(a._id)}">Schedule Interview</button>
                  <button type="button" class="btn btn-danger btn-sm status-act-btn" data-id="${esc(a._id)}" data-status="rejected">Reject</button>
                </div>
              </article>`
                  )
                  .join("")
              : `<p class="muted">No applications received yet.</p>`
          }
        </div>`;

      body.querySelectorAll(".status-act-btn").forEach((b) =>
        b.addEventListener("click", async () => {
          await api(`/company/applications/${b.dataset.id}/status`, {
            method: "PATCH",
            body: JSON.stringify({ status: b.dataset.status }),
          });
          data = await loadCompanyData();
          showToast(`Applicant marked as ${b.dataset.status}.`);
          draw();
        })
      );

      body.querySelectorAll(".view-resume-btn").forEach((b) => {
        b.addEventListener("click", () => {
          const app = applicants.find((x) => x._id === b.dataset.id);
          const sp = app?.studentProfile || {};
          const r = app?.resumeId;
          openDialog(
            "detailDialog",
            `Parsed Resume — ${app?.studentId?.name || "Candidate"}`,
            `
              <div class="meta-row" style="margin-block-end:12px">
                <span><strong>Email:</strong> ${esc(app?.studentId?.email || "")}</span> ·
                <span><strong>Resume Score:</strong> ${r?.resumeScore ?? "N/A"}/100</span> ·
                <span><strong>Experience:</strong> ${sp.totalYearsExperience || 0} yrs</span>
              </div>
              <p>${esc(sp.summary || "No summary provided.")}</p>
              <h4>Skills</h4>
              <div class="tag-row" style="margin-block-end:12px">${(sp.skills || []).map((s) => `<span class="tag hit">${esc(s)}</span>`).join("")}</div>
              <h4>Education</h4>
              ${(sp.education || []).map((e) => `<p><strong>${esc(e.degree)}</strong> — ${esc(e.institution)} (${esc(e.year)})</p>`).join("") || '<p class="muted">None listed</p>'}
              <h4>Experience &amp; Projects</h4>
              ${(sp.experience || []).map((e) => `<p><strong>${esc(e.title)}</strong> @ ${esc(e.company)} (${esc(e.duration)})</p>`).join("")}
              ${(sp.projects || []).map((p) => `<p><strong>${esc(p.name)}</strong>: ${esc(p.description)}</p>`).join("")}
            `
          );
        });
      });

      body.querySelectorAll(".sched-iv-btn").forEach((b) => {
        b.addEventListener("click", () => {
          const app = applicants.find((x) => x._id === b.dataset.id);
          openScheduleInterviewModal(app);
        });
      });
      return;
    }

    if (activeTab === "candidates") {
      body.innerHTML = `
        <div class="card" style="margin-block-end:16px">
          <h3>Search Candidates by Skills, Education &amp; AI Match</h3>
          <form id="candSearchForm" class="filter-grid">
            <div class="field"><label for="csSkills">Required Skills</label><input type="text" id="csSkills" placeholder="e.g. python, react, sql"></div>
            <div class="field"><label for="csEdu">Education / Degree</label><input type="text" id="csEdu" placeholder="e.g. B.Tech, M.Sc, NIT"></div>
            <div class="field">
              <label for="csJob">Match Against Job</label>
              <select id="csJob">
                ${jobs.map((j) => `<option value="${esc(j._id)}">${esc(j.title)}</option>`).join("")}
              </select>
            </div>
            <button type="submit" class="btn btn-primary">Search &amp; AI Match</button>
          </form>
        </div>
        <div id="candResults" class="cards-grid cols-2"></div>`;

      const runSearch = async () => {
        const params = new URLSearchParams();
        const sk = document.getElementById("csSkills").value.trim();
        const ed = document.getElementById("csEdu").value.trim();
        const jid = document.getElementById("csJob").value;
        if (sk) params.set("skills", sk);
        if (ed) params.set("education", ed);
        if (jid) params.set("jobId", jid);
        const res = await api(`/company/candidates?${params.toString()}`);
        document.getElementById("candResults").innerHTML = res.candidates.length
          ? res.candidates
              .map(
                (c) => `
            <article class="card">
              <div class="card-top-row">
                <div>
                  <strong>${esc(c.userId?.name || "Student")}</strong>
                  <div class="muted">${esc(c.headline || c.location || "")}</div>
                </div>
                ${c.aiMatch ? `<span class="pill pill-teal">${c.aiMatch.matchPercent}% AI fit</span>` : ""}
              </div>
              <div class="tag-row" style="margin-block:10px">
                ${(c.skills || []).slice(0, 8).map((s) => `<span class="tag">${esc(s)}</span>`).join("")}
              </div>
              <div class="muted" style="font-size:0.84rem">
                ${(c.education || []).map((e) => `${esc(e.degree)} (${esc(e.institution)})`).join(" · ") || "Education not listed"}
              </div>
            </article>`
              )
              .join("")
          : `<p class="muted">No candidates matched those filters.</p>`;
      };

      document.getElementById("candSearchForm").addEventListener("submit", (e) => {
        e.preventDefault();
        runSearch();
      });
      runSearch();
      return;
    }

    if (activeTab === "fairs") {
      body.innerHTML = `
        <div class="card" style="margin-block-end:18px">
          <h3>Manage Virtual Job Fair Participation</h3>
          ${fairs
            .map(
              (f) => `
            <div class="card-footer-row" style="border-top:0;border-bottom:1px solid var(--line);padding-block:10px">
              <div><strong>${esc(f.title)}</strong><div class="meta-row">${formatDate(f.startDate)} · ${statusPill(f.status)}</div></div>
              ${
                f.isRegistered
                  ? `<span class="pill pill-green">Booth Active ✓</span>`
                  : `<button type="button" class="btn btn-primary btn-sm comp-join-fair" data-id="${esc(f._id)}">Reserve Virtual Booth</button>`
              }
            </div>`
            )
            .join("")}
        </div>
        <div class="card">
          <h3>Scheduled Interviews</h3>
          ${
            interviews.length
              ? interviews
                  .map(
                    (iv) => `
              <div class="schedule-item">
                <strong>${esc(iv.studentId?.name || "Candidate")} — ${esc(iv.jobId?.title || "")}</strong>
                <div class="meta-row">${formatDateTime(iv.scheduledAt)} · ${iv.durationMinutes} mins · <a href="${esc(iv.meetingLink)}" target="_blank" rel="noopener noreferrer">Meeting Room</a></div>
              </div>`
                  )
                  .join("")
              : `<p class="muted">No interviews scheduled yet.</p>`
          }
        </div>`;

      body.querySelectorAll(".comp-join-fair").forEach((b) =>
        b.addEventListener("click", async () => {
          await api(`/company/fairs/${b.dataset.id}/register`, {
            method: "POST",
            body: JSON.stringify({ boothTagline: company.tagline }),
          });
          data = await loadCompanyData();
          showToast("Virtual booth reserved!");
          draw();
        })
      );
      return;
    }

    if (activeTab === "profile") {
      body.innerHTML = `
        <form id="compProfileForm" class="card">
          <h3>Company Profile Management</h3>
          <div class="charts-row">
            <div class="field"><label for="cpName">Company Name</label><input type="text" id="cpName" value="${esc(company.name)}" required></div>
            <div class="field"><label for="cpIndustry">Industry</label><input type="text" id="cpIndustry" value="${esc(company.industry)}"></div>
            <div class="field"><label for="cpLocation">HQ Location</label><input type="text" id="cpLocation" value="${esc(company.location)}"></div>
            <div class="field"><label for="cpSize">Company Size</label><input type="text" id="cpSize" value="${esc(company.size)}"></div>
            <div class="field"><label for="cpWebsite">Website</label><input type="url" id="cpWebsite" value="${esc(company.website || "")}"></div>
            <div class="field"><label for="cpTagline">Tagline</label><input type="text" id="cpTagline" value="${esc(company.tagline || "")}"></div>
          </div>
          <div class="field"><label for="cpDesc">About Company</label><textarea id="cpDesc" rows="3">${esc(company.description || "")}</textarea></div>
          <button type="submit" class="btn btn-primary">Save Company Profile</button>
        </form>`;

      document.getElementById("compProfileForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        await api("/company/profile", {
          method: "PUT",
          body: JSON.stringify({
            name: document.getElementById("cpName").value,
            industry: document.getElementById("cpIndustry").value,
            location: document.getElementById("cpLocation").value,
            size: document.getElementById("cpSize").value,
            website: document.getElementById("cpWebsite").value,
            tagline: document.getElementById("cpTagline").value,
            description: document.getElementById("cpDesc").value,
          }),
        });
        data = await loadCompanyData();
        showToast("Company profile updated!");
        draw();
      });
    }
  }

  function openJobEditorModal(job) {
    openDialog(
      "detailDialog",
      job ? "Edit Job Vacancy" : "Post New Job Vacancy",
      `
        <form id="jobEditorForm">
          <div class="charts-row" style="margin-block-end:8px">
            <div class="field"><label for="jeTitle">Job Title</label><input type="text" id="jeTitle" required minlength="3" value="${esc(job?.title || "")}"></div>
            <div class="field"><label for="jeLoc">Location</label><input type="text" id="jeLoc" required value="${esc(job?.location || data.company.location || "Bengaluru")}"></div>
            <div class="field">
              <label for="jeWorkMode">Work Mode</label>
              <select id="jeWorkMode">
                ${["Remote", "Hybrid", "On-site"].map((w) => `<option value="${w}" ${job?.workMode === w ? "selected" : ""}>${w}</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label for="jeType">Job Type</label>
              <select id="jeType">
                ${["Full-time", "Part-time", "Internship"].map((t) => `<option value="${t}" ${job?.jobType === t ? "selected" : ""}>${t}</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label for="jeLevel">Experience Level</label>
              <select id="jeLevel">
                ${["Internship", "Entry-level", "Mid-level", "Senior"].map((l) => `<option value="${l}" ${job?.experienceLevel === l ? "selected" : ""}>${l}</option>`).join("")}
              </select>
            </div>
            <div class="field"><label for="jeSalary">Salary Display</label><input type="text" id="jeSalary" value="${esc(job?.salaryDisplay || "₹8L – ₹14L")}"></div>
          </div>
          <div class="field"><label for="jeSkills">Required Skills (comma-separated)</label><input type="text" id="jeSkills" required value="${esc((job?.skills || []).join(", "))}"></div>
          <div class="field"><label for="jeDesc">Job Description</label><textarea id="jeDesc" rows="4" required minlength="15">${esc(job?.description || "")}</textarea></div>
          <button type="submit" class="btn btn-primary full-width">${job ? "Save Changes" : "Publish Job Vacancy"}</button>
        </form>
      `
    );

    document.getElementById("jobEditorForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const payload = {
        title: document.getElementById("jeTitle").value,
        location: document.getElementById("jeLoc").value,
        workMode: document.getElementById("jeWorkMode").value,
        jobType: document.getElementById("jeType").value,
        experienceLevel: document.getElementById("jeLevel").value,
        salaryDisplay: document.getElementById("jeSalary").value,
        skills: document.getElementById("jeSkills").value,
        description: document.getElementById("jeDesc").value,
      };
      try {
        if (job) {
          await api(`/company/jobs/${job._id}`, { method: "PUT", body: JSON.stringify(payload) });
        } else {
          await api("/company/jobs", { method: "POST", body: JSON.stringify(payload) });
        }
        closeDialog("detailDialog");
        data = await loadCompanyData();
        showToast(job ? "Job vacancy updated." : "New job vacancy published!");
        activeTab = "jobs";
        draw();
      } catch (err) {
        showToast(err.message, "err");
      }
    });
  }

  function openScheduleInterviewModal(app) {
    const tomorrow = new Date(Date.now() + 24 * 3600 * 1000).toISOString().slice(0, 16);
    openDialog(
      "detailDialog",
      `Schedule Interview — ${app.studentId?.name || "Candidate"}`,
      `
        <form id="schedIvForm">
          <div class="field"><label for="siDate">Date &amp; Time</label><input type="datetime-local" id="siDate" required value="${tomorrow}"></div>
          <div class="field"><label for="siDur">Duration (minutes)</label><input type="number" id="siDur" min="15" max="120" value="30"></div>
          <div class="field"><label for="siLink">Online Meeting Link (leave blank to auto-generate)</label><input type="url" id="siLink" placeholder="https://meet.jit.si/..."></div>
          <div class="field"><label for="siNotes">Interview Notes</label><textarea id="siNotes" rows="3" placeholder="Topics, panelist, or portfolio walkthrough notes"></textarea></div>
          <button type="submit" class="btn btn-primary full-width">Confirm &amp; Notify Candidate</button>
        </form>`
    );

    document.getElementById("schedIvForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await api("/company/interviews", {
          method: "POST",
          body: JSON.stringify({
            applicationId: app._id,
            scheduledAt: document.getElementById("siDate").value,
            durationMinutes: Number(document.getElementById("siDur").value) || 30,
            meetingLink: document.getElementById("siLink").value,
            notes: document.getElementById("siNotes").value,
          }),
        });
        closeDialog("detailDialog");
        data = await loadCompanyData();
        showToast("Interview scheduled and student notified!");
        draw();
      } catch (err) {
        showToast(err.message, "err");
      }
    });
  }

  draw();
}

/* ==========================================================================
   C. ADMIN DASHBOARD
   ========================================================================== */
async function renderAdminDashboard(root) {
  let activeTab = "overview";
  let data = await loadAdminData();

  async function loadAdminData() {
    const [overview, users, companies, jobs, fairs, applications, reports] = await Promise.all([
      api("/admin/overview"),
      api("/admin/users"),
      api("/admin/companies"),
      api("/admin/jobs"),
      api("/admin/fairs"),
      api("/admin/applications"),
      api("/admin/reports"),
    ]);
    return { overview, users, companies, jobs, fairs, applications, reports };
  }

  function draw() {
    const { overview, users, companies, jobs, fairs, applications, reports } = data;
    const t = overview.totals;

    root.innerHTML = `
      <div class="section-header">
        <div>
          <h1>Platform Admin Dashboard</h1>
          <p class="muted">Verify companies, oversee job postings, manage virtual fairs, and monitor reports.</p>
        </div>
      </div>

      <div class="dash-shell">
        <aside class="card dash-sidebar" aria-label="Admin Navigation">
          ${[
            ["overview", "Analytics & KPIs"],
            ["companies", `Verify Companies (${t.pendingCompanies} pending)`],
            ["users", `Manage Users (${t.users})`],
            ["jobs", `Job Postings (${t.jobs})`],
            ["fairs", `Virtual Job Fairs (${t.fairs})`],
            ["apps", `Applications (${t.applications})`],
            ["reports", `Reported Content (${t.openReports})`],
          ]
            .map(([id, label]) => `<button type="button" class="dash-tab ${activeTab === id ? "is-active" : ""}" data-tab="${id}">${label}</button>`)
            .join("")}
        </aside>
        <div id="adminTabBody"></div>
      </div>`;

    root.querySelectorAll(".dash-tab").forEach((b) =>
      b.addEventListener("click", () => {
        activeTab = b.dataset.tab;
        draw();
      })
    );

    const body = document.getElementById("adminTabBody");

    if (activeTab === "overview") {
      body.innerHTML = `
        <div class="kpi-grid">
          <div class="card kpi-card"><strong>${t.users}</strong><span>Total Users (${t.students} Students)</span></div>
          <div class="card kpi-card"><strong>${t.verifiedCompanies}/${t.companies}</strong><span>Verified Companies</span></div>
          <div class="card kpi-card"><strong>${t.activeJobs}</strong><span>Active Jobs</span></div>
          <div class="card kpi-card"><strong>${t.applications}</strong><span>Total Applications</span></div>
        </div>
        <div class="charts-row">
          <div class="card"><h3>Applications by Pipeline Stage</h3><div class="chart-box"><canvas id="admAppsChart"></canvas></div></div>
          <div class="card"><h3>Jobs by Work Mode &amp; Type</h3><div class="chart-box"><canvas id="admJobsChart"></canvas></div></div>
        </div>`;

      const ab = overview.charts.appsByStatus;
      renderChart("admAppsChart", {
        type: "doughnut",
        data: {
          labels: ["Applied", "Reviewing", "Shortlisted", "Interview", "Offered", "Rejected"],
          datasets: [{ data: [ab.applied, ab.reviewing, ab.shortlisted, ab.interview_scheduled, ab.offered, ab.rejected], backgroundColor: ["#94a3b8", "#2563eb", "#d97706", "#0f766e", "#16a34a", "#dc2626"] }],
        },
      });
      const wm = overview.charts.jobsByWorkMode;
      const jt = overview.charts.jobsByType;
      renderChart("admJobsChart", {
        type: "bar",
        data: {
          labels: ["Remote", "Hybrid", "On-site", "Full-time", "Part-time", "Internship"],
          datasets: [{ label: "Job Postings", data: [wm.Remote, wm.Hybrid, wm["On-site"], jt["Full-time"], jt["Part-time"], jt.Internship], backgroundColor: "#2563eb" }],
        },
      });
      return;
    }

    if (activeTab === "companies") {
      body.innerHTML = `
        <div class="card table-wrap">
          <h3>Company Verification &amp; Management</h3>
          <table>
            <thead><tr><th>Company</th><th>Industry</th><th>Location</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              ${companies
                .map(
                  (c) => `<tr>
                  <td><strong>${esc(c.name)}</strong><div class="muted">${esc(c.userId?.email || "")}</div></td>
                  <td>${esc(c.industry)}</td>
                  <td>${esc(c.location)}</td>
                  <td>${statusPill(c.verificationStatus)}</td>
                  <td>
                    <button type="button" class="btn btn-teal btn-sm ver-btn" data-id="${esc(c._id)}" data-st="verified">Verify</button>
                    <button type="button" class="btn btn-danger btn-sm ver-btn" data-id="${esc(c._id)}" data-st="rejected">Reject</button>
                  </td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>`;
      body.querySelectorAll(".ver-btn").forEach((b) =>
        b.addEventListener("click", async () => {
          await api(`/admin/companies/${b.dataset.id}/verify`, {
            method: "PATCH",
            body: JSON.stringify({ verificationStatus: b.dataset.st }),
          });
          data = await loadAdminData();
          showToast(`Company status updated to ${b.dataset.st}.`);
          draw();
        })
      );
      return;
    }

    if (activeTab === "users") {
      body.innerHTML = `
        <div class="card table-wrap">
          <h3>All Registered Users</h3>
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${users
                .map(
                  (u) => `<tr>
                  <td><strong>${esc(u.name)}</strong></td>
                  <td>${esc(u.email)}</td>
                  <td>${statusPill(u.role)}</td>
                  <td>${u.isActive ? '<span class="pill pill-green">Active</span>' : '<span class="pill pill-red">Suspended</span>'}</td>
                  <td>
                    ${
                      u.role !== "admin"
                        ? `<button type="button" class="btn btn-outline btn-sm tog-user-btn" data-id="${esc(u._id)}" data-active="${!u.isActive}">${u.isActive ? "Suspend" : "Activate"}</button>`
                        : "—"
                    }
                  </td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>`;
      body.querySelectorAll(".tog-user-btn").forEach((b) =>
        b.addEventListener("click", async () => {
          await api(`/admin/users/${b.dataset.id}/status`, {
            method: "PATCH",
            body: JSON.stringify({ isActive: b.dataset.active === "true" }),
          });
          data = await loadAdminData();
          showToast("User status updated.");
          draw();
        })
      );
      return;
    }

    if (activeTab === "jobs") {
      body.innerHTML = `
        <div class="card table-wrap">
          <h3>All Job Postings</h3>
          <table>
            <thead><tr><th>Title</th><th>Company</th><th>Type</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              ${jobs
                .map(
                  (j) => `<tr>
                  <td><strong>${esc(j.title)}</strong></td>
                  <td>${esc(j.companyId?.name || "")}</td>
                  <td>${esc(j.workMode)} · ${esc(j.jobType)}</td>
                  <td>${statusPill(j.status)}</td>
                  <td>
                    <button type="button" class="btn btn-outline btn-sm j-st-btn" data-id="${esc(j._id)}" data-st="${j.status === "active" ? "flagged" : "active"}">${j.status === "active" ? "Flag" : "Activate"}</button>
                    <button type="button" class="btn btn-danger btn-sm j-del-btn" data-id="${esc(j._id)}">Delete</button>
                  </td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>`;
      body.querySelectorAll(".j-st-btn").forEach((b) =>
        b.addEventListener("click", async () => {
          await api(`/admin/jobs/${b.dataset.id}/status`, { method: "PATCH", body: JSON.stringify({ status: b.dataset.st }) });
          data = await loadAdminData();
          draw();
        })
      );
      body.querySelectorAll(".j-del-btn").forEach((b) =>
        b.addEventListener("click", async () => {
          await api(`/admin/jobs/${b.dataset.id}`, { method: "DELETE" });
          data = await loadAdminData();
          draw();
        })
      );
      return;
    }

    if (activeTab === "fairs") {
      body.innerHTML = `
        <form id="createFairForm" class="card" style="margin-block-end:18px">
          <h3>Create Virtual Job Fair</h3>
          <div class="charts-row" style="margin-block-end:8px">
            <div class="field"><label for="afTitle">Fair Title</label><input type="text" id="afTitle" required minlength="4" placeholder="e.g. Winter Tech Hiring Expo 2026"></div>
            <div class="field"><label for="afTheme">Theme</label><input type="text" id="afTheme" value="Software, AI &amp; Product"></div>
            <div class="field"><label for="afStart">Start Date</label><input type="datetime-local" id="afStart" required></div>
            <div class="field">
              <label for="afStatus">Status</label>
              <select id="afStatus"><option value="upcoming">Upcoming</option><option value="live">Live</option></select>
            </div>
          </div>
          <div class="field"><label for="afDesc">Description</label><textarea id="afDesc" rows="2" required minlength="10"></textarea></div>
          <button type="submit" class="btn btn-primary">Create Virtual Job Fair</button>
        </form>
        <div class="card table-wrap">
          <h3>Existing Job Fairs</h3>
          <table><thead><tr><th>Title</th><th>Date</th><th>Registrations</th><th>Status</th></tr></thead><tbody>
            ${fairs.map((f) => `<tr><td><strong>${esc(f.title)}</strong></td><td>${formatDate(f.startDate)}</td><td>${f.registrations}</td><td>${statusPill(f.status)}</td></tr>`).join("")}
          </tbody></table>
        </div>`;

      document.getElementById("createFairForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        await api("/admin/fairs", {
          method: "POST",
          body: JSON.stringify({
            title: document.getElementById("afTitle").value,
            theme: document.getElementById("afTheme").value,
            startDate: document.getElementById("afStart").value,
            status: document.getElementById("afStatus").value,
            description: document.getElementById("afDesc").value,
          }),
        });
        data = await loadAdminData();
        showToast("Virtual job fair created!");
        draw();
      });
      return;
    }

    if (activeTab === "apps") {
      body.innerHTML = `
        <div class="card table-wrap">
          <h3>Recent Applications Across Platform</h3>
          <table>
            <thead><tr><th>Student</th><th>Job</th><th>Company</th><th>AI Match</th><th>Status</th></tr></thead>
            <tbody>
              ${applications.map((a) => `<tr><td>${esc(a.studentId?.name || "")}</td><td>${esc(a.jobId?.title || "")}</td><td>${esc(a.companyId?.name || "")}</td><td><span class="pill pill-teal">${a.matchPercent}%</span></td><td>${statusPill(a.status)}</td></tr>`).join("")}
            </tbody>
          </table>
        </div>`;
      return;
    }

    if (activeTab === "reports") {
      body.innerHTML = `
        <div class="card">
          <h3>Reported Content Queue</h3>
          ${
            reports.length
              ? reports
                  .map(
                    (r) => `
              <article class="card" style="margin-block-top:12px;background:var(--surface-soft)">
                <div class="card-top-row">
                  <strong>${esc(r.targetLabel || r.targetId)}</strong>
                  ${statusPill(r.status)}
                </div>
                <p class="muted" style="margin:6px 0">${esc(r.reason)} — reported by ${esc(r.reporterId?.name || "User")}</p>
                <div style="display:flex;gap:8px">
                  <button type="button" class="btn btn-teal btn-sm rep-act-btn" data-id="${esc(r._id)}" data-st="resolved">Resolve</button>
                  <button type="button" class="btn btn-outline btn-sm rep-act-btn" data-id="${esc(r._id)}" data-st="dismissed">Dismiss</button>
                </div>
              </article>`
                  )
                  .join("")
              : `<p class="muted">No reports submitted.</p>`
          }
        </div>`;
      body.querySelectorAll(".rep-act-btn").forEach((b) =>
        b.addEventListener("click", async () => {
          await api(`/admin/reports/${b.dataset.id}`, { method: "PATCH", body: JSON.stringify({ status: b.dataset.st }) });
          data = await loadAdminData();
          showToast(`Report marked ${b.dataset.st}.`);
          draw();
        })
      );
    }
  }

  draw();
}
