import { api, getToken, setToken } from "./api.js";
import {
  esc,
  formatDate,
  formatDateTime,
  statusPill,
  initials,
  showToast,
  openDialog,
  closeDialog,
  initDialogBehavior,
} from "./ui.js";
import { renderDashboard } from "./dashboards.js";

const state = {
  route: "home",
  user: null,
  profile: null,
  savedJobIds: new Set(),
  pendingFilters: null,
  selectedFairId: null,
};

function updateAuthUI() {
  const loggedIn = Boolean(state.user);
  document.getElementById("authActions").hidden = loggedIn;
  document.getElementById("userActions").hidden = !loggedIn;
  document.getElementById("navDashboardItem").hidden = !loggedIn;

  if (loggedIn) {
    const labelMap = { student: "Student Dashboard", company: "Recruiter Dashboard", admin: "Admin Dashboard" };
    const label = labelMap[state.user.role] || "Dashboard";
    document.getElementById("navDashboardLink").textContent = label;
    document.getElementById("goDashboardBtn").textContent = label;
    refreshNotificationBadge();
  }
}

async function refreshNotificationBadge() {
  if (!state.user || state.user.role === "admin") {
    document.getElementById("notifBadge").textContent = "0";
    return;
  }
  try {
    const path = state.user.role === "student" ? "/student/notifications" : "/company/notifications";
    const list = await api(path);
    const unread = list.filter((n) => !n.read).length;
    document.getElementById("notifBadge").textContent = String(unread);
  } catch {
    // Ignore badge failure
  }
}

async function restoreSession() {
  if (!getToken()) {
    updateAuthUI();
    return;
  }
  try {
    const data = await api("/auth/me");
    state.user = data.user;
    state.profile = data.profile;
    if (data.profile?.savedJobs) {
      state.savedJobIds = new Set(data.profile.savedJobs.map(String));
    }
  } catch {
    setToken("");
    state.user = null;
    state.profile = null;
  }
  updateAuthUI();
}

function navigate(route, { filters = null } = {}) {
  const validRoutes = new Set(["home", "jobs", "companies", "fairs", "dashboard", "contact"]);
  const target = validRoutes.has(route) ? route : "home";

  if (target === "dashboard" && !state.user) {
    openAuthModal("login");
    showToast("Please sign in to access your dashboard.", "err");
    return;
  }

  state.route = target;
  if (filters) state.pendingFilters = filters;
  window.location.hash = target;

  document.querySelectorAll(".page-view").forEach((sec) => {
    sec.hidden = sec.id !== `view-${target}`;
  });

  document.querySelectorAll("#primaryMenu a[data-route]").forEach((a) => {
    if (a.dataset.route === target) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });

  const menu = document.getElementById("primaryMenu");
  if (menu?.matches(":popover-open")) {
    menu.hidePopover?.();
  }

  loadRouteView(target);
  window.scrollTo({ top: 0, behavior: "instant" });
}

async function loadRouteView(route) {
  if (route === "home") await loadHomeView();
  else if (route === "jobs") await loadJobsPortalView();
  else if (route === "companies") await loadCompaniesView();
  else if (route === "fairs") await loadFairsView();
  else if (route === "dashboard") {
    await renderDashboard({
      user: state.user,
      onOpenJob: openJobDetailsModal,
      onNavigate: (r) => navigate(r),
    });
  }
}

function renderJobCard(job) {
  const co = job.companyId || {};
  const saved = state.savedJobIds.has(String(job._id));
  return `
    <article class="card job-card">
      <div class="card-top-row">
        <div class="company-chip">
          <span class="monogram" style="background:${esc(co.brandColor || "#0f766e")}">${initials(co.name)}</span>
          <span>${esc(co.name || "Verified Employer")}</span>
        </div>
        ${
          job.aiMatch
            ? `<span class="pill pill-teal">${job.aiMatch.matchPercent}% AI match</span>`
            : statusPill(job.jobType)
        }
      </div>
      <h3>${esc(job.title)}</h3>
      <div class="meta-row">
        <span>${esc(job.location)}</span> ·
        <span>${esc(job.workMode)}</span> ·
        <span>${esc(job.experienceLevel)}</span>
      </div>
      <p class="muted" style="margin:0;font-size:0.88rem">${esc(job.description.slice(0, 115))}…</p>
      <div class="tag-row">
        ${(job.skills || []).slice(0, 5).map((s) => `<span class="tag">${esc(s)}</span>`).join("")}
      </div>
      <div class="card-footer-row">
        <strong>${esc(job.salaryDisplay)}</strong>
        <div style="display:flex;gap:6px">
          ${
            state.user?.role === "student"
              ? `<button type="button" class="btn btn-ghost btn-sm save-job-btn" data-id="${esc(job._id)}">${saved ? "Saved ★" : "Save ☆"}</button>`
              : ""
          }
          <button type="button" class="btn btn-primary btn-sm view-job-btn" data-id="${esc(job._id)}">Details &amp; Apply</button>
        </div>
      </div>
    </article>`;
}

function bindJobCardActions(container) {
  container.querySelectorAll(".view-job-btn").forEach((b) => {
    b.addEventListener("click", () => openJobDetailsModal(b.dataset.id));
  });
  container.querySelectorAll(".save-job-btn").forEach((b) => {
    b.addEventListener("click", async () => {
      try {
        const res = await api(`/student/saved-jobs/${b.dataset.id}`, { method: "POST" });
        state.savedJobIds = new Set(res.savedJobIds);
        b.textContent = res.saved ? "Saved ★" : "Save ☆";
        showToast(res.saved ? "Job saved to favorites." : "Removed from saved jobs.");
      } catch (err) {
        showToast(err.message, "err");
      }
    });
  });
}

async function loadHomeView() {
  const data = await api("/overview");
  document.getElementById("statStudents").textContent = data.stats.students;
  document.getElementById("statCompanies").textContent = data.stats.companies;
  document.getElementById("statJobs").textContent = data.stats.jobs;
  document.getElementById("statApplications").textContent = data.stats.applications;

  const fairsGrid = document.getElementById("homeFairsGrid");
  fairsGrid.innerHTML = data.fairs
    .map(
      (f) => `
    <article class="card job-card">
      <div class="card-top-row">
        <span class="pill pill-blue">${esc(f.theme)}</span>
        ${statusPill(f.status)}
      </div>
      <h3>${esc(f.title)}</h3>
      <p class="muted" style="margin:0">${esc(f.description)}</p>
      <div class="card-footer-row">
        <span class="muted">${formatDate(f.startDate)}</span>
        <button type="button" class="btn btn-primary btn-sm open-fair-home-btn" data-id="${esc(f._id)}">Enter Virtual Fair</button>
      </div>
    </article>`
    )
    .join("");

  fairsGrid.querySelectorAll(".open-fair-home-btn").forEach((b) =>
    b.addEventListener("click", () => {
      state.selectedFairId = b.dataset.id;
      navigate("fairs");
    })
  );

  const jobsGrid = document.getElementById("homeFeaturedJobs");
  jobsGrid.innerHTML = data.featuredJobs.map(renderJobCard).join("");
  bindJobCardActions(jobsGrid);

  const compGrid = document.getElementById("homeCompaniesGrid");
  compGrid.innerHTML = data.featuredCompanies.map(renderCompanyCard).join("");
  bindCompanyCardActions(compGrid);
}

function renderCompanyCard(c) {
  return `
    <article class="card job-card">
      <div class="card-top-row">
        <div class="company-chip">
          <span class="monogram" style="background:${esc(c.brandColor || "#0f766e")}">${initials(c.name)}</span>
          <div>
            <strong>${esc(c.name)}</strong>
            <div class="muted" style="font-size:0.78rem">${esc(c.industry)} · ${esc(c.location)}</div>
          </div>
        </div>
        ${statusPill(c.verificationStatus)}
      </div>
      <p class="muted" style="margin:0;font-size:0.88rem">${esc(c.tagline || c.description)}</p>
      <div class="card-footer-row">
        <span class="muted">${c.openJobsCount || 0} open roles</span>
        <button type="button" class="btn btn-outline btn-sm view-company-btn" data-id="${esc(c._id)}">View Company</button>
      </div>
    </article>`;
}

function bindCompanyCardActions(container) {
  container.querySelectorAll(".view-company-btn").forEach((b) => {
    b.addEventListener("click", () => openCompanyModal(b.dataset.id));
  });
}

async function loadJobsPortalView() {
  if (state.pendingFilters) {
    document.getElementById("filterQ").value = state.pendingFilters.q || "";
    document.getElementById("filterLocation").value = state.pendingFilters.location || "";
    state.pendingFilters = null;
  }

  const params = new URLSearchParams();
  const q = document.getElementById("filterQ").value.trim();
  const loc = document.getElementById("filterLocation").value.trim();
  const wm = document.getElementById("filterWorkMode").value;
  const jt = document.getElementById("filterJobType").value;
  const el = document.getElementById("filterExpLevel").value;
  const sal = document.getElementById("filterSalary").value;
  const sk = document.getElementById("filterSkills").value.trim();

  if (q) params.set("q", q);
  if (loc) params.set("location", loc);
  if (wm !== "all") params.set("workMode", wm);
  if (jt !== "all") params.set("jobType", jt);
  if (el !== "all") params.set("experienceLevel", el);
  if (sal !== "0") params.set("minSalary", sal);
  if (sk) params.set("skill", sk);

  const jobs = await api(`/jobs?${params.toString()}`);
  document.getElementById("jobsResultCount").textContent = `${jobs.length} roles found`;
  const grid = document.getElementById("jobsPortalGrid");
  grid.innerHTML = jobs.length
    ? jobs.map(renderJobCard).join("")
    : `<div class="card"><p class="muted">No matching jobs found. Try broadening your filters.</p></div>`;
  bindJobCardActions(grid);
}

async function loadCompaniesView() {
  const companies = await api("/companies");
  const grid = document.getElementById("companiesListGrid");
  grid.innerHTML = companies.map(renderCompanyCard).join("");
  bindCompanyCardActions(grid);
}

async function loadFairsView() {
  const fairs = await api("/fairs");
  const grid = document.getElementById("fairsListGrid");
  grid.innerHTML = fairs
    .map(
      (f) => `
    <article class="card job-card">
      <div class="card-top-row">
        <span class="pill pill-blue">${esc(f.theme)}</span>
        ${statusPill(f.status)}
      </div>
      <h3>${esc(f.title)}</h3>
      <p class="muted" style="margin:0">${esc(f.description)}</p>
      <div class="meta-row">
        <span>${formatDate(f.startDate)}</span> ·
        <span>${f.boothsCount} Company Booths</span> ·
        <span>${f.participantsCount} Participants</span>
      </div>
      <div class="card-footer-row">
        <button type="button" class="btn btn-outline btn-sm enter-fair-btn" data-id="${esc(f._id)}">Explore Booths &amp; Schedule</button>
        ${
          f.isRegistered
            ? `<span class="pill pill-green">Registered ✓</span>`
            : `<button type="button" class="btn btn-primary btn-sm join-fair-btn" data-id="${esc(f._id)}">Register Now</button>`
        }
      </div>
    </article>`
    )
    .join("");

  grid.querySelectorAll(".enter-fair-btn").forEach((b) =>
    b.addEventListener("click", () => openFairWorkspace(b.dataset.id))
  );
  grid.querySelectorAll(".join-fair-btn").forEach((b) =>
    b.addEventListener("click", async () => {
      if (!state.user) {
        openAuthModal("login");
        showToast("Please log in as a Student or Company to register for a fair.", "err");
        return;
      }
      try {
        const endpoint =
          state.user.role === "company"
            ? `/company/fairs/${b.dataset.id}/register`
            : `/student/fairs/${b.dataset.id}/register`;
        await api(endpoint, { method: "POST", body: JSON.stringify({}) });
        showToast("Successfully registered for the Virtual Job Fair!");
        await loadFairsView();
        await openFairWorkspace(b.dataset.id);
      } catch (err) {
        showToast(err.message, "err");
      }
    })
  );

  const targetFairId = state.selectedFairId || fairs[0]?._id;
  state.selectedFairId = null;
  if (targetFairId) {
    await openFairWorkspace(targetFairId);
  }
}

async function openFairWorkspace(fairId) {
  const fair = await api(`/fairs/${fairId}`);
  const box = document.getElementById("fairDetailWorkspace");
  box.hidden = false;

  box.innerHTML = `
    <div class="card">
      <div class="card-top-row">
        <div>
          <h2>${esc(fair.title)} — Live Virtual Fair Hub</h2>
          <p class="muted">${formatDate(fair.startDate)} to ${formatDate(fair.endDate)} · ${fair.booths.length} Virtual Booths</p>
        </div>
        ${statusPill(fair.status)}
      </div>

      <div class="charts-row" style="margin-block-start:16px">
        <div>
          <h3>Event Schedule</h3>
          ${(fair.schedule || [])
            .map(
              (s) => `
            <div class="schedule-item">
              <strong>${esc(s.time)} — ${esc(s.title)}</strong>
              <div class="muted">${esc(s.speaker)} · <span class="pill pill-neutral">${esc(s.track)}</span></div>
            </div>`
            )
            .join("")}
        </div>
        <div>
          <h3>Registered Participants (${fair.participants.length})</h3>
          <div class="tag-row">
            ${fair.participants
              .slice(0, 20)
              .map(
                (p) =>
                  `<span class="tag ${p.role === "company" ? "hit" : ""}">${esc(p.name)}${
                    p.boothCode ? ` (${esc(p.boothCode)})` : ""
                  }</span>`
              )
              .join("")}
          </div>
        </div>
      </div>

      <h3 style="margin-block-start:18px">Virtual Company Booths &amp; Interview Booking</h3>
      <div class="cards-grid cols-2">
        ${
          fair.booths.length
            ? fair.booths
                .map(
                  (b) => `
            <article class="card" style="background:var(--surface-soft)">
              <div class="card-top-row">
                <div class="company-chip">
                  <span class="monogram" style="background:${esc(b.company.brandColor || "#0f766e")}">${initials(b.company.name)}</span>
                  <div>
                    <strong>${esc(b.company.name)}</strong>
                    <div class="muted">${esc(b.boothCode)} · ${esc(b.company.industry)}</div>
                  </div>
                </div>
                <span class="pill pill-teal">Live Booth</span>
              </div>
              <p class="muted" style="margin:8px 0">${esc(b.boothTagline)}</p>
              ${b.jobs
                .map(
                  (j) => `
                <div class="card-footer-row" style="padding-block:8px">
                  <div>
                    <strong>${esc(j.title)}</strong>
                    <div class="muted" style="font-size:0.8rem">${esc(j.location)} · ${esc(j.salaryDisplay)}</div>
                  </div>
                  <div style="display:flex;gap:6px">
                    <button type="button" class="btn btn-outline btn-sm fair-job-btn" data-id="${esc(j._id)}">Role Info</button>
                    <button type="button" class="btn btn-teal btn-sm book-iv-btn" data-job-id="${esc(j._id)}" data-fair-id="${esc(fair._id)}">Book Interview</button>
                  </div>
                </div>`
                )
                .join("")}
            </article>`
                )
                .join("")
            : `<p class="muted">No company booths registered yet.</p>`
        }
      </div>
    </div>`;

  box.querySelectorAll(".fair-job-btn").forEach((b) =>
    b.addEventListener("click", () => openJobDetailsModal(b.dataset.id))
  );

  box.querySelectorAll(".book-iv-btn").forEach((b) =>
    b.addEventListener("click", async () => {
      if (!state.user || state.user.role !== "student") {
        openAuthModal("login");
        showToast("Log in as a Student to book a virtual booth interview.", "err");
        return;
      }
      try {
        const res = await api("/student/interviews/book", {
          method: "POST",
          body: JSON.stringify({
            jobId: b.dataset.jobId,
            jobFairId: b.dataset.fairId,
          }),
        });
        openDialog(
          "detailDialog",
          "Booth Interview Confirmed!",
          `
            <p>Your virtual interview slot has been scheduled.</p>
            <p><strong>Time:</strong> ${formatDateTime(res.interview.scheduledAt)}</p>
            <p><strong>Meeting Link:</strong> <a href="${esc(res.interview.meetingLink)}" target="_blank" rel="noopener noreferrer">${esc(res.interview.meetingLink)}</a></p>
            <p class="muted">You can also view this link anytime in your Student Dashboard → Fairs &amp; Interviews.</p>
          `
        );
      } catch (err) {
        showToast(err.message, "err");
      }
    })
  );
}

async function openJobDetailsModal(jobId) {
  const job = await api(`/jobs/${jobId}`);
  const co = job.companyId || {};
  const m = job.aiMatch;

  openDialog(
    "detailDialog",
    job.title,
    `
      <div class="meta-row" style="margin-block-end:12px">
        <span><strong>${esc(co.name || "Company")}</strong></span> ·
        <span>${esc(job.location)}</span> ·
        <span>${esc(job.workMode)}</span> ·
        <span>${esc(job.jobType)}</span> ·
        <span>${esc(job.salaryDisplay)}</span>
      </div>
      <p>${esc(job.description)}</p>
      <h4>Required Skills</h4>
      <div class="tag-row" style="margin-block-end:14px">
        ${(job.skills || []).map((s) => `<span class="tag ${m?.matchedSkills?.includes(s) ? "hit" : ""}">${esc(s)}</span>`).join("")}
      </div>
      ${
        m
          ? `
        <div class="card" style="background:var(--surface-soft);margin-block-end:14px">
          <div class="card-top-row">
            <strong>AI Suitability Analysis</strong>
            <span class="pill pill-teal">${m.matchPercent}% Match</span>
          </div>
          <p class="muted" style="margin:6px 0">${esc((m.reasons || []).join(" "))}</p>
          ${
            m.missingSkills?.length
              ? `<div class="tag-row">${m.missingSkills.map((s) => `<span class="tag miss">Missing: ${esc(s)}</span>`).join("")}</div>`
              : `<span class="pill pill-green">You meet all core skill requirements!</span>`
          }
        </div>`
          : ""
      }
      <form id="modalApplyForm">
        <div class="field">
          <label for="applyCoverNote">Cover Note to Recruiter (optional)</label>
          <textarea id="applyCoverNote" rows="2" placeholder="Highlight a relevant project or availability…"></textarea>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between">
          <button type="submit" class="btn btn-primary">Apply Now</button>
          <button type="button" class="btn btn-ghost" id="reportJobBtn">Report Posting</button>
        </div>
      </form>
    `
  );

  document.getElementById("modalApplyForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!state.user || state.user.role !== "student") {
      closeDialog("detailDialog");
      openAuthModal("login");
      showToast("Please log in as a Student to apply for jobs.", "err");
      return;
    }
    try {
      await api("/student/apply", {
        method: "POST",
        body: JSON.stringify({
          jobId: job._id,
          coverNote: document.getElementById("applyCoverNote").value,
        }),
      });
      showToast("Application submitted with AI match score!");
    } catch (err) {
      showToast(err.message, "err");
    }
  });

  document.getElementById("reportJobBtn").addEventListener("click", async () => {
    if (!state.user) {
      closeDialog("detailDialog");
      openAuthModal("login");
      return;
    }
    try {
      await api("/reports", {
        method: "POST",
        body: JSON.stringify({
          targetType: "job",
          targetId: job._id,
          targetLabel: `${job.title} — ${co.name || ""}`,
          reason: "Flagged by user for admin review from Job Details modal.",
        }),
      });
      showToast("Job reported to platform administrators.");
    } catch (err) {
      showToast(err.message, "err");
    }
  });
}

async function openCompanyModal(companyId) {
  const company = await api(`/companies/${companyId}`);
  openDialog(
    "detailDialog",
    company.name,
    `
      <div class="meta-row" style="margin-block-end:10px">
        <span>${esc(company.industry)}</span> ·
        <span>${esc(company.location)}</span> ·
        <span>${esc(company.size)}</span> ·
        ${statusPill(company.verificationStatus)}
      </div>
      <p>${esc(company.description || company.tagline)}</p>
      <h4>Open Vacancies (${company.jobs.length})</h4>
      ${company.jobs
        .map(
          (j) => `
        <div class="card-footer-row" style="padding-block:10px">
          <div>
            <strong>${esc(j.title)}</strong>
            <div class="muted">${esc(j.location)} · ${esc(j.workMode)} · ${esc(j.salaryDisplay)}</div>
          </div>
          <button type="button" class="btn btn-primary btn-sm comp-modal-job" data-id="${esc(j._id)}">View Role</button>
        </div>`
        )
        .join("") || '<p class="muted">No active vacancies right now.</p>'}
    `
  );
  document.querySelectorAll(".comp-modal-job").forEach((b) =>
    b.addEventListener("click", () => openJobDetailsModal(b.dataset.id))
  );
}

function openAuthModal(initialMode = "login") {
  let mode = initialMode;

  function drawAuth() {
    const isLogin = mode === "login";
    openDialog(
      "authDialog",
      isLogin ? "Sign In to HireSphere AI" : "Create Your Account",
      `
        <div style="display:flex;gap:8px;margin-block-end:16px">
          <button type="button" class="btn ${isLogin ? "btn-primary" : "btn-outline"} btn-sm" id="tabLogin">Login</button>
          <button type="button" class="btn ${!isLogin ? "btn-primary" : "btn-outline"} btn-sm" id="tabRegister">Register</button>
        </div>

        ${
          isLogin
            ? `
          <div class="card" style="background:var(--surface-soft);margin-block-end:14px;padding:12px">
            <strong style="font-size:0.84rem">One-Click Demo Logins:</strong>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-block-start:8px">
              <button type="button" class="btn btn-outline btn-sm demo-fill" data-email="student@jobfair.demo" data-pass="Student@123">Demo Student</button>
              <button type="button" class="btn btn-outline btn-sm demo-fill" data-email="recruiter@nimbus.demo" data-pass="Recruiter@123">Demo Recruiter</button>
              <button type="button" class="btn btn-outline btn-sm demo-fill" data-email="admin@jobfair.demo" data-pass="Admin@123">Demo Admin</button>
            </div>
          </div>
          <form id="authSubmitForm">
            <div class="field">
              <label for="authEmail">Email Address</label>
              <input type="email" id="authEmail" required autocomplete="email">
            </div>
            <div class="field">
              <label for="authPassword">Password</label>
              <input type="password" id="authPassword" required minlength="6" autocomplete="current-password">
            </div>
            <button type="submit" class="btn btn-primary full-width">Sign In</button>
          </form>`
            : `
          <form id="authSubmitForm">
            <div class="field">
              <label for="regRole">Account Role</label>
              <select id="regRole">
                <option value="student">Student / Job Seeker</option>
                <option value="company">Company / Recruiter</option>
              </select>
            </div>
            <div class="field">
              <label for="regName">Full Name</label>
              <input type="text" id="regName" required minlength="2" autocomplete="name">
            </div>
            <div class="field" id="regCompanyWrap" hidden>
              <label for="regCompany">Company Name</label>
              <input type="text" id="regCompany" placeholder="e.g. Acme Cloud Technologies">
            </div>
            <div class="field">
              <label for="authEmail">Email Address</label>
              <input type="email" id="authEmail" required autocomplete="email">
            </div>
            <div class="field">
              <label for="authPassword">Password (min 6 characters)</label>
              <input type="password" id="authPassword" required minlength="6" autocomplete="new-password">
            </div>
            <button type="submit" class="btn btn-primary full-width">Create Account</button>
          </form>`
        }
      `
    );

    document.getElementById("tabLogin").addEventListener("click", () => {
      mode = "login";
      drawAuth();
    });
    document.getElementById("tabRegister").addEventListener("click", () => {
      mode = "register";
      drawAuth();
    });

    document.querySelectorAll(".demo-fill").forEach((btn) =>
      btn.addEventListener("click", () => {
        document.getElementById("authEmail").value = btn.dataset.email;
        document.getElementById("authPassword").value = btn.dataset.pass;
      })
    );

    const roleSelect = document.getElementById("regRole");
    if (roleSelect) {
      roleSelect.addEventListener("change", () => {
        document.getElementById("regCompanyWrap").hidden = roleSelect.value !== "company";
      });
    }

    document.getElementById("authSubmitForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        let data;
        if (isLogin) {
          data = await api("/auth/login", {
            method: "POST",
            body: JSON.stringify({
              email: document.getElementById("authEmail").value,
              password: document.getElementById("authPassword").value,
            }),
          });
        } else {
          data = await api("/auth/register", {
            method: "POST",
            body: JSON.stringify({
              role: document.getElementById("regRole").value,
              name: document.getElementById("regName").value,
              companyName: document.getElementById("regCompany")?.value || "",
              email: document.getElementById("authEmail").value,
              password: document.getElementById("authPassword").value,
            }),
          });
        }
        setToken(data.token);
        state.user = data.user;
        state.profile = data.profile;
        state.savedJobIds = new Set((data.profile?.savedJobs || []).map(String));
        closeDialog("authDialog");
        updateAuthUI();
        showToast(`Signed in as ${data.user.name} (${data.user.role}).`);
        navigate("dashboard");
      } catch (err) {
        showToast(err.message, "err");
      }
    });
  }

  drawAuth();
}

function bindGlobalEvents() {
  initDialogBehavior();

  document.querySelectorAll("[data-route]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      navigate(el.dataset.route);
    });
  });

  document.querySelectorAll("[data-route-btn]").forEach((el) => {
    el.addEventListener("click", () => navigate(el.dataset.routeBtn));
  });

  document.getElementById("openLoginBtn").addEventListener("click", () => openAuthModal("login"));
  document.getElementById("openRegisterBtn").addEventListener("click", () => openAuthModal("register"));
  document.getElementById("goDashboardBtn").addEventListener("click", () => navigate("dashboard"));
  document.getElementById("notifNavBtn").addEventListener("click", () => navigate("dashboard"));

  document.getElementById("logoutBtn").addEventListener("click", async () => {
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    setToken("");
    state.user = null;
    state.profile = null;
    state.savedJobIds.clear();
    updateAuthUI();
    showToast("Logged out.");
    navigate("home");
  });

  document.getElementById("heroBrowseJobsBtn").addEventListener("click", () => navigate("jobs"));
  document.getElementById("heroBrowseCompaniesBtn").addEventListener("click", () => navigate("companies"));
  document.getElementById("heroFairBtn").addEventListener("click", () => navigate("fairs"));

  document.getElementById("heroSearchForm").addEventListener("submit", (e) => {
    e.preventDefault();
    navigate("jobs", {
      filters: {
        q: document.getElementById("heroQuery").value.trim(),
        location: document.getElementById("heroLocation").value.trim(),
      },
    });
  });

  document.getElementById("jobsFilterForm").addEventListener("submit", (e) => {
    e.preventDefault();
    loadJobsPortalView();
  });

  document.getElementById("resetJobFiltersBtn").addEventListener("click", () => {
    document.getElementById("jobsFilterForm").reset();
    loadJobsPortalView();
  });

  const handleContact = (formId, prefix) => {
    document.getElementById(formId).addEventListener("submit", async (e) => {
      e.preventDefault();
      const form = e.target;
      try {
        await api("/contact", {
          method: "POST",
          body: JSON.stringify({
            name: document.getElementById(`${prefix}Name`).value,
            email: document.getElementById(`${prefix}Email`).value,
            subject: document.getElementById(`${prefix}Subject`).value,
            message: document.getElementById(`${prefix}Message`).value,
          }),
        });
        form.reset();
        showToast("Thank you! Your message has been received.");
      } catch (err) {
        showToast(err.message, "err");
      }
    });
  };
  handleContact("contactForm", "contact");
  handleContact("contactViewForm", "cv");

  window.addEventListener("hashchange", () => {
    const hashRoute = window.location.hash.replace(/^#/, "") || "home";
    if (hashRoute !== state.route) navigate(hashRoute);
  });
}

async function boot() {
  bindGlobalEvents();
  await restoreSession();
  const initialRoute = window.location.hash.replace(/^#/, "") || "home";
  navigate(initialRoute);
}

boot();
