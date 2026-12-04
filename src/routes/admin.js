const express = require("express");
const {
  User,
  CompanyProfile,
  Job,
  Application,
  JobFair,
  Report,
  FairRegistration,
  Notification,
} = require("../models");
const { AppError, asyncHandler } = require("../middleware/errorHandler");

function createAdminRouter({ auth }) {
  const router = express.Router();

  router.use(auth.requireAuth, auth.requireRole("admin"));

  router.get(
    "/overview",
    asyncHandler(async (_req, res) => {
      const [
        totalUsers,
        studentsCount,
        companiesCount,
        verifiedCompanies,
        pendingCompanies,
        totalJobs,
        activeJobs,
        totalApps,
        totalFairs,
        openReports,
        allApps,
        allJobs,
      ] = await Promise.all([
        User.countDocuments(),
        User.countDocuments({ role: "student" }),
        CompanyProfile.countDocuments(),
        CompanyProfile.countDocuments({ verificationStatus: "verified" }),
        CompanyProfile.countDocuments({ verificationStatus: "pending" }),
        Job.countDocuments(),
        Job.countDocuments({ status: "active" }),
        Application.countDocuments(),
        JobFair.countDocuments(),
        Report.countDocuments({ status: "open" }),
        Application.find().select("status").lean(),
        Job.find().select("workMode jobType").lean(),
      ]);

      const appsByStatus = {
        applied: 0,
        reviewing: 0,
        shortlisted: 0,
        interview_scheduled: 0,
        offered: 0,
        rejected: 0,
      };
      for (const a of allApps) {
        appsByStatus[a.status] = (appsByStatus[a.status] || 0) + 1;
      }

      const jobsByWorkMode = { Remote: 0, Hybrid: 0, "On-site": 0 };
      const jobsByType = { "Full-time": 0, "Part-time": 0, Internship: 0 };
      for (const j of allJobs) {
        jobsByWorkMode[j.workMode] = (jobsByWorkMode[j.workMode] || 0) + 1;
        jobsByType[j.jobType] = (jobsByType[j.jobType] || 0) + 1;
      }

      res.json({
        totals: {
          users: totalUsers,
          students: studentsCount,
          companies: companiesCount,
          verifiedCompanies,
          pendingCompanies,
          jobs: totalJobs,
          activeJobs,
          applications: totalApps,
          fairs: totalFairs,
          openReports,
        },
        charts: {
          appsByStatus,
          jobsByWorkMode,
          jobsByType,
        },
      });
    })
  );

  router.get(
    "/users",
    asyncHandler(async (_req, res) => {
      const users = await User.find().select("-passwordHash").sort({ createdAt: -1 }).lean();
      res.json(users);
    })
  );

  router.patch(
    "/users/:id/status",
    asyncHandler(async (req, res) => {
      if (req.params.id === req.user._id.toString()) {
        throw new AppError("Administrators cannot suspend their own account.", 400);
      }
      const user = await User.findById(req.params.id);
      if (!user) throw new AppError("User not found.", 404);
      user.isActive = Boolean(req.body?.isActive);
      await user.save();
      res.json({ ok: true, user: { id: user._id, isActive: user.isActive } });
    })
  );

  router.get(
    "/companies",
    asyncHandler(async (_req, res) => {
      const companies = await CompanyProfile.find()
        .populate("userId", "name email isActive")
        .sort({ createdAt: -1 })
        .lean();
      res.json(companies);
    })
  );

  router.patch(
    "/companies/:id/verify",
    asyncHandler(async (req, res) => {
      const status = String(req.body?.verificationStatus || "").trim();
      if (!["verified", "rejected", "pending"].includes(status)) {
        throw new AppError("Invalid verification status.", 400);
      }
      const company = await CompanyProfile.findByIdAndUpdate(
        req.params.id,
        { $set: { verificationStatus: status } },
        { returnDocument: "after" }
      ).lean();
      if (!company) throw new AppError("Company not found.", 404);

      await Notification.create({
        userId: company.userId,
        title: `Company Verification: ${status.toUpperCase()}`,
        message:
          status === "verified"
            ? `${company.name} is now verified and featured across Virtual Job Fair.`
            : `${company.name} verification status was updated to ${status}.`,
        type: status === "verified" ? "success" : "warning",
      });

      res.json({ ok: true, company });
    })
  );

  router.get(
    "/jobs",
    asyncHandler(async (_req, res) => {
      const jobs = await Job.find()
        .populate("companyId", "name verificationStatus")
        .sort({ createdAt: -1 })
        .lean();
      res.json(jobs);
    })
  );

  router.patch(
    "/jobs/:id/status",
    asyncHandler(async (req, res) => {
      const status = String(req.body?.status || "").trim();
      if (!["active", "closed", "flagged"].includes(status)) {
        throw new AppError("Invalid job status.", 400);
      }
      const job = await Job.findByIdAndUpdate(req.params.id, { $set: { status } }, { returnDocument: "after" }).lean();
      if (!job) throw new AppError("Job not found.", 404);
      res.json({ ok: true, job });
    })
  );

  router.delete(
    "/jobs/:id",
    asyncHandler(async (req, res) => {
      const job = await Job.findByIdAndDelete(req.params.id);
      if (!job) throw new AppError("Job not found.", 404);
      await Application.deleteMany({ jobId: job._id });
      res.json({ ok: true });
    })
  );

  router.get(
    "/fairs",
    asyncHandler(async (_req, res) => {
      const fairs = await JobFair.find().sort({ startDate: 1 }).lean();
      const enriched = await Promise.all(
        fairs.map(async (f) => ({
          ...f,
          registrations: await FairRegistration.countDocuments({ jobFairId: f._id }),
        }))
      );
      res.json(enriched);
    })
  );

  router.post(
    "/fairs",
    asyncHandler(async (req, res) => {
      const title = String(req.body?.title || "").trim();
      const theme = String(req.body?.theme || "Technology & Careers").trim();
      const description = String(req.body?.description || "").trim();
      const startDate = new Date(req.body?.startDate || Date.now() + 7 * 24 * 3600 * 1000);
      const endDate = new Date(req.body?.endDate || startDate.getTime() + 24 * 3600 * 1000);
      const status = ["upcoming", "live", "completed"].includes(req.body?.status)
        ? req.body.status
        : "upcoming";

      if (title.length < 4 || description.length < 10) {
        throw new AppError("Provide a valid fair title and description.", 400);
      }

      const fair = await JobFair.create({
        title,
        theme,
        description,
        startDate,
        endDate,
        status,
        schedule: Array.isArray(req.body?.schedule)
          ? req.body.schedule
          : [{ time: "10:00 AM IST", title: "Opening Keynote & Employer Showcase", speaker: "Fair Host", track: "Main Stage" }],
      });

      res.status(201).json({ ok: true, fair });
    })
  );

  router.put(
    "/fairs/:id",
    asyncHandler(async (req, res) => {
      const fair = await JobFair.findById(req.params.id);
      if (!fair) throw new AppError("Job fair not found.", 404);
      if (req.body?.title) fair.title = String(req.body.title).trim();
      if (req.body?.status && ["upcoming", "live", "completed"].includes(req.body.status)) {
        fair.status = req.body.status;
      }
      await fair.save();
      res.json({ ok: true, fair });
    })
  );

  router.get(
    "/applications",
    asyncHandler(async (_req, res) => {
      const apps = await Application.find()
        .sort({ createdAt: -1 })
        .limit(100)
        .populate("jobId", "title")
        .populate("companyId", "name")
        .populate("studentId", "name email")
        .lean();
      res.json(apps);
    })
  );

  router.get(
    "/reports",
    asyncHandler(async (_req, res) => {
      const reports = await Report.find()
        .sort({ createdAt: -1 })
        .populate("reporterId", "name email")
        .lean();
      res.json(reports);
    })
  );

  router.patch(
    "/reports/:id",
    asyncHandler(async (req, res) => {
      const status = ["open", "resolved", "dismissed"].includes(req.body?.status)
        ? req.body.status
        : "resolved";
      const report = await Report.findByIdAndUpdate(
        req.params.id,
        {
          $set: {
            status,
            adminNote: String(req.body?.adminNote || "").trim().slice(0, 400),
          },
        },
        { returnDocument: "after" }
      ).lean();
      if (!report) throw new AppError("Report not found.", 404);
      res.json({ ok: true, report });
    })
  );

  return router;
}

module.exports = { createAdminRouter };
