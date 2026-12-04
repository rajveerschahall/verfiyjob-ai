const express = require("express");
const {
  User,
  CompanyProfile,
  Job,
  Application,
  JobFair,
  FairRegistration,
  StudentProfile,
  Report,
  ContactMessage,
} = require("../models");
const { AppError, asyncHandler } = require("../middleware/errorHandler");
const { matchProfileWithJobs } = require("../services/pythonAi");

function createPublicRouter({ auth }) {
  const router = express.Router();

  router.get(
    "/health",
    asyncHandler(async (_req, res) => {
      const [users, companies, jobs, fairs] = await Promise.all([
        User.countDocuments(),
        CompanyProfile.countDocuments(),
        Job.countDocuments({ status: "active" }),
        JobFair.countDocuments(),
      ]);
      res.json({ status: "ok", stats: { users, companies, jobs, fairs } });
    })
  );

  router.get(
    "/overview",
    asyncHandler(async (_req, res) => {
      const [students, companiesCount, activeJobs, applicationsCount, fairs, featuredJobs, featuredCompanies] =
        await Promise.all([
          User.countDocuments({ role: "student" }),
          CompanyProfile.countDocuments({ verificationStatus: "verified" }),
          Job.countDocuments({ status: "active" }),
          Application.countDocuments(),
          JobFair.find().sort({ startDate: 1 }).limit(4).lean(),
          Job.find({ status: "active" })
            .sort({ createdAt: -1 })
            .limit(6)
            .populate("companyId", "name industry location brandColor verificationStatus")
            .lean(),
          CompanyProfile.find({ verificationStatus: "verified" }).sort({ createdAt: 1 }).limit(6).lean(),
        ]);

      const companiesWithCounts = await Promise.all(
        featuredCompanies.map(async (c) => ({
          ...c,
          openJobsCount: await Job.countDocuments({ companyId: c._id, status: "active" }),
        }))
      );

      res.json({
        stats: {
          students,
          companies: companiesCount,
          jobs: activeJobs,
          applications: applicationsCount,
          fairs: fairs.length,
        },
        fairs,
        featuredJobs,
        featuredCompanies: companiesWithCounts,
      });
    })
  );

  router.get(
    "/jobs",
    auth.optionalAuth,
    asyncHandler(async (req, res) => {
      const filter = { status: "active" };
      const q = String(req.query.q || "").trim();
      const location = String(req.query.location || "").trim();
      const workMode = String(req.query.workMode || "").trim();
      const jobType = String(req.query.jobType || "").trim();
      const experienceLevel = String(req.query.experienceLevel || "").trim();
      const skill = String(req.query.skill || "").trim().toLowerCase();
      const companyId = String(req.query.companyId || "").trim();
      const jobFairId = String(req.query.jobFairId || "").trim();
      const minSalary = Number(req.query.minSalary) || 0;

      if (location && location.toLowerCase() !== "all") {
        filter.location = new RegExp(location.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      }
      if (workMode && workMode.toLowerCase() !== "all") {
        filter.workMode = workMode;
      }
      if (jobType && jobType.toLowerCase() !== "all") {
        filter.jobType = jobType;
      }
      if (experienceLevel && experienceLevel.toLowerCase() !== "all") {
        filter.experienceLevel = experienceLevel;
      }
      if (companyId) filter.companyId = companyId;
      if (jobFairId) filter.jobFairId = jobFairId;
      if (minSalary > 0) filter.salaryMax = { $gte: minSalary };
      if (skill) {
        filter.skills = { $in: skill.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean) };
      }

      let jobs = await Job.find(filter)
        .sort({ createdAt: -1 })
        .populate("companyId", "name tagline industry location brandColor verificationStatus")
        .populate("jobFairId", "title status")
        .lean();

      if (q) {
        const ql = q.toLowerCase();
        jobs = jobs.filter(
          (j) =>
            j.title.toLowerCase().includes(ql) ||
            j.description.toLowerCase().includes(ql) ||
            j.location.toLowerCase().includes(ql) ||
            j.companyId?.name?.toLowerCase().includes(ql) ||
            j.skills.some((s) => s.includes(ql))
        );
      }

      if (req.user?.role === "student" && jobs.length > 0) {
        const profile = await StudentProfile.findOne({ userId: req.user._id }).lean();
        if (profile && (profile.skills?.length || profile.summary)) {
          const { matches } = await matchProfileWithJobs(
            {
              summary: profile.summary,
              skills: { all: [...(profile.skills || []), ...(profile.softSkills || [])] },
              education: profile.education || [],
              experience: profile.experience || [],
              projects: profile.projects || [],
              totalYearsExperience: profile.totalYearsExperience || 0,
            },
            jobs.map((j) => ({
              id: j._id.toString(),
              title: j.title,
              description: j.description,
              skills: j.skills,
              jobType: j.jobType,
              experienceLevel: j.experienceLevel,
            }))
          );
          const matchMap = new Map(matches.map((m) => [m.jobId, m]));
          jobs = jobs.map((j) => ({ ...j, aiMatch: matchMap.get(j._id.toString()) || null }));
        }
      }

      res.json(jobs);
    })
  );

  router.get(
    "/jobs/:id",
    auth.optionalAuth,
    asyncHandler(async (req, res) => {
      const job = await Job.findById(req.params.id)
        .populate("companyId")
        .populate("jobFairId", "title startDate endDate status")
        .lean();
      if (!job) throw new AppError("Job posting not found.", 404);

      let aiMatch = null;
      if (req.user?.role === "student") {
        const profile = await StudentProfile.findOne({ userId: req.user._id }).lean();
        if (profile) {
          const { matches } = await matchProfileWithJobs(
            {
              summary: profile.summary,
              skills: { all: [...(profile.skills || []), ...(profile.softSkills || [])] },
              education: profile.education || [],
              experience: profile.experience || [],
              projects: profile.projects || [],
              totalYearsExperience: profile.totalYearsExperience || 0,
            },
            [
              {
                id: job._id.toString(),
                title: job.title,
                description: job.description,
                skills: job.skills,
                jobType: job.jobType,
                experienceLevel: job.experienceLevel,
              },
            ]
          );
          aiMatch = matches[0] || null;
        }
      }

      res.json({ ...job, aiMatch });
    })
  );

  router.get(
    "/companies",
    asyncHandler(async (_req, res) => {
      const companies = await CompanyProfile.find().sort({ verificationStatus: -1, name: 1 }).lean();
      const enriched = await Promise.all(
        companies.map(async (c) => ({
          ...c,
          openJobsCount: await Job.countDocuments({ companyId: c._id, status: "active" }),
        }))
      );
      res.json(enriched);
    })
  );

  router.get(
    "/companies/:id",
    asyncHandler(async (req, res) => {
      const company = await CompanyProfile.findById(req.params.id).lean();
      if (!company) throw new AppError("Company not found.", 404);
      const jobs = await Job.find({ companyId: company._id, status: "active" }).lean();
      res.json({ ...company, jobs });
    })
  );

  router.get(
    "/fairs",
    auth.optionalAuth,
    asyncHandler(async (req, res) => {
      const fairs = await JobFair.find().sort({ startDate: 1 }).lean();
      const enriched = await Promise.all(
        fairs.map(async (f) => {
          const regs = await FairRegistration.find({ jobFairId: f._id })
            .populate("companyId", "name tagline industry location brandColor verificationStatus")
            .populate("userId", "name role")
            .lean();

          const booths = regs.filter((r) => r.role === "company" && r.companyId);
          const studentCount = regs.filter((r) => r.role === "student").length;
          const isRegistered = req.user
            ? regs.some((r) => r.userId?._id?.toString() === req.user._id.toString())
            : false;

          return {
            ...f,
            boothsCount: booths.length,
            participantsCount: regs.length,
            studentCount,
            isRegistered,
            booths,
          };
        })
      );
      res.json(enriched);
    })
  );

  router.get(
    "/fairs/:id",
    auth.optionalAuth,
    asyncHandler(async (req, res) => {
      const fair = await JobFair.findById(req.params.id).lean();
      if (!fair) throw new AppError("Virtual job fair not found.", 404);

      const regs = await FairRegistration.find({ jobFairId: fair._id })
        .populate("companyId")
        .populate("userId", "name email role")
        .lean();

      const booths = await Promise.all(
        regs
          .filter((r) => r.role === "company" && r.companyId)
          .map(async (r) => {
            const jobs = await Job.find({
              companyId: r.companyId._id,
              status: "active",
            }).lean();
            return {
              registrationId: r._id,
              boothCode: r.boothCode || "BOOTH",
              boothTagline: r.boothTagline || r.companyId.tagline,
              company: r.companyId,
              jobs,
            };
          })
      );

      const participants = regs.map((r) => ({
        name: r.userId?.name || "Participant",
        role: r.role,
        companyName: r.companyId?.name || "",
        boothCode: r.boothCode || "",
        registeredAt: r.createdAt,
      }));

      const isRegistered = req.user
        ? regs.some((r) => r.userId?._id?.toString() === req.user._id.toString())
        : false;

      res.json({ ...fair, booths, participants, isRegistered });
    })
  );

  router.post(
    "/reports",
    auth.requireAuth,
    asyncHandler(async (req, res) => {
      const targetType = ["job", "company", "user"].includes(req.body?.targetType)
        ? req.body.targetType
        : "job";
      const targetId = String(req.body?.targetId || "").trim();
      const targetLabel = String(req.body?.targetLabel || "").trim().slice(0, 140);
      const reason = String(req.body?.reason || "").trim().slice(0, 600);

      if (!targetId || reason.length < 5) {
        throw new AppError("Provide a valid target and reason (at least 5 characters).", 400);
      }

      const report = await Report.create({
        reporterId: req.user._id,
        targetType,
        targetId,
        targetLabel,
        reason,
      });
      res.status(201).json({ ok: true, report });
    })
  );

  router.post(
    "/contact",
    asyncHandler(async (req, res) => {
      const name = String(req.body?.name || "").trim().slice(0, 100);
      const email = String(req.body?.email || "").trim().slice(0, 120);
      const subject = String(req.body?.subject || "").trim().slice(0, 160);
      const message = String(req.body?.message || "").trim().slice(0, 1500);

      if (name.length < 2 || !email.includes("@") || message.length < 10) {
        throw new AppError("Please provide your name, a valid email, and a message (10+ characters).", 400);
      }

      const saved = await ContactMessage.create({ name, email, subject: subject || "General Inquiry", message });
      res.status(201).json({ ok: true, id: saved._id });
    })
  );

  return router;
}

module.exports = { createPublicRouter };
