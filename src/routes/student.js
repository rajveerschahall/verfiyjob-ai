const express = require("express");
const multer = require("multer");
const crypto = require("node:crypto");
const {
  StudentProfile,
  Resume,
  Job,
  Application,
  JobFair,
  FairRegistration,
  Interview,
  Notification,
  CompanyProfile,
} = require("../models");
const { AppError, asyncHandler } = require("../middleware/errorHandler");
const { analyzeResumeBuffer, matchProfileWithJobs } = require("../services/pythonAi");

function toMatchJobPayload(job) {
  return {
    id: job._id.toString(),
    title: job.title,
    description: job.description,
    skills: job.skills || [],
    jobType: job.jobType,
    experienceLevel: job.experienceLevel,
  };
}

function toProfileMatchPayload(profile) {
  return {
    summary: profile.summary || "",
    skills: { all: [...(profile.skills || []), ...(profile.softSkills || [])] },
    education: profile.education || [],
    experience: profile.experience || [],
    projects: profile.projects || [],
    totalYearsExperience: profile.totalYearsExperience || 0,
  };
}

function createStudentRouter({ auth, maxFileSizeBytes, rateLimiter }) {
  const router = express.Router();
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxFileSizeBytes },
  });

  router.use(auth.requireAuth, auth.requireRole("student"));

  router.get(
    "/profile",
    asyncHandler(async (req, res) => {
      const profile = await StudentProfile.findOne({ userId: req.user._id })
        .populate("latestResumeId")
        .lean();
      res.json({ user: req.user, profile });
    })
  );

  router.put(
    "/profile",
    asyncHandler(async (req, res) => {
      const skills = Array.isArray(req.body?.skills)
        ? req.body.skills.map((s) => String(s).trim().toLowerCase()).filter(Boolean)
        : String(req.body?.skills || "")
            .split(",")
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean);

      const softSkills = Array.isArray(req.body?.softSkills)
        ? req.body.softSkills.map((s) => String(s).trim().toLowerCase()).filter(Boolean)
        : String(req.body?.softSkills || "")
            .split(",")
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean);

      const update = {
        headline: String(req.body?.headline || "").trim().slice(0, 160),
        phone: String(req.body?.phone || "").trim().slice(0, 32),
        location: String(req.body?.location || "").trim().slice(0, 100),
        linkedin: String(req.body?.linkedin || "").trim().slice(0, 200),
        github: String(req.body?.github || "").trim().slice(0, 200),
        portfolio: String(req.body?.portfolio || "").trim().slice(0, 200),
        summary: String(req.body?.summary || "").trim().slice(0, 800),
        skills: Array.from(new Set(skills)).slice(0, 40),
        softSkills: Array.from(new Set(softSkills)).slice(0, 20),
        totalYearsExperience: Math.max(0, Math.min(50, Number(req.body?.totalYearsExperience) || 0)),
      };

      if (Array.isArray(req.body?.education)) {
        update.education = req.body.education.slice(0, 6);
      }

      const profile = await StudentProfile.findOneAndUpdate(
        { userId: req.user._id },
        { $set: update },
        { returnDocument: "after", upsert: true }
      ).lean();

      res.json({ ok: true, profile });
    })
  );

  router.post(
    "/resume",
    rateLimiter,
    upload.single("resume"),
    asyncHandler(async (req, res) => {
      if (!req.file) {
        throw new AppError("Please upload a PDF, DOCX, or TXT resume file.", 400);
      }

      const activeJobs = await Job.find({ status: "active" })
        .populate("companyId", "name location brandColor")
        .lean();

      const analyzed = await analyzeResumeBuffer({
        buffer: req.file.buffer,
        originalname: req.file.originalname,
        jobs: activeJobs.map(toMatchJobPayload),
      });

      const parsed = analyzed.parsed;
      const resumeDoc = await Resume.create({
        studentId: req.user._id,
        fileName: req.file.originalname,
        mimeType: req.file.mimetype,
        fileSize: req.file.size,
        rawText: analyzed.rawText,
        extractedData: parsed,
        resumeScore: parsed.resumeScore,
        scoreBreakdown: parsed.scoreBreakdown,
        strengths: parsed.strengths,
        suggestions: parsed.suggestions,
      });

      const existingProfile = await StudentProfile.findOne({ userId: req.user._id });
      const personal = parsed.personalInfo || {};

      const profileUpdate = {
        latestResumeId: resumeDoc._id,
        ...(personal.phone ? { phone: personal.phone } : {}),
        ...(personal.location ? { location: personal.location } : {}),
        ...(personal.linkedin ? { linkedin: personal.linkedin } : {}),
        ...(personal.github ? { github: personal.github } : {}),
        ...(personal.portfolio ? { portfolio: personal.portfolio } : {}),
        ...(parsed.summary ? { summary: parsed.summary } : {}),
        ...(parsed.education?.length ? { education: parsed.education } : {}),
        ...(parsed.skills?.technical?.length ? { skills: parsed.skills.technical } : {}),
        ...(parsed.skills?.soft?.length ? { softSkills: parsed.skills.soft } : {}),
        ...(parsed.experience?.length ? { experience: parsed.experience } : {}),
        ...(parsed.projects?.length ? { projects: parsed.projects } : {}),
        totalYearsExperience: parsed.totalYearsExperience || existingProfile?.totalYearsExperience || 0,
      };

      const updatedProfile = await StudentProfile.findOneAndUpdate(
        { userId: req.user._id },
        { $set: profileUpdate },
        { returnDocument: "after", upsert: true }
      ).lean();

      await Notification.create({
        userId: req.user._id,
        title: `Resume Scored ${parsed.resumeScore}/100`,
        message: `AI extracted ${parsed.skills.technical.length} technical skills and matched ${analyzed.matches.length} active roles.`,
        type: "success",
      });

      const jobMap = new Map(activeJobs.map((j) => [j._id.toString(), j]));
      const enrichedMatches = analyzed.matches.map((m) => ({
        ...m,
        job: jobMap.get(m.jobId) || null,
      }));

      res.status(201).json({
        resume: resumeDoc,
        profile: updatedProfile,
        matches: enrichedMatches,
      });
    })
  );

  router.get(
    "/resumes",
    asyncHandler(async (req, res) => {
      const resumes = await Resume.find({ studentId: req.user._id })
        .sort({ createdAt: -1 })
        .limit(10)
        .lean();
      res.json(resumes);
    })
  );

  router.get(
    "/recommendations",
    asyncHandler(async (req, res) => {
      const profile = await StudentProfile.findOne({ userId: req.user._id }).lean();
      if (!profile) throw new AppError("Student profile not found.", 404);

      const activeJobs = await Job.find({ status: "active" })
        .populate("companyId", "name tagline location brandColor verificationStatus")
        .lean();

      if (activeJobs.length === 0) {
        return res.json({ allMatches: [], entryAndInternships: [] });
      }

      const { matches } = await matchProfileWithJobs(
        toProfileMatchPayload(profile),
        activeJobs.map(toMatchJobPayload)
      );

      const jobMap = new Map(activeJobs.map((j) => [j._id.toString(), j]));
      const allMatches = matches.map((m) => ({
        ...m,
        job: jobMap.get(m.jobId) || null,
      }));
      const entryAndInternships = allMatches.filter((m) => m.isEntryOrInternship);

      res.json({ allMatches, entryAndInternships });
    })
  );

  router.get(
    "/saved-jobs",
    asyncHandler(async (req, res) => {
      const profile = await StudentProfile.findOne({ userId: req.user._id })
        .populate({
          path: "savedJobs",
          populate: { path: "companyId", select: "name location brandColor industry" },
        })
        .lean();
      res.json(profile?.savedJobs || []);
    })
  );

  router.post(
    "/saved-jobs/:jobId",
    asyncHandler(async (req, res) => {
      const job = await Job.findById(req.params.jobId).lean();
      if (!job) throw new AppError("Job not found.", 404);

      const profile = await StudentProfile.findOne({ userId: req.user._id });
      const exists = profile.savedJobs.some((id) => id.toString() === job._id.toString());

      if (exists) {
        profile.savedJobs = profile.savedJobs.filter((id) => id.toString() !== job._id.toString());
      } else {
        profile.savedJobs.push(job._id);
      }
      await profile.save();

      res.json({ saved: !exists, savedJobIds: profile.savedJobs.map((id) => id.toString()) });
    })
  );

  router.post(
    "/apply",
    rateLimiter,
    asyncHandler(async (req, res) => {
      const jobId = String(req.body?.jobId || "").trim();
      const coverNote = String(req.body?.coverNote || "").trim().slice(0, 1200);
      const job = await Job.findOne({ _id: jobId, status: "active" }).lean();
      if (!job) throw new AppError("Job posting is unavailable.", 404);

      const existing = await Application.findOne({ jobId: job._id, studentId: req.user._id }).lean();
      if (existing) {
        throw new AppError("You have already applied to this job.", 409);
      }

      const profile = await StudentProfile.findOne({ userId: req.user._id }).lean();
      let match = { matchPercent: 0, matchedSkills: [], missingSkills: job.skills, reasons: [] };
      if (profile) {
        const resMatch = await matchProfileWithJobs(toProfileMatchPayload(profile), [toMatchJobPayload(job)]);
        if (resMatch.matches[0]) match = resMatch.matches[0];
      }

      const application = await Application.create({
        jobId: job._id,
        companyId: job.companyId,
        studentId: req.user._id,
        resumeId: profile?.latestResumeId || null,
        coverNote,
        matchPercent: match.matchPercent,
        matchedSkills: match.matchedSkills,
        missingSkills: match.missingSkills,
        matchReasons: match.reasons,
      });

      const company = await CompanyProfile.findById(job.companyId).lean();
      if (company) {
        await Notification.create({
          userId: company.userId,
          title: `New Applicant for ${job.title}`,
          message: `${req.user.name} applied (${match.matchPercent}% AI skill match).`,
          type: "success",
        });
      }

      res.status(201).json({ ok: true, application });
    })
  );

  router.get(
    "/applications",
    asyncHandler(async (req, res) => {
      const apps = await Application.find({ studentId: req.user._id })
        .sort({ createdAt: -1 })
        .populate("jobId", "title location workMode jobType salaryDisplay")
        .populate("companyId", "name location brandColor")
        .lean();
      res.json(apps);
    })
  );

  router.post(
    "/fairs/:fairId/register",
    asyncHandler(async (req, res) => {
      const fair = await JobFair.findById(req.params.fairId).lean();
      if (!fair) throw new AppError("Virtual job fair not found.", 404);

      const existing = await FairRegistration.findOne({
        jobFairId: fair._id,
        userId: req.user._id,
      }).lean();
      if (existing) {
        return res.json({ ok: true, alreadyRegistered: true, registration: existing });
      }

      const reg = await FairRegistration.create({
        jobFairId: fair._id,
        userId: req.user._id,
        role: "student",
      });

      await Notification.create({
        userId: req.user._id,
        title: `Registered for ${fair.title}`,
        message: "You can now explore participating booths and book 1-on-1 interviews.",
        type: "success",
      });

      res.status(201).json({ ok: true, registration: reg });
    })
  );

  router.get(
    "/interviews",
    asyncHandler(async (req, res) => {
      const interviews = await Interview.find({ studentId: req.user._id })
        .sort({ scheduledAt: 1 })
        .populate("jobId", "title")
        .populate("companyId", "name brandColor")
        .populate("jobFairId", "title")
        .lean();
      res.json(interviews);
    })
  );

  router.post(
    "/interviews/book",
    asyncHandler(async (req, res) => {
      const jobId = String(req.body?.jobId || "").trim();
      const jobFairId = req.body?.jobFairId || null;
      const scheduledAtRaw = req.body?.scheduledAt;
      const notes = String(req.body?.notes || "").trim().slice(0, 400);

      const job = await Job.findById(jobId).lean();
      if (!job) throw new AppError("Job not found for interview booking.", 404);

      const scheduledAt = new Date(scheduledAtRaw || Date.now() + 24 * 3600 * 1000);
      if (Number.isNaN(scheduledAt.getTime())) {
        throw new AppError("Invalid interview date/time.", 400);
      }

      const company = await CompanyProfile.findById(job.companyId).lean();
      const slug = `${(company?.name || "booth").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${crypto
        .randomBytes(3)
        .toString("hex")}`;

      const interview = await Interview.create({
        jobId: job._id,
        companyId: job.companyId,
        studentId: req.user._id,
        jobFairId,
        scheduledAt,
        durationMinutes: 25,
        meetingLink: `https://meet.jit.si/vjf-${slug}`,
        notes: notes || "Virtual Job Fair Booth Slot",
        status: "scheduled",
      });

      if (company) {
        await Notification.create({
          userId: company.userId,
          title: `Booth Interview Booked: ${job.title}`,
          message: `${req.user.name} booked a virtual fair interview slot for ${scheduledAt.toLocaleString()}.`,
          type: "interview",
        });
      }

      res.status(201).json({ ok: true, interview });
    })
  );

  router.get(
    "/notifications",
    asyncHandler(async (req, res) => {
      const notifications = await Notification.find({ userId: req.user._id })
        .sort({ createdAt: -1 })
        .limit(25)
        .lean();
      res.json(notifications);
    })
  );

  router.patch(
    "/notifications/:id/read",
    asyncHandler(async (req, res) => {
      await Notification.findOneAndUpdate(
        { _id: req.params.id, userId: req.user._id },
        { $set: { read: true } }
      );
      res.json({ ok: true });
    })
  );

  return router;
}

module.exports = { createStudentRouter };
