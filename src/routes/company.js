const express = require("express");
const crypto = require("node:crypto");
const {
  CompanyProfile,
  Job,
  Application,
  StudentProfile,
  User,
  Resume,
  Interview,
  JobFair,
  FairRegistration,
  Notification,
} = require("../models");
const { AppError, asyncHandler } = require("../middleware/errorHandler");
const { matchProfileWithJobs } = require("../services/pythonAi");

function createCompanyRouter({ auth, rateLimiter }) {
  const router = express.Router();

  router.use(auth.requireAuth, auth.requireRole("company"));

  async function getOwnCompany(userId) {
    const company = await CompanyProfile.findOne({ userId });
    if (!company) throw new AppError("Company profile not found.", 404);
    return company;
  }

  router.get(
    "/profile",
    asyncHandler(async (req, res) => {
      const company = await getOwnCompany(req.user._id);
      res.json({ user: req.user, company });
    })
  );

  router.put(
    "/profile",
    asyncHandler(async (req, res) => {
      const company = await getOwnCompany(req.user._id);
      company.name = String(req.body?.name || company.name).trim().slice(0, 120);
      company.tagline = String(req.body?.tagline ?? company.tagline).trim().slice(0, 180);
      company.description = String(req.body?.description ?? company.description).trim().slice(0, 1200);
      company.industry = String(req.body?.industry ?? company.industry).trim().slice(0, 80);
      company.size = String(req.body?.size ?? company.size).trim().slice(0, 60);
      company.location = String(req.body?.location ?? company.location).trim().slice(0, 80);
      company.website = String(req.body?.website ?? company.website).trim().slice(0, 200);
      if (req.body?.brandColor && /^#[0-9a-f]{6}$/i.test(req.body.brandColor)) {
        company.brandColor = req.body.brandColor;
      }
      await company.save();
      res.json({ ok: true, company });
    })
  );

  router.get(
    "/jobs",
    asyncHandler(async (req, res) => {
      const company = await getOwnCompany(req.user._id);
      const jobs = await Job.find({ companyId: company._id }).sort({ createdAt: -1 }).lean();
      const enriched = await Promise.all(
        jobs.map(async (j) => ({
          ...j,
          applicantCount: await Application.countDocuments({ jobId: j._id }),
        }))
      );
      res.json(enriched);
    })
  );

  router.post(
    "/jobs",
    rateLimiter,
    asyncHandler(async (req, res) => {
      const company = await getOwnCompany(req.user._id);
      const title = String(req.body?.title || "").trim();
      const description = String(req.body?.description || "").trim();
      const location = String(req.body?.location || company.location || "Remote").trim();
      const workMode = ["Remote", "Hybrid", "On-site"].includes(req.body?.workMode)
        ? req.body.workMode
        : "Hybrid";
      const jobType = ["Full-time", "Part-time", "Internship"].includes(req.body?.jobType)
        ? req.body.jobType
        : "Full-time";
      const experienceLevel = ["Internship", "Entry-level", "Mid-level", "Senior"].includes(
        req.body?.experienceLevel
      )
        ? req.body.experienceLevel
        : "Entry-level";

      const salaryMin = Math.max(0, Number(req.body?.salaryMin) || 600000);
      const salaryMax = Math.max(salaryMin, Number(req.body?.salaryMax) || 1200000);
      const salaryDisplay =
        String(req.body?.salaryDisplay || "").trim() ||
        `₹${(salaryMin / 100000).toFixed(1).replace(/\.0$/, "")}L – ₹${(salaryMax / 100000)
          .toFixed(1)
          .replace(/\.0$/, "")}L`;

      const rawSkills = Array.isArray(req.body?.skills)
        ? req.body.skills
        : String(req.body?.skills || "").split(",");
      const skills = Array.from(
        new Set(rawSkills.map((s) => String(s).trim().toLowerCase()).filter(Boolean))
      ).slice(0, 15);

      if (title.length < 3) throw new AppError("Job title must be at least 3 characters.", 400);
      if (description.length < 15) throw new AppError("Job description must be at least 15 characters.", 400);
      if (skills.length === 0) throw new AppError("Provide at least one required skill.", 400);

      const job = await Job.create({
        companyId: company._id,
        title,
        description,
        location,
        workMode,
        jobType,
        experienceLevel,
        salaryMin,
        salaryMax,
        salaryDisplay,
        skills,
        jobFairId: req.body?.jobFairId || null,
      });

      res.status(201).json({ ok: true, job });
    })
  );

  router.put(
    "/jobs/:id",
    asyncHandler(async (req, res) => {
      const company = await getOwnCompany(req.user._id);
      const job = await Job.findOne({ _id: req.params.id, companyId: company._id });
      if (!job) throw new AppError("Job posting not found.", 404);

      if (req.body?.title) job.title = String(req.body.title).trim().slice(0, 120);
      if (req.body?.description) job.description = String(req.body.description).trim().slice(0, 3000);
      if (req.body?.location) job.location = String(req.body.location).trim().slice(0, 80);
      if (["Remote", "Hybrid", "On-site"].includes(req.body?.workMode)) job.workMode = req.body.workMode;
      if (["Full-time", "Part-time", "Internship"].includes(req.body?.jobType)) job.jobType = req.body.jobType;
      if (["Internship", "Entry-level", "Mid-level", "Senior"].includes(req.body?.experienceLevel)) {
        job.experienceLevel = req.body.experienceLevel;
      }
      if (["active", "closed"].includes(req.body?.status)) job.status = req.body.status;
      if (req.body?.salaryDisplay) job.salaryDisplay = String(req.body.salaryDisplay).trim().slice(0, 60);
      if (req.body?.skills) {
        const raw = Array.isArray(req.body.skills) ? req.body.skills : String(req.body.skills).split(",");
        job.skills = Array.from(new Set(raw.map((s) => String(s).trim().toLowerCase()).filter(Boolean)));
      }
      await job.save();
      res.json({ ok: true, job });
    })
  );

  router.delete(
    "/jobs/:id",
    asyncHandler(async (req, res) => {
      const company = await getOwnCompany(req.user._id);
      const deleted = await Job.findOneAndDelete({ _id: req.params.id, companyId: company._id });
      if (!deleted) throw new AppError("Job posting not found.", 404);
      await Application.deleteMany({ jobId: deleted._id });
      res.json({ ok: true });
    })
  );

  router.get(
    "/applicants",
    asyncHandler(async (req, res) => {
      const company = await getOwnCompany(req.user._id);
      const filter = { companyId: company._id };
      if (req.query.jobId) filter.jobId = req.query.jobId;
      if (req.query.status && req.query.status !== "all") filter.status = req.query.status;

      const apps = await Application.find(filter)
        .sort({ matchPercent: -1, createdAt: -1 })
        .populate("jobId", "title location workMode jobType skills")
        .populate("studentId", "name email")
        .populate("resumeId")
        .lean();

      const studentIds = apps.map((a) => a.studentId?._id).filter(Boolean);
      const profiles = await StudentProfile.find({ userId: { $in: studentIds } }).lean();
      const profileMap = new Map(profiles.map((p) => [p.userId.toString(), p]));

      const enriched = apps.map((a) => ({
        ...a,
        studentProfile: profileMap.get(a.studentId?._id?.toString()) || null,
      }));
      res.json(enriched);
    })
  );

  router.patch(
    "/applications/:id/status",
    asyncHandler(async (req, res) => {
      const company = await getOwnCompany(req.user._id);
      const status = String(req.body?.status || "").trim();
      const valid = ["applied", "reviewing", "shortlisted", "interview_scheduled", "offered", "rejected"];
      if (!valid.includes(status)) {
        throw new AppError("Invalid application status.", 400);
      }

      const app = await Application.findOne({ _id: req.params.id, companyId: company._id }).populate("jobId", "title");
      if (!app) throw new AppError("Application not found.", 404);

      app.status = status;
      if (req.body?.recruiterNotes !== undefined) {
        app.recruiterNotes = String(req.body.recruiterNotes).trim().slice(0, 800);
      }
      await app.save();

      await Notification.create({
        userId: app.studentId,
        title: `Application Update: ${app.jobId?.title || "Role"}`,
        message: `${company.name} updated your application status to "${status.replace("_", " ")}".`,
        type: status === "rejected" ? "warning" : "info",
      });

      res.json({ ok: true, application: app });
    })
  );

  router.get(
    "/candidates",
    asyncHandler(async (req, res) => {
      const company = await getOwnCompany(req.user._id);
      const skillFilter = String(req.query.skills || "")
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      const eduFilter = String(req.query.education || "").trim().toLowerCase();
      const jobId = String(req.query.jobId || "").trim();

      const profiles = await StudentProfile.find().populate("userId", "name email isActive").lean();
      let candidates = profiles.filter((p) => p.userId && p.userId.isActive !== false);

      if (skillFilter.length > 0) {
        candidates = candidates.filter((c) => {
          const all = new Set([...(c.skills || []), ...(c.softSkills || [])].map((s) => s.toLowerCase()));
          return skillFilter.every((sk) => all.has(sk));
        });
      }

      if (eduFilter) {
        candidates = candidates.filter((c) =>
          (c.education || []).some(
            (e) =>
              (e.degree || "").toLowerCase().includes(eduFilter) ||
              (e.institution || "").toLowerCase().includes(eduFilter)
          )
        );
      }

      const companyJobs = await Job.find({ companyId: company._id, status: "active" }).lean();
      const targetJob =
        (jobId ? companyJobs.find((j) => j._id.toString() === jobId) : companyJobs[0]) || null;

      const withScores = await Promise.all(
        candidates.map(async (c) => {
          const latestResume = c.latestResumeId ? await Resume.findById(c.latestResumeId).lean() : null;
          let aiMatch = null;
          if (targetJob) {
            const resMatch = await matchProfileWithJobs(
              {
                summary: c.summary || "",
                skills: { all: [...(c.skills || []), ...(c.softSkills || [])] },
                education: c.education || [],
                experience: c.experience || [],
                projects: c.projects || [],
                totalYearsExperience: c.totalYearsExperience || 0,
              },
              [
                {
                  id: targetJob._id.toString(),
                  title: targetJob.title,
                  description: targetJob.description,
                  skills: targetJob.skills,
                  jobType: targetJob.jobType,
                  experienceLevel: targetJob.experienceLevel,
                },
              ]
            );
            aiMatch = resMatch.matches[0] || null;
          }
          return {
            ...c,
            resumeScore: latestResume?.resumeScore || null,
            matchedJobTitle: targetJob?.title || null,
            aiMatch,
          };
        })
      );

      withScores.sort((a, b) => (b.aiMatch?.matchPercent || 0) - (a.aiMatch?.matchPercent || 0));
      res.json({ targetJob, candidates: withScores });
    })
  );

  router.get(
    "/interviews",
    asyncHandler(async (req, res) => {
      const company = await getOwnCompany(req.user._id);
      const interviews = await Interview.find({ companyId: company._id })
        .sort({ scheduledAt: 1 })
        .populate("jobId", "title")
        .populate("studentId", "name email")
        .populate("jobFairId", "title")
        .lean();
      res.json(interviews);
    })
  );

  router.post(
    "/interviews",
    rateLimiter,
    asyncHandler(async (req, res) => {
      const company = await getOwnCompany(req.user._id);
      const { applicationId, jobId, studentId, scheduledAt, durationMinutes, meetingLink, notes, jobFairId } =
        req.body || {};

      let resolvedJobId = jobId;
      let resolvedStudentId = studentId;
      let app = null;

      if (applicationId) {
        app = await Application.findOne({ _id: applicationId, companyId: company._id });
        if (!app) throw new AppError("Application not found.", 404);
        resolvedJobId = app.jobId;
        resolvedStudentId = app.studentId;
      }

      if (!resolvedJobId || !resolvedStudentId) {
        throw new AppError("Job and student are required to schedule an interview.", 400);
      }

      const when = new Date(scheduledAt);
      if (Number.isNaN(when.getTime())) {
        throw new AppError("Provide a valid interview date and time.", 400);
      }

      const roomSlug = `${company.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${crypto
        .randomBytes(3)
        .toString("hex")}`;
      const finalLink = String(meetingLink || "").trim() || `https://meet.jit.si/vjf-${roomSlug}`;

      const interview = await Interview.create({
        applicationId: app?._id || null,
        jobId: resolvedJobId,
        companyId: company._id,
        studentId: resolvedStudentId,
        jobFairId: jobFairId || null,
        scheduledAt: when,
        durationMinutes: Math.max(15, Math.min(120, Number(durationMinutes) || 30)),
        meetingLink: finalLink,
        notes: String(notes || "").trim().slice(0, 600),
      });

      if (app) {
        app.status = "interview_scheduled";
        await app.save();
      }

      const job = await Job.findById(resolvedJobId).lean();
      await Notification.create({
        userId: resolvedStudentId,
        title: `Interview Scheduled — ${company.name}`,
        message: `You have an interview for ${job?.title || "your application"} on ${when.toLocaleString()}.`,
        type: "interview",
      });

      res.status(201).json({ ok: true, interview });
    })
  );

  router.post(
    "/fairs/:fairId/register",
    asyncHandler(async (req, res) => {
      const company = await getOwnCompany(req.user._id);
      const fair = await JobFair.findById(req.params.fairId).lean();
      if (!fair) throw new AppError("Virtual job fair not found.", 404);

      const existing = await FairRegistration.findOne({
        jobFairId: fair._id,
        userId: req.user._id,
      }).lean();
      if (existing) {
        return res.json({ ok: true, alreadyRegistered: true, registration: existing });
      }

      const count = await FairRegistration.countDocuments({ jobFairId: fair._id, role: "company" });
      const boothCode = `BOOTH-${String.fromCharCode(65 + Math.floor(count / 4))}${(count % 4) + 1}`;

      const reg = await FairRegistration.create({
        jobFairId: fair._id,
        userId: req.user._id,
        role: "company",
        companyId: company._id,
        boothCode,
        boothTagline: String(req.body?.boothTagline || company.tagline).trim().slice(0, 140),
      });

      res.status(201).json({ ok: true, registration: reg });
    })
  );

  router.get(
    "/analytics",
    asyncHandler(async (req, res) => {
      const company = await getOwnCompany(req.user._id);
      const [jobs, apps, interviews, fairRegs] = await Promise.all([
        Job.find({ companyId: company._id }).lean(),
        Application.find({ companyId: company._id }).lean(),
        Interview.find({ companyId: company._id }).lean(),
        FairRegistration.countDocuments({ companyId: company._id }),
      ]);

      const statusCounts = {
        applied: 0,
        reviewing: 0,
        shortlisted: 0,
        interview_scheduled: 0,
        offered: 0,
        rejected: 0,
      };
      let scoreSum = 0;
      const appsByJob = new Map();

      for (const a of apps) {
        statusCounts[a.status] = (statusCounts[a.status] || 0) + 1;
        scoreSum += a.matchPercent || 0;
        const k = a.jobId.toString();
        appsByJob.set(k, (appsByJob.get(k) || 0) + 1);
      }

      res.json({
        totals: {
          jobs: jobs.length,
          activeJobs: jobs.filter((j) => j.status === "active").length,
          applications: apps.length,
          interviews: interviews.length,
          fairsJoined: fairRegs,
          avgMatchPercent: apps.length ? Math.round(scoreSum / apps.length) : 0,
        },
        statusCounts,
        applicationsPerJob: jobs.map((j) => ({
          title: j.title,
          count: appsByJob.get(j._id.toString()) || 0,
        })),
      });
    })
  );

  router.get(
    "/notifications",
    asyncHandler(async (req, res) => {
      const list = await Notification.find({ userId: req.user._id })
        .sort({ createdAt: -1 })
        .limit(20)
        .lean();
      res.json(list);
    })
  );

  return router;
}

module.exports = { createCompanyRouter };
